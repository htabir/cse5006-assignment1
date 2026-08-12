# Builds one image that serves both the API and the built site, so there is a
# single container and a single port for a reverse proxy to forward to.

# 1. Build the React app.
FROM node:20-bookworm-slim AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client/ ./
RUN npm run build

# 2. Install the server's dependencies. better-sqlite3 is a native module, so
#    the build tools are here in case no prebuilt binary matches the platform.
FROM node:20-bookworm-slim AS dependencies
RUN apt-get update \
  && apt-get install -y --no-install-recommends python3 build-essential \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app/server
COPY server/package*.json ./
RUN npm ci

# 3. The image that actually runs.
FROM node:20-bookworm-slim AS runtime
ENV NODE_ENV=production
ENV DATABASE_PATH=/data/healthcover.db

WORKDIR /app/server
COPY --from=dependencies /app/server/node_modules ./node_modules
COPY server/package.json server/tsconfig.json server/init.sql ./
COPY server/src ./src
COPY --from=client /app/client/dist /app/client/dist

# The database lives on a volume, so it has to be writable by the app's user.
RUN mkdir -p /data && chown -R node:node /data
USER node

EXPOSE 3001
CMD ["npm", "start"]
