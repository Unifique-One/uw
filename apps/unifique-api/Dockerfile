FROM golang:1.26.11-alpine AS builder
WORKDIR /build
COPY go.mod go.sum ./
RUN go mod download
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o unifique-api ./cmd/apps

FROM alpine:3.19
RUN addgroup -S appgroup && adduser -S appuser -G appgroup
WORKDIR /app
COPY --from=builder /build/unifique-api .
USER appuser
EXPOSE 8080
ENTRYPOINT ["/app/unifique-api"]
