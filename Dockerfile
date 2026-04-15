FROM node:20-slim AS base
WORKDIR /app

COPY package.json package-lock.json ./
COPY shared/package.json shared/
COPY server/package.json server/
COPY client/package.json client/
RUN npm ci

COPY tsconfig.base.json ./
COPY shared/ shared/
COPY server/ server/
COPY client/ client/

RUN npm run build

# Prune to production deps only
RUN npm prune --production

FROM node:20-slim AS runtime
WORKDIR /app

COPY --from=base /app/node_modules node_modules/
COPY --from=base /app/package.json ./

# Shared (compiled)
COPY --from=base /app/shared/package.json shared/
COPY --from=base /app/shared/dist shared/dist/

# Server (compiled + passages data)
COPY --from=base /app/server/package.json server/
COPY --from=base /app/server/dist server/dist/
COPY --from=base /app/server/src/passages/passages.json server/dist/passages/

# Client (Vite build output)
COPY --from=base /app/client/dist client/dist/

ENV NODE_ENV=production
ENV PORT=8080
EXPOSE 8080

CMD ["node", "server/dist/index.js"]
