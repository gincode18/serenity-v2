# syntax=docker/dockerfile:1.7
#
# Serenity v2 — production Docker image.
#
# Multi-stage build:
#   1. `deps`    — installs node_modules (including dev deps, needed for build)
#                  plus the system toolchain for compiling `better-sqlite3` for
#                  the target architecture (Raspberry Pi = linux/arm64).
#   2. `builder` — runs `next build`.
#   3. `runner`  — minimal runtime image: just the built `.next`, node_modules,
#                  and the source files the app actually needs at runtime.
#
# To build for a Pi from a Mac (cross-arch):
#   docker buildx build --platform linux/arm64 -t serenity:local --load .
#
# To build natively on the Pi:
#   docker compose build
#
# See DEPLOY.md for the full runbook.

# ───── 1. deps ────────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS deps

# build toolchain for better-sqlite3's native binding.
# python3 + make + g++ are what node-gyp wants; libc6-dev for headers.
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       python3 make g++ libc6-dev ca-certificates \
  && rm -rf /var/lib/apt/lists/*

# pin pnpm via corepack so installs are reproducible
RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

# Copy only the manifests first — keeps Docker's layer cache healthy across
# source-only changes.
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Frozen lockfile install. Respects `onlyBuiltDependencies: [better-sqlite3]`
# from pnpm-workspace.yaml so the native binding compiles automatically.
RUN pnpm install --frozen-lockfile

# ───── 2. builder ─────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS builder

RUN corepack enable && corepack prepare pnpm@10.33.0 --activate
WORKDIR /app

# Reuse the deps stage's node_modules — same arch, fully built native bindings.
COPY --from=deps /app/node_modules ./node_modules
COPY . .

# Mark as production-ish for the build; NEXT_TELEMETRY off so we don't phone home.
ENV NEXT_TELEMETRY_DISABLED=1
ENV NODE_ENV=production

# Build the Next.js app. (No `standalone` output — we ship node_modules wholesale
# because sqlite-vec's platform-specific binary + better-sqlite3's native build
# are easier to manage outside Next's tracing.)
RUN pnpm run build

# ───── 3. runner ──────────────────────────────────────────────────────────────
FROM node:22-bookworm-slim AS runner

# Runtime-only system libs (better-sqlite3 12 has SQLite embedded in the native
# binding, so libsqlite3-0 isn't strictly required — but ca-certificates is
# needed for outbound HTTPS to Gemini / Google APIs / YouTube).
RUN apt-get update \
  && apt-get install -y --no-install-recommends \
       ca-certificates tini \
  && rm -rf /var/lib/apt/lists/*

RUN corepack enable && corepack prepare pnpm@10.33.0 --activate

WORKDIR /app

ENV NODE_ENV=production
ENV NEXT_TELEMETRY_DISABLED=1
ENV PORT=3000
ENV HOSTNAME=0.0.0.0
# The DB lives in a mounted volume; this path matches the compose mount point.
ENV DATABASE_PATH=/app/data/serenity.db

# Copy the built app and its dependencies. node_modules carries:
#  - better-sqlite3 native binding (built for the image's arch)
#  - sqlite-vec + sqlite-vec-linux-arm64 (or -x64)'s vec0.so
#  - tsx (so `pnpm db:migrate` works at startup without re-installing)
COPY --from=builder /app/node_modules ./node_modules
COPY --from=builder /app/.next ./.next
COPY --from=builder /app/public ./public
COPY --from=builder /app/package.json ./package.json
COPY --from=builder /app/pnpm-workspace.yaml ./pnpm-workspace.yaml
COPY --from=builder /app/next.config.ts ./next.config.ts
COPY --from=builder /app/drizzle.config.ts ./drizzle.config.ts
COPY --from=builder /app/tsconfig.json ./tsconfig.json
COPY --from=builder /app/proxy.ts ./proxy.ts
# Code that runs at request time (not bundled by next build) — Drizzle queries,
# schema, AI helpers, etc. live under `lib/` so we need the source.
COPY --from=builder /app/lib ./lib
# Migrations are SQL files that drizzle's migrator reads at startup.
COPY --from=builder /app/lib/db/migrations ./lib/db/migrations

# Persistent volume mount point for the SQLite database.
RUN mkdir -p /app/data \
  && chown -R node:node /app

USER node

EXPOSE 3000

# Health check: hit the root. 30s grace gives the app time to apply migrations
# on first start.
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:3000/').then(r => process.exit(r.ok ? 0 : 1)).catch(() => process.exit(1))"

# tini is PID 1 — handles signals cleanly so `docker stop` doesn't hang.
ENTRYPOINT ["/usr/bin/tini", "--"]

# Apply any pending migrations idempotently, then start Next.
# Migration failures cause the container to exit; compose's
# `restart: unless-stopped` will loop-restart until the migration is fixed.
# Check `docker compose logs serenity` if you see flapping.
CMD ["sh", "-c", "pnpm db:migrate && pnpm start"]
