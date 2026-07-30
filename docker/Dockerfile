# syntax=docker/dockerfile:1

# ============================================
# Base Stage - Common setup
# ============================================
FROM node:20-alpine AS base

WORKDIR /app

# Install dependencies for native modules
RUN apk add --no-cache libc6-compat python3 make g++

# Enable corepack for pnpm/yarn support
RUN corepack enable

# Set production Node.js flags
ENV NODE_ENV=production

# ============================================
# Dependencies Stage - Install node_modules
# ============================================
FROM base AS dependencies

COPY package.json package-lock.json* ./

# Install all dependencies (including devDependencies for build)
RUN npm ci

# ============================================
# Build Stage - Compile TypeScript
# ============================================
FROM dependencies AS build

COPY tsconfig.json ./
COPY src/ ./src/
COPY modules/ ./modules/
COPY shared/ ./shared/
COPY config/ ./config/

# Build the application
RUN npm run build

# ============================================
# Production Stage - Minimal runtime image
# ============================================
FROM base AS production

# Create non-root user for security
RUN addgroup --system --gid 1001 appgroup && \
    adduser --system --uid 1001 --ingroup appgroup appuser

# Copy only production dependencies
COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist
COPY --from=build /app/package.json ./

# Set ownership to non-root user
RUN chown -R appuser:appgroup /app

USER appuser

EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
    CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

CMD ["node", "dist/main.js"]

# ============================================
# Development Stage - Hot reload enabled
# ============================================
FROM base AS development

# Install development dependencies
COPY package.json package-lock.json* ./
RUN npm install

# Copy source code
COPY . .

# Expose port for debugging
EXPOSE 3000
EXPOSE 9229

# Keep container running with hot reload
CMD ["npm", "run", "dev"]

# ============================================
# Test Stage - Run tests in isolated container
# ============================================
FROM dependencies AS test

COPY tsconfig.json ./
COPY tsconfig.test.json ./
COPY jest.config.js ./
COPY src/ ./src/
COPY modules/ ./modules/
COPY shared/ ./shared/
COPY config/ ./config/
COPY tests/ ./tests/

# Run tests
CMD ["npm", "run", "test"]
