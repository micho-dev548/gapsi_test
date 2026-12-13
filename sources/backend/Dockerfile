# Build multi-stage: Go 1.27.1 fijo (el buildpack de Cloud Run puede no tenerlo aún).
FROM golang:1.27.1-alpine AS build
WORKDIR /src
COPY go.mod go.sum ./
RUN go mod download
COPY . .
# Binario estático: el SDK de Firestore no necesita cgo.
RUN CGO_ENABLED=0 go build -trimpath -ldflags="-s -w" -o /out/api ./cmd/api

# Imagen final mínima, sin shell y como usuario no root.
FROM gcr.io/distroless/static-debian12:nonroot
COPY --from=build /out/api /api
# Cloud Run inyecta PORT; 8081 es solo el valor local por defecto.
ENV PORT=8081
EXPOSE 8081
ENTRYPOINT ["/api"]
