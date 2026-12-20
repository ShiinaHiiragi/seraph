#!/usr/bin/env bash
set -euo pipefail

cd -- "$(dirname -- "${BASH_SOURCE[0]}")"
opts=(-o BatchMode=yes -o ConnectTimeout=10)

exec 9<.
flock -n 9 || { echo 'Local deployment in progress.' >&2; exit 1; }
[[ -s .env.deploy ]] || { echo '.env.deploy is missing or empty.' >&2; exit 1; }
[[ -s .env.production.local ]] || { echo '.env.production.local is missing or empty.' >&2; exit 1; }

host=
repo=
app_port=
while IFS='=' read -r key value || [[ -n $key ]]; do
    value=${value%$'\r'}
    case $key in
        HOST) host=$value ;;
        REPO) repo=$value ;;
        PORT) app_port=$value ;;
    esac
done < .env.deploy

[[ -n $host && $host != -* ]] || { echo 'Invalid HOST in .env.deploy.' >&2; exit 1; }
[[ $repo == /* && $repo != *"'"* ]] || { echo 'Invalid REPO in .env.deploy.' >&2; exit 1; }
[[ $app_port =~ ^[1-9][0-9]{0,4}$ && $app_port -le 65535 ]] || { echo 'Invalid PORT in .env.deploy.' >&2; exit 1; }

echo '[1/4] Build Seraph'
rm -rf -- ./build
npm run build
[[ -s build/index.html ]] || { echo 'Local build/index.html is missing or empty.' >&2; exit 1; }

echo '[2/4] Upload build/'
stage=$(ssh "${opts[@]}" "$host" "cd '$repo' && mktemp -d .deploy.XXXXXXXX")
[[ $stage =~ ^\.deploy\.[[:alnum:]]{8}$ ]] || { echo 'Invalid staging directory.' >&2; exit 1; }
if ! scp "${opts[@]}" -r ./build "$host:$repo/$stage/"; then
    ssh "${opts[@]}" "$host" "rm -rf -- '$repo/$stage'"
    exit 1
fi

ssh "${opts[@]}" "$host" "bash -s -- '$repo' '$stage' '$app_port'" <<'REMOTE'
set -euo pipefail
cd -- "$1"
stage=$2
app_port=$3
fail() { echo "$*" >&2; exit 1; }
cleanup() {
    if [[ -d $stage/previous || -d $stage/modules ]]; then
        echo "Backup saved in $PWD/$stage/" >&2
    else
        rm -rf -- "$stage"
    fi
}
trap cleanup EXIT
exec 9<.
flock -n 9 || fail 'Remote deployment in progress.'
[[ -s $stage/build/index.html ]] || fail 'Uploaded build/index.html is missing or empty.'

echo '[3/4] Update the server'
created=0
if ! tmux has-session -t '=seraph' 2>/dev/null; then
    tmux new-session -d -s seraph -c "$PWD"
    created=1
fi
pane=$(tmux list-panes -s -t '=seraph' -F '#{pane_id}')
[[ $pane =~ ^%[0-9]+$ ]] || fail 'Use a single tmux pane for seraph.'
info() { tmux display-message -p -t "$pane" "$1"; }
[[ $(info '#{pane_in_mode}') == 0 ]] || fail 'Exit tmux copy mode first.'
case $(info '#{pane_current_path}') in
    "$PWD"|"$PWD/server") ;;
    *) fail 'The seraph pane is outside the project directory.' ;;
esac
case $(info '#{pane_current_command}') in
    bash) running=0 ;;
    npm|npm\ start|node) running=1 ;;
    *) fail 'Another command is running in the seraph pane.' ;;
esac

# Non-interactive SSH skips the nvm setup in .bashrc.
install_server_deps() (
    cd server || exit 1
    export NVM_DIR="$HOME/.nvm"
    if [[ -s $NVM_DIR/nvm.sh ]]; then
        set +u
        source "$NVM_DIR/nvm.sh" || exit 1
    fi
    npm ci --omit=dev
)

# On first use, associate existing modules with the checkout before git pull.
revision=server/node_modules/.seraph-revision
runner=server/node_modules/.bin/run-script-os
if [[ -x $runner && ! -s $revision ]]; then
    git rev-parse HEAD > "$revision"
fi

start_app() {
    tmux send-keys -t "$pane" -l "cd '$PWD' && npm start"
    tmux send-keys -t "$pane" Enter
}
# Let a new session finish loading its Bash configuration.
if (( ! created )); then tmux send-keys -t "$pane" C-c; fi
deadline=$((SECONDS + 20))
until [[ $(info '#{pane_current_command}') == bash && -z $(ss -H -ltn "sport = :$app_port") ]]; do
    (( SECONDS < deadline )) || fail "Stop timed out. Check port $app_port."
    sleep 0.2
done
if ! GIT_TERMINAL_PROMPT=0 git pull --ff-only; then
    if (( running )); then start_app; fi
    fail 'git pull failed.'
fi

if [[ ! -x $runner || ! -s $revision ]] || ! git diff --quiet "$(<"$revision")" HEAD -- \
    server/package.json server/package-lock.json server/patches/; then
    echo '      Install server dependencies'
    # npm ci clears node_modules. Keep the old copy until startup succeeds.
    if [[ -d server/node_modules ]]; then
        mv -T -- server/node_modules "$stage/modules"
    fi
    if ! install_server_deps </dev/null; then
        if [[ -d server/node_modules ]]; then mv -T -- server/node_modules "$stage/failed-modules"; fi
        if [[ -d $stage/modules ]]; then mv -T -- "$stage/modules" server/node_modules; fi
        if (( running )); then start_app; fi
        fail 'Failed to install server dependencies.'
    fi
    git rev-parse HEAD > "$revision"
fi

echo '[4/4] Start the server'
if [[ -d build ]]; then mv -T -- build "$stage/previous"; fi
if ! mv -T -- "$stage/build" build; then
    if [[ -d $stage/previous ]]; then mv -T -- "$stage/previous" build; fi
    if (( running )); then start_app; fi
    fail 'Failed to replace build/.'
fi
start_app
deadline=$((SECONDS + 30))
until curl --noproxy '*' -fs --max-time 2 -o /dev/null "http://127.0.0.1:$app_port/"; do
    (( SECONDS < deadline )) || fail 'Startup timed out. Check logs with "tmux attach -t seraph".'
    sleep 1
done
rm -rf -- "$stage/previous" "$stage/modules"
echo "Deployed $(git rev-parse --short HEAD)."
REMOTE
