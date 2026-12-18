# Seraph

## Usage

### Installation

1. Install Docker with the Compose plugin and clone the repository.

    ```shell
    git clone --recurse-submodules https://github.com/ShiinaHiiragi/seraph
    cd seraph/docker
    cp .env.example .env
    ```

2. Set `SERAPH_HOSTNAME` in `.env` to your domain name, e.g. `seraph.example.com`. Set `SERAPH_HTTPS_PORT` if you use a public HTTPS port other than 443.

3. Configure HTTPS and certificate renewal on the host. Follow the [nginx example](../README.md#installation) and proxy `/` to `http://127.0.0.1:8000` with WebSocket support for `/pty`. If you change `SERAPH_PORT`, update the proxy port as well.

4. Start Seraph.

    ```shell
    docker compose up -d --build
    ```

5. Open your HTTPS site and set the language and password.

### Update

Run the following commands under `seraph/docker`.

```shell
git pull
git submodule update --init --recursive
docker compose up -d --build
```

After editing `.env`, run `docker compose up -d` to apply the changes without rebuilding.

### Notes

- (**IMPORTANT**) Back up both volumes. `seraph_data` holds files and settings. `seraph_appdata` holds `salt.json`. Use `docker compose down` to stop Seraph. Adding `-v` deletes both volumes.
- The Docker build uses the page origin for HTTP and WebSocket requests. Serve Seraph at the root of your domain.
- Terminal opens a shell inside the container as `node`. The process list and system statistics may differ from those on the host.
