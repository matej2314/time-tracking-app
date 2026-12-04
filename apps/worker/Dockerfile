FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY packages/db/package.json packages/db/
COPY apps/worker/package.json apps/worker/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY packages/db packages/db
COPY apps/worker apps/worker
ENV DATABASE_URL=postgresql://postgres:postgres@localhost:5432/time_tracking
RUN pnpm --filter @time-tracking/shared build \
  && pnpm --filter @time-tracking/db prisma:generate \
  && pnpm --filter @time-tracking/db build \
  && pnpm --filter @time-tracking/worker build \
  && pnpm --filter=@time-tracking/worker --prod deploy /out \
  && SRC="$(find /app/node_modules/.pnpm -path '*/node_modules/.prisma' -type d | head -1)" \
  && DST="$(find /out/node_modules/.pnpm -path '*/@prisma+client@*/node_modules' -type d | head -1)" \
  && rm -rf "$DST/.prisma" \
  && cp -a "$SRC" "$DST/"

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
RUN apt-get update -y && apt-get install -y openssl && rm -rf /var/lib/apt/lists/*
COPY --from=build /out /app
COPY scripts/ensure-env-google.sh /usr/local/bin/ensure-env-google.sh
RUN chmod +x /usr/local/bin/ensure-env-google.sh
EXPOSE 3002
ENTRYPOINT ["ensure-env-google.sh"]
CMD ["node", "dist/main.js"]
