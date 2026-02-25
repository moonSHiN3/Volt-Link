# Build stage
FROM golang:1.24.0-alpine AS builder

WORKDIR /app

# Install build dependencies
RUN apk add --no-cache gcc musl-dev

# Copy go mod and sum files
COPY go.mod go.sum ./
RUN go mod download

# Copy the source code
COPY . .

# Build the application
RUN CGO_ENABLED=0 GOOS=linux go build -o voltlink-api .

# Run stage
FROM alpine:latest

WORKDIR /app

RUN apk add --no-cache ca-certificates

# Copy the binary from builder
COPY --from=builder /app/voltlink-api .

# Expose the API port
EXPOSE 3001

# Command to run the executable
CMD ["./voltlink-api"]
