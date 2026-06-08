# Build + run the Chancha API from the monorepo root context.
# Build:  docker build -f packages/api/Dockerfile -t chancha-api .
FROM node:20-slim AS base
WORKDIR /app

# Copy workspace manifests for cached installs
COPY package.json package-lock.json* ./
COPY packages/shared/package.json packages/shared/
COPY packages/api/package.json packages/api/
RUN npm install

# Copy sources
COPY packages/shared packages/shared
COPY packages/api packages/api

# Build shared then api
RUN npm run build --workspace @chancha/shared \
 && npm run build --workspace @chancha/api

ENV NODE_ENV=production
EXPOSE 3000
CMD ["node", "packages/api/dist/index.js"]
