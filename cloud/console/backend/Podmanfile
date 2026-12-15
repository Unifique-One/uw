FROM docker.io/library/golang:1.22-alpine AS build
WORKDIR /src
COPY go.mod ./
RUN go mod download || true
COPY . .
RUN CGO_ENABLED=0 GOOS=linux go build -o /out/unifique-backend .

FROM docker.io/library/alpine:3.20
RUN adduser -D -H app
USER app
COPY --from=build /out/unifique-backend /usr/local/bin/unifique-backend
EXPOSE 8080
ENTRYPOINT ["/usr/local/bin/unifique-backend"]
