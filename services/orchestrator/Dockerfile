# =============================================================================
# Orchestrator Service Dockerfile
# Multi-stage build for Node.js 20 with pnpm
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Builder
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Set working directory
WORKDIR /app

# Copy workspace configuration files
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY tsconfig.base.json ./

# Copy all package.json files for dependency resolution (excluding web-ui, deployed separately)
COPY packages/shared/package.json ./packages/shared/
COPY services/doc-store/package.json ./services/doc-store/
COPY services/vector-store/package.json ./services/vector-store/
COPY services/llm-agents/package.json ./services/llm-agents/
COPY services/orchestrator/package.json ./services/orchestrator/

# Install all dependencies
RUN pnpm install --frozen-lockfile

# Copy source code
COPY packages/shared/ ./packages/shared/
COPY services/doc-store/ ./services/doc-store/
COPY services/vector-store/ ./services/vector-store/
COPY services/llm-agents/ ./services/llm-agents/
COPY services/orchestrator/ ./services/orchestrator/

# Generate Prisma client
RUN pnpm --filter @comic-orchestrator/doc-store db:generate

# Build all packages (except web-ui which is deployed separately)
RUN pnpm --filter @comic-orchestrator/shared build && \
    pnpm --filter @comic-orchestrator/doc-store build && \
    pnpm --filter @comic-orchestrator/vector-store build && \
    pnpm --filter @comic-orchestrator/llm-agents build && \
    pnpm --filter @comic-orchestrator/orchestrator build

# -----------------------------------------------------------------------------
# Stage 2: Runner
# -----------------------------------------------------------------------------
FROM node:20-alpine AS runner

# Install OpenSSL and other dependencies required by Prisma
RUN apk add --no-cache openssl

# Install pnpm
RUN corepack enable && corepack prepare pnpm@latest --activate

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 orchestrator

WORKDIR /app

# Copy workspace configuration
COPY package.json pnpm-workspace.yaml pnpm-lock.yaml ./
COPY tsconfig.base.json ./

# Copy package.json files (excluding web-ui, deployed separately)
COPY packages/shared/package.json ./packages/shared/
COPY services/doc-store/package.json ./services/doc-store/
COPY services/vector-store/package.json ./services/vector-store/
COPY services/llm-agents/package.json ./services/llm-agents/
COPY services/orchestrator/package.json ./services/orchestrator/

# Install ALL dependencies (needed for prisma generate)
RUN pnpm install --frozen-lockfile

# Copy Prisma schema and regenerate client
COPY --from=builder /app/services/doc-store/prisma ./services/doc-store/prisma
RUN pnpm --filter @comic-orchestrator/doc-store db:generate

# Copy built artifacts from builder
COPY --from=builder /app/packages/shared/dist ./packages/shared/dist
COPY --from=builder /app/services/doc-store/dist ./services/doc-store/dist
COPY --from=builder /app/services/vector-store/dist ./services/vector-store/dist
COPY --from=builder /app/services/llm-agents/dist ./services/llm-agents/dist
COPY --from=builder /app/services/orchestrator/dist ./services/orchestrator/dist

# Create directory for generated images
RUN mkdir -p /app/generated-images

# Set ownership
RUN chown -R orchestrator:nodejs /app

# Switch to non-root user
USER orchestrator

# Expose port
EXPOSE 3000

# Set environment variables
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0
ENV IMAGE_LOCAL_PATH=/app/generated-images
ENV IMAGE_STORAGE_TYPE=local

# Health check
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:3000/health || exit 1

# Start the service
CMD ["node", "services/orchestrator/dist/index.js"]
