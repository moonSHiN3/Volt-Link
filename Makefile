# Makefile for Volt-Link Platform

.PHONY: all build build-backend build-frontend dev dev-backend dev-frontend test test-coverage test-coverage-report test-coverage-check clean help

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

## Backend tests and coverage
## Excludes generated docs package so threshold is over maintainable code. Uses -coverpkg so tests in backend/tests/ count.
COVERAGE_THRESHOLD ?= 48

test:
	@echo "Running backend tests..."
	cd backend && go test ./...

# Exclude generated docs from coverage so 80%% target is over maintainable packages only.
COVERPKG = $(shell cd backend && go list ./... | grep -v '/docs$$' | tr '\n' ',' | sed 's/,$$//')

test-coverage:
	@echo "Generating backend coverage report (all packages except generated docs)..."
	cd backend && go test -coverpkg="$(COVERPKG)" -coverprofile=coverage.out ./...
	cd backend && go tool cover -html=coverage.out -o coverage.html
	@echo "Coverage report: backend/coverage.html"
	@$(MAKE) test-coverage-report

# Print package-level and total coverage from single profile (deterministic).
test-coverage-report:
	@echo "--- Coverage (package-level and total) ---"
	@cd backend && go tool cover -func=coverage.out 2>/dev/null || (echo "Run 'make test-coverage' first." && exit 1)

# Strict overall coverage: one profile, fail if total below COVERAGE_THRESHOLD (phased: 30 -> 50 -> 65 -> 80).
test-coverage-check: test-coverage
	@cd backend && go tool cover -func=coverage.out | awk '/total:/ {gsub(/%/,""); pct=$$3; if (pct < $(COVERAGE_THRESHOLD)) { print "Overall coverage " pct "% is below threshold " $(COVERAGE_THRESHOLD) "% (see backend/tests/README.md)."; exit 1 } else { print "Overall coverage " pct "% (threshold " $(COVERAGE_THRESHOLD) "%)."; exit 0 }}'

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
	@echo "  make test            - Run all backend tests"
	@echo "  make test-coverage   - Generate backend coverage report (backend/coverage.html)"
	@echo "  make test-coverage-report - Print package-level and total coverage from last run"
	@echo "  make test-coverage-check - Fail if overall coverage below threshold (default 48%%, target 80%%)"
	@echo "  make clean           - Remove build artifacts"
