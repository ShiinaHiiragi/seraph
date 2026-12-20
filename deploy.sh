#!/usr/bin/env bash
set -euo pipefail

if [[ -t 1 && ${TERM:-} != dumb ]]; then
    exec node - "${BASH_SOURCE[0]}" <<'PROGRESS'
const { spawn } = require("node:child_process");
const fs = require("node:fs");
const path = require("node:path");
const { createInterface } = require("node:readline");
const { stripVTControlCharacters } = require("node:util");

const out = process.stdout;
const frames = ["⠋", "⠙", "⠹", "⠸", "⠼", "⠴", "⠦", "⠧", "⠇", "⠏"];
const start = performance.now();
const elapsed = (since) => ((performance.now() - since) / 1000).toFixed(1) + "s";
const paint = (code, text) => process.env.NO_COLOR !== undefined
  ? text
  : `\x1b[${code}m${text}\x1b[0m`;

let step = 0;
let title = "";
let since = start;
let summary = "";
let logs = [];
let frame = 0;
let upload;

function trackUpload(destination) {
  const root = path.join(path.dirname(process.argv[2]), "build");
  const files = new Map();
  let total = 0;
  for (const name of fs.readdirSync(root, { recursive: true })) {
    const stat = fs.statSync(path.join(root, name));
    if (!stat.isFile()) continue;
    files.set(name, stat.size);
    total += stat.size;
  }
  return { destination, files, total, started: performance.now(), current: "", count: 0, bytes: 0 };
}

function uploadLines(width) {
  const { destination, files, total, started, current, count, bytes } = upload;
  const speed = bytes / (((upload.finished || performance.now()) - started) / 1000);
  const remaining = speed ? Math.ceil((total - bytes) / speed) + "s" : "--";
  const percent = total ? Math.floor(100 * bytes / total) : 0;
  const size = (value) => value < 1048576
    ? (value / 1024).toFixed(1) + " KiB"
    : (value / 1048576).toFixed(2) + " MiB";
  const file = Array.from(current).reverse().join("");
  const label = Array.from(truncate(file, width - 6)).reverse().join("");
  return [
    upload.status || (current ? "File  " + label : "Connecting…"),
    `${percent}%  ${size(bytes)} / ${size(total)}  ·  ${count}/${files.size} files`,
    speed ? `${size(speed)}/s  ·  ETA ${remaining}` : "Estimating speed…",
    destination
  ];
}

function truncate(text, width) {
  let result = "";
  for (const char of text) {
    width -= char.codePointAt(0) > 255 ? 2 : 1;
    if (width < 1) return result + "…";
    result += char;
  }
  return result;
}

function header(icon, color) {
  const time = elapsed(since);
  const columns = Math.min(out.columns || 80, 100);
  if (columns < 20) return paint(color, icon) + " " + truncate(title, columns - 3);
  const width = columns - time.length - 5;
  const label = title.length > width ? title.slice(0, width - 1) + "…" : title;
  return " " + paint(color, icon) + " " + paint("1", label.padEnd(width)) + " " + paint("2", time);
}

function draw() {
  if (!title) return;
  const height = Math.max(0, Math.min(4, (out.rows || 24) - 2));
  const lines = [header(frames[frame++ % frames.length], "36")];
  const width = (out.columns || 80) - 6;
  const tail = upload ? uploadLines(width) : logs.slice(-height);
  for (let i = 0; i < height; i++) {
    const text = truncate(tail[i] || "", width);
    lines.push(paint("2", "   │ " + text));
  }
  out.write("\r\x1b[J" + lines.join("\n") + "\r" + (height ? `\x1b[${height}A` : ""));
}

function finish(success) {
  if (!title) return;
  out.write("\r\x1b[J" + (success ? header("✓", "32") : header("✗", "31")) + "\n");
  if (!success && logs.length) out.write(logs.join("\n") + "\n");
  logs = [];
  upload = undefined;
}

