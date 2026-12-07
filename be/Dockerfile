# Stage 1: Install dependencies
FROM oven/bun:1-alpine AS deps
WORKDIR /app

COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Stage 2: Final minimal runner
FROM oven/bun:1-alpine AS runner
WORKDIR /app

ENV NODE_ENV=production
ENV PORT=3000

# Copy dependencies from deps stage with proper permissions
COPY --from=deps --chown=bun:bun /app/node_modules ./node_modules

# Copy application source code and configuration with proper permissions
COPY --chown=bun:bun package.json tsconfig.json drizzle.config.ts ./
COPY --chown=bun:bun src ./src

# Run as non-root user
USER bun

EXPOSE 3000

CMD ["bun", "run", "src/index.ts"]
