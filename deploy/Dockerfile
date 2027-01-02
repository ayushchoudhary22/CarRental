FROM node:22-bookworm-slim
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1
COPY --chown=node:node package*.json ./
COPY --chown=node:node prisma ./prisma
RUN npm ci && npm run prisma:generate
COPY --chown=node:node . .
ARG NEXT_PUBLIC_APP_URL
RUN npm run build && mkdir -p storage/uploads .next/cache && chown -R node:node storage .next/cache
RUN chmod 755 node_modules/@prisma/engines/*debian* node_modules/.prisma/client/*debian* && chown -R node:node node_modules/@prisma/engines
ENV NODE_ENV=production
USER node
CMD ["node","node_modules/next/dist/bin/next","start"]
