# Makefile for Volt-Link Platform

.PHONY: all build build-backend build-frontend dev dev-backend dev-frontend test clean help

# Default target
all: help

## Backend Commands
swagger:
	@echo "Generating Swagger documentation..."
	cd backend && swag init

build-backend: swagger
	@echo "Building Go backend..."
	cd backend && go build -o ../bin/voltlink-api .

run-backend: swagger
	@echo "Running Go backend..."
	cd backend && go run main.go

dev-backend:
	@echo "Starting Go backend with Air (hot-reload)..."
	cd backend && air

## Frontend Commands
build-frontend:
	@echo "Building Frontend..."
	cd frontend && npm run build

dev-frontend:
	@echo "Starting Frontend & Proxy..."
	cd frontend && npm run dev

## Combined Commands
dev:
	@echo "Starting Full Stack Development Environment..."
	cd frontend && npm run dev

## Maintenance
clean:
	@echo "Cleaning up binaries and temporary files..."
	rm -rf bin/
	rm -rf backend/tmp/
	rm -rf frontend/dist/

db-seed:
	@echo "Seeding database data (without truncating tables)..."
	cd backend && go run ./scripts/dbseed

db-drop:
	@echo "Dropping all configured database tables (no migrations, no seed)..."
	cd backend && go run ./scripts/dbdrop

help:
	@echo "Volt-Link Makefile Commands:"
	@echo "  make swagger         - Generate Swagger documentation"
	@echo "  make build-backend   - Build the Go API binary (auto-generates swagger)"
	@echo "  make run-backend     - Run the Go API directly (auto-generates swagger)"
	@echo "  make dev-backend     - Run the Go API with live-reload (Air)"
	@echo "  make build-frontend  - Build the production frontend"
	@echo "  make dev-frontend    - Run the frontend development server"
	@echo "  make dev             - Run the full stack locally"
	@echo "  make db-seed         - Seed database data only (no truncation)"
	@echo "  make db-drop         - Drop all configured tables only (no migrations, no seed)"
	@echo "  make clean           - Remove build artifacts"
