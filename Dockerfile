# syntax=docker/dockerfile:1

# ---- deps: install all dependencies (dev deps are needed for the build) ----
FROM node:22-bookworm-slim AS deps
WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund

# ---- build: client (Vite) + server (esbuild) ----
FROM deps AS build
COPY . .
RUN npm run build

# ---- runtime: build output only ----
# The server bundle is self-contained (every production import is inlined by
# script/build.ts; the only non-builtin require left, supports-color, sits in
# debug's try/catch), so no node_modules is shipped. CI boots this image and
# probes /api/health to keep that assumption honest.
FROM node:22-bookworm-slim AS runtime
ENV NODE_ENV=production
WORKDIR /app
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./package.json
USER node
EXPOSE 5000
# Railway sets PORT; the app listens on it (default 5000).
CMD ["node", "dist/index.cjs"]
