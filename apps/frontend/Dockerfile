FROM node:22-bookworm-slim AS deps
WORKDIR /app
RUN corepack enable
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY packages/shared/package.json packages/shared/
COPY apps/frontend/package.json apps/frontend/
RUN pnpm install --frozen-lockfile --ignore-scripts

FROM deps AS build
COPY tsconfig.base.json ./
COPY packages/shared packages/shared
COPY apps/frontend apps/frontend
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_URL=http://api:3001
RUN pnpm --filter @time-tracking/shared build \
  && pnpm --filter @time-tracking/frontend build

FROM node:22-bookworm-slim AS runner
WORKDIR /app
ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV API_URL=http://api:3001
RUN corepack enable
COPY --from=build /app /app
WORKDIR /app/apps/frontend
EXPOSE 3000
CMD ["pnpm", "start"]
