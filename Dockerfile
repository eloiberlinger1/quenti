# syntax=docker/dockerfile:1

# Bun must be >= 1.3: bun.lockb uses a lockfile format that older versions
# (including the "bun@1.0.2" in package.json) discard, silently re-resolving
# every dependency.
ARG BUN_VERSION=1.3.11
# Matches .nvmrc
ARG NODE_VERSION=18

FROM oven/bun:${BUN_VERSION} AS bun

FROM node:${NODE_VERSION}-bookworm-slim AS base
# Prisma's engines need OpenSSL
RUN apt-get update \
  && apt-get install -y --no-install-recommends openssl ca-certificates \
  && rm -rf /var/lib/apt/lists/*
ENV NEXT_TELEMETRY_DISABLED=1

# ---- Workspace manifests only, so that source edits don't bust the install ----
FROM base AS manifests
WORKDIR /app
COPY . .
RUN find . -type f ! -name package.json ! -name bun.lockb ! -name schema.prisma -delete \
  && find . -type d -empty -delete

# ---- Dependencies ----
FROM base AS deps
WORKDIR /app
COPY --from=bun /usr/local/bin/bun /usr/local/bin/bun
RUN ln -s bun /usr/local/bin/bunx
COPY --from=manifests /app ./
# Not --frozen-lockfile: the lockfile also lists Quenti's private submodules
# (website, console, integrations), which aren't available here. Bun only prunes
# those; everything else keeps its locked version.
RUN bun install --no-progress

# ---- Build ----
FROM deps AS builder
COPY . .

# NEXT_PUBLIC_* values are inlined into the browser bundle by `next build`, so
# they have to be build arguments. Deliberately not re-exported with ENV: an
# unset ARG stays undefined, whereas an empty string fails env validation.
ARG NEXT_PUBLIC_APP_URL
ARG NEXT_PUBLIC_WEBSITE_URL
ARG NEXT_PUBLIC_DEPLOYMENT
ARG NEXT_PUBLIC_HIGHLIGHT_PROJECT_ID
ARG NEXT_PUBLIC_BETTERUPTIME_ID
ARG NEXT_PUBLIC_STRIPE_PUBLIC_KEY
ARG NEXT_PUBLIC_CDN_WORKER_ENDPOINT
ARG NEXT_PUBLIC_CGI_ENDPOINT
ARG NEXT_PUBLIC_TELEMETRY_HOST
ARG NEXT_PUBLIC_TELEMETRY_KEY
# Read by next.config.mjs to allow these hosts in next/image
ARG USERS_BUCKET_URL
ARG ASSETS_BUCKET_URL

RUN bunx prisma generate --schema packages/prisma/schema.prisma

# - Server secrets aren't needed to build, so env validation is skipped for this
#   command only; it still runs when the container starts.
# - next.config.mjs derives the build ID from .git, which is not in the build
#   context, so give it a stub HEAD holding a unique ID.
RUN set -e; \
  : "${NEXT_PUBLIC_APP_URL:?Set NEXT_PUBLIC_APP_URL as a build variable, e.g. https://quenti.example.com}"; \
  for v in $(env | sed -nE 's/^(NEXT_PUBLIC_[A-Z_]+|USERS_BUCKET_URL|ASSETS_BUCKET_URL)=$/\1/p'); do unset "$v"; done; \
  mkdir -p .git; echo "ref: BUILD_ID" > .git/HEAD; \
  date +%s%N | sha1sum | cut -d' ' -f1 > .git/BUILD_ID; \
  cd apps/next; \
  NODE_ENV=production SKIP_ENV_VALIDATION=true node ../../node_modules/next/dist/bin/next build

# Bundle the startup script, leaving out what's installed next to it below
RUN bun build packages/prisma/bootstrap.ts --target=node \
  --external prisma --external @prisma/client --outfile=/bootstrap.mjs

# ---- Startup script: applies the schema and creates the default user ----
FROM base AS bootstrap
WORKDIR /bootstrap
RUN npm init -y >/dev/null \
  && npm install --no-audit --no-fund prisma@5.5.2 @prisma/client@5.5.2
COPY packages/prisma/schema.prisma ./schema.prisma
RUN npx prisma generate --generator client

# ---- Runtime ----
FROM base AS runner
# Coolify runs its own healthchecks with curl
RUN apt-get update \
  && apt-get install -y --no-install-recommends curl \
  && rm -rf /var/lib/apt/lists/*
ENV NODE_ENV=production \
  HOSTNAME=0.0.0.0 \
  PORT=3000
COPY --from=bootstrap --chown=node:node /bootstrap /bootstrap
COPY --from=builder --chown=node:node /bootstrap.mjs /bootstrap/bootstrap.mjs
WORKDIR /app
COPY --from=builder --chown=node:node /app/apps/next/.next/standalone ./
COPY --from=builder --chown=node:node /app/apps/next/.next/static ./apps/next/.next/static
COPY --from=builder --chown=node:node /app/apps/next/public ./apps/next/public
# Read from disk at startup by packages/trpc/server/routers/discoverable.ts
COPY --from=builder --chown=node:node /app/packages/trpc/server/static ./packages/trpc/server/static

USER node
EXPOSE 3000
# The start period leaves time to wait for the database
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD ["curl", "-fsS", "-o", "/dev/null", "http://127.0.0.1:3000/api/auth/providers"]
CMD ["sh", "-c", "node /bootstrap/bootstrap.mjs && exec node apps/next/server.js"]