function readLine(line) {
  const text = stripVTControlCharacters(line).replace(/\t/g, "    ").replace(/[\x00-\x1f\x7f]/g, "");
  if (step === 2 && text.startsWith("Transferring build/ to ")) {
    try {
      upload = trackUpload(text);
    } catch (error) {
      logs.push(error.message);
    }
  } else if (upload && text.startsWith("build/")) {
    const name = text.slice(6);
    if (upload.files.has(name)) {
      if (upload.current) {
        upload.bytes += upload.files.get(upload.current);
        upload.count++;
      }
      upload.current = name;
    }
    return;
  } else if (upload && text.startsWith("Checking remote deployment")) {
    upload.finished = performance.now();
    upload.bytes = upload.total;
    upload.count = upload.files.size;
    upload.status = text;
    draw();
  }
  const heading = text.match(/^\[(\d+)\/\d+\] /);
  if (heading && Number(heading[1]) === step + 1) {
    finish(true);
    step++;
    title = text;
    since = performance.now();
    draw();
  } else if (/^Deployed [a-f0-9]+\.$/.test(text)) {
    summary = text;
  } else if (!title) {
    out.write(text + "\n");
  } else if (text.trim()) {
    logs.push(text);
  }
}

const deploy = spawn("bash", ["--", process.argv[2]], {
  stdio: ["ignore", "pipe", "pipe"],
  detached: true
});
for (const input of [deploy.stdout, deploy.stderr]) {
  createInterface({ input, crlfDelay: Infinity }).on("line", readLine);
}

out.write("\x1b[?25l");
const timer = setInterval(draw, 80);
process.on("exit", () => out.write("\x1b[?25h"));
for (const signal of ["SIGINT", "SIGTERM", "SIGHUP"]) {
  process.on(signal, () => {
    if (!deploy.pid || deploy.exitCode !== null || deploy.signalCode) return;
    try {
      process.kill(-deploy.pid, signal);
    } catch (error) {
      if (error.code !== "ESRCH") throw error;
    }
  });
}
deploy.on("error", (error) => readLine(error.message));
deploy.on("close", (code, signal) => {
  clearInterval(timer);
  finish(code === 0);
  if (code === 0 && summary) {
    out.write("\n " + paint("1;32", summary) + " " + paint("2", elapsed(start)) + "\n");
  }
  process.exitCode = code ?? (signal === "SIGINT" ? 130 : 1);
});
PROGRESS
fi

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
echo 'Cleaning build/'
rm -rf -- ./build
npm run build
[[ -s build/index.html ]] || { echo 'Local build/index.html is missing or empty.' >&2; exit 1; }

echo '[2/4] Upload build/'
echo "Preparing staging directory on $host"
stage=$(ssh "${opts[@]}" "$host" "cd '$repo' && mktemp -d .deploy.XXXXXXXX")
[[ $stage =~ ^\.deploy\.[[:alnum:]]{8}$ ]] || { echo 'Invalid staging directory.' >&2; exit 1; }
echo "Transferring build/ to $repo/$stage/"
if ! tar -czhf - build | ssh "${opts[@]}" "$host" \
    "cd '$repo/$stage' && stdbuf -oL tar -xzvmf - --quoting-style=literal"; then
    ssh "${opts[@]}" "$host" "rm -rf -- '$repo/$stage'"
    exit 1
fi

echo 'Checking remote deployment lock and uploaded build'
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
echo 'Checking tmux session'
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
echo "Waiting for port $app_port to be released"
deadline=$((SECONDS + 20))
until [[ $(info '#{pane_current_command}') == bash && -z $(ss -H -ltn "sport = :$app_port") ]]; do
    (( SECONDS < deadline )) || fail "Stop timed out. Check port $app_port."
    sleep 0.2
done
echo 'Pulling latest revision'
if ! GIT_TERMINAL_PROMPT=0 git pull --ff-only; then
    if (( running )); then start_app; fi
    fail 'git pull failed.'
fi

if [[ ! -x $runner || ! -s $revision ]] || ! git diff --quiet "$(<"$revision")" HEAD -- \
    server/package.json server/package-lock.json server/patches/; then
    echo 'Installing server dependencies'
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
echo 'Replacing build/'
if [[ -d build ]]; then mv -T -- build "$stage/previous"; fi
if ! mv -T -- "$stage/build" build; then
    if [[ -d $stage/previous ]]; then mv -T -- "$stage/previous" build; fi
    if (( running )); then start_app; fi
    fail 'Failed to replace build/.'
fi
echo 'Starting Seraph in tmux'
start_app
echo "Waiting for HTTP on port $app_port"
deadline=$((SECONDS + 30))
until curl --noproxy '*' -fs --max-time 2 -o /dev/null "http://127.0.0.1:$app_port/"; do
    (( SECONDS < deadline )) || fail 'Startup timed out. Check logs with "tmux attach -t seraph".'
    sleep 1
done
rm -rf -- "$stage/previous" "$stage/modules"
echo "Deployed $(git rev-parse --short HEAD)."
REMOTE
