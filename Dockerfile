# ============================================
# Stage 1: Dependencies
# ============================================
FROM oven/bun:1.3.4-slim AS deps

WORKDIR /app

# Copy package files
COPY package.json bun.lock ./

# Install production dependencies only
RUN bun install --frozen-lockfile --production

# ============================================
# Stage 2: Builder
# ============================================
FROM oven/bun:1.3.4-slim AS builder

WORKDIR /app

# Copy package files
COPY package.json bun.lock ./

# Install all dependencies (including dev)
RUN bun install --frozen-lockfile

# Copy source code
COPY . .

# Build TypeScript to JavaScript
RUN bun build src/server.ts --outdir dist --target node

# ============================================
# Stage 3: Runtime (Production)
# ============================================
FROM oven/bun:1.3.4-slim AS runtime

# Install dumb-init for proper signal handling
RUN apt-get update && \
    apt-get install -y --no-install-recommends dumb-init && \
    rm -rf /var/lib/apt/lists/*

# Create non-root user for security
RUN groupadd -r suiverify && \
    useradd -r -g suiverify -s /bin/false suiverify

WORKDIR /app

# Copy production dependencies from deps stage
COPY --from=deps --chown=suiverify:suiverify /app/node_modules ./node_modules

# Copy built application from builder stage
COPY --from=builder --chown=suiverify:suiverify /app/dist ./dist

# Copy necessary runtime files
COPY --chown=suiverify:suiverify package.json ./
COPY --chown=suiverify:suiverify data ./data

# Switch to non-root user
USER suiverify

# Expose port
EXPOSE 3001

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD bun run -e "fetch('http://localhost:3001/api/settlement/health').then(r => r.ok ? process.exit(0) : process.exit(1))"

# Use dumb-init to handle signals properly
ENTRYPOINT ["dumb-init", "--"]

# Start application
CMD ["bun", "dist/server.js"]
