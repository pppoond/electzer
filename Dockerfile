# Stage 1: Build Vite frontend
FROM node:24-alpine AS web-builder
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci --legacy-peer-deps

COPY index.html tsconfig.json vite.config.ts ./
COPY public ./public
COPY src ./src
RUN npm run build

# Stage 2: Build static Go API binary
FROM golang:1.23-alpine AS api-builder
WORKDIR /src

COPY server/go.mod server/go.sum ./
RUN go mod download

COPY server ./
RUN CGO_ENABLED=0 GOOS=linux go build -ldflags="-s -w" -o /out/electzer-server ./cmd/server

# Stage 3: Ultra-lightweight Alpine runtime (~18MB image, ~10-15MiB RAM)
FROM alpine:3.21
WORKDIR /app

RUN apk add --no-cache ca-certificates tzdata

ENV PORT=3001
ENV TZ=Asia/Bangkok

COPY --from=api-builder /out/electzer-server ./electzer-server
COPY --from=web-builder /app/dist ./dist

EXPOSE 3001

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD wget -qO- http://127.0.0.1:3001/api/health || exit 1

CMD ["./electzer-server"]
