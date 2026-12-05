# Image for the API. Node 22 includes the sqlite module, so nothing native
# has to be compiled here.
FROM node:22-alpine

WORKDIR /app

# Dependencies first: this layer is cached and only rebuilt when
# package.json or package-lock.json change, not on every code edit.
COPY package.json package-lock.json ./
RUN npm ci --omit=dev

COPY src ./src

# /data is where compose.yaml mounts the volume that holds the database.
# It is created here so the non-root "node" user can write to it.
RUN mkdir /data && chown node:node /data
USER node

ENV NODE_ENV=production \
    PORT=3000 \
    DB_PATH=/data/support.db

EXPOSE 3000

CMD ["node", "src/server.js"]
