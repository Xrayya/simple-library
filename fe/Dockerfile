# Stage 1: Build frontend application
FROM oven/bun:1-alpine AS builder
WORKDIR /app

# Copy dependency files and install
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile

# Pass build-time environment arguments for Vite
ARG VITE_AUTH_BASE_URL=http://localhost:3000
ARG VITE_AUTH_BASE_PATH=/api/auth
ENV VITE_AUTH_BASE_URL=$VITE_AUTH_BASE_URL
ENV VITE_AUTH_BASE_PATH=$VITE_AUTH_BASE_PATH

# Copy source code and build production assets
COPY . .
RUN bun run build

# Stage 2: Final minimal runner using Nginx
FROM nginx:alpine AS runner

# Copy custom Nginx configuration for SPA routing
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Copy compiled static assets from builder stage
COPY --from=builder /app/dist /usr/share/nginx/html

EXPOSE 80

CMD ["nginx", "-g", "daemon off;"]
