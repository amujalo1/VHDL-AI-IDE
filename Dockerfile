# Multi-stage Dockerfile for VHDL AI IDE

# Stage 1: Build Frontend
FROM node:18-alpine AS frontend-builder

WORKDIR /app/frontend

# Copy package files
COPY frontend/package*.json ./

# Install dependencies
RUN npm ci --only=production

# Copy source code
COPY frontend/ ./

# Build frontend
RUN npm run build

# Stage 2: Build Backend
FROM golang:1.21-alpine AS backend-builder

WORKDIR /app/backend

# Install build dependencies
RUN apk add --no-cache git

# Copy go mod files
COPY backend/go.mod backend/go.sum ./

# Download dependencies
RUN go mod download

# Copy source code
COPY backend/ ./

# Build backend binary
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-w -s" -o vhdl-ai-ide-server cmd/server/main.go

# Stage 3: Final Runtime Image
FROM alpine:3.18

# Install runtime dependencies
RUN apk add --no-cache \
    ca-certificates \
    tzdata \
    curl

# Create non-root user
RUN addgroup -g 1001 -S vhdl-ai-ide && \
    adduser -S -D -H -u 1001 -h /app -s /sbin/nologin -G vhdl-ai-ide -g vhdl-ai-ide vhdl-ai-ide

WORKDIR /app

# Copy backend binary
COPY --from=backend-builder /app/backend/vhdl-ai-ide-server ./

# Copy frontend build
COPY --from=frontend-builder /app/frontend/dist ./frontend/

# Copy configuration files
COPY backend/.env.production ./.env

# Create necessary directories
RUN mkdir -p logs data && \
    chown -R vhdl-ai-ide:vhdl-ai-ide /app

# Switch to non-root user
USER vhdl-ai-ide

# Expose port
EXPOSE 8081

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:8081/api/health || exit 1

# Start the application
CMD ["./vhdl-ai-ide-server"]