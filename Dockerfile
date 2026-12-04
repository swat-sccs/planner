FROM node:24-trixie-slim AS base
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /app

FROM base AS deps
COPY package.json package-lock.json ./
COPY vendor ./vendor
COPY prisma ./prisma
RUN npm ci
# Standalone output omits the Prisma CLI that `migrate deploy` needs at runtime.
RUN npm install --prefix /opt/prisma "prisma@$(node -p "require('./node_modules/prisma/package.json').version")"

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
COPY . .
RUN npm run build

FROM base AS runner
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=deps /opt/prisma /opt/prisma
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build /app/public ./public
COPY prisma ./prisma
COPY --chmod=755 docker-startup.sh ./
USER node
EXPOSE 3000
CMD ["./docker-startup.sh"]
