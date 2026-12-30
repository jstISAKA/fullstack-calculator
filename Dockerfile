# 1. Build the frontend into static files.
FROM node:22-alpine AS frontend
WORKDIR /app
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

# 2. Build the backend into a single binary that needs no system libraries.
FROM golang:1.27-alpine AS backend
WORKDIR /app
COPY backend/ ./
RUN CGO_ENABLED=0 go build -o /calculator .

# 3. Keep only the binary and the static files.
FROM scratch
COPY --from=backend /calculator /calculator
COPY --from=frontend /app/dist /static
ENV ADDR=:8080 STATIC_DIR=/static
# Any user id other than root (0).
USER 65534
EXPOSE 8080
ENTRYPOINT ["/calculator"]
