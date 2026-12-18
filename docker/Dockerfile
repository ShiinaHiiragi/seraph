FROM node:22-bookworm AS frontend
WORKDIR /app
COPY package.json package-lock.json ./
COPY patches/ ./patches/
RUN npm ci --no-audit --no-fund

COPY public/ ./public/
COPY src/ ./src/
RUN sed -i \
      -e '/^const isLoopback = /,/^}/d' \
      -e '/^const serverBaseURL = /,/^  );/c const serverBaseURL = window.location.origin;' \
      src/interface/constants.js \
    && GENERATE_SOURCEMAP=false npm run build

FROM node:22-bookworm AS backend
WORKDIR /app/server
COPY server/package.json server/package-lock.json ./
COPY server/patches/ ./patches/
RUN npm_config_nodedir=/usr/local npm ci --omit=dev --no-audit --no-fund

FROM node:22-bookworm-slim
RUN apt-get update \
    && apt-get install -y --no-install-recommends \
      bash ca-certificates iproute2 procps pandoc python3 \
      python3-bs4 python3-lxml python3-markdown-it python3-numpy python3-pil python3-tqdm \
    && rm -rf /var/lib/apt/lists/*

ENV NODE_ENV=production \
    NODE_MODE=deploy \
    REACT_APP_SSLCERT=nginx \
    REACT_APP_NPORT=443 \
    REACT_APP_SPORT=8000 \
    HOME=/home/node \
    XDG_CONFIG_HOME=/home/node/.config

WORKDIR /app/server
COPY --from=backend /app/server/node_modules ./node_modules/
COPY server/package.json server/401.html server/*.js ./
COPY server/bin/ ./bin/
COPY server/routes/ ./routes/
COPY extensions/ /app/extensions/
COPY package.json /app/package.json
COPY --from=frontend /app/build /app/build/

RUN mkdir -p /app/server/data /home/node/.config/Seraph \
    && touch /app/.env /app/server/.env \
    && chown node:node /app/server/.env /app/server/data /home/node/.config/Seraph

USER node
EXPOSE 8000
CMD ["node", "./bin/www"]
