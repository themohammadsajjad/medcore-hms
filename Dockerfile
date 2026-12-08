# PRD compatibility image. Node 20 is EOL: use only for fictional demo/testing.
FROM node:20-bookworm-slim AS build
WORKDIR /app
RUN npm install --global pnpm@9.15.9
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
COPY packages/types/package.json packages/types/package.json
COPY frontend/package.json frontend/package.json
RUN pnpm install --frozen-lockfile
COPY frontend ./frontend
COPY packages ./packages
ENV NEXT_PUBLIC_APP_MODE=demo \
    NEXT_PUBLIC_API_BASE_URL="" \
    NEXT_PUBLIC_SENTRY_DSN="" \
    NEXT_TELEMETRY_DISABLED=1
RUN pnpm build

# Preserve workspace symlinks and Next's generated assets in the runtime image.
FROM node:20-bookworm-slim AS runtime
WORKDIR /app
RUN npm install --global pnpm@9.15.9
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    NEXT_PUBLIC_APP_MODE=demo \
    PORT=3000
COPY --from=build --chown=node:node /app /app
USER node
EXPOSE 3000
CMD ["pnpm", "--dir", "frontend", "exec", "next", "start", "--hostname", "0.0.0.0"]
