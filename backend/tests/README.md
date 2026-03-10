# Backend Tests

Centralized test suite for the Volt-Link Go backend. Tests are organized by domain under `handlers/`, `utils/`, and shared helpers in `helpers/`.

## Conventions

- **Package tests**: Co-located `*_test.go` files in `backend/handlers` remain for fast, package-local tests (e.g. validation-only).
- **Centralized tests**: Tests under `backend/tests/` exercise handlers and utilities with a shared in-memory DB (SQLite) where needed.
- **Helpers**: Use `helpers/http.go` for building Gin request/response and `helpers/db.go` for test DB setup.
- **Fixtures**: Shared test data lives under `fixtures/` (e.g. JSON or Go structs).

## Running tests

From the **repository root**:

```bash
make test                 # Run all backend tests
make test-coverage        # Generate coverage report (business logic and HTTP layers only; excludes docs, seed, models, DB wiring, CLI scripts)
make test-coverage-check  # Fail if overall coverage below threshold (default 80%)
```

From the **backend** directory:

```bash
go test ./...                    # All packages including tests/
go test ./handlers/... ./tests/...  # Handlers + centralized tests
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out
```

## Coverage policy

- **Target**: **≥80%** line coverage over backend business logic and HTTP layers: `backend/handlers`, `backend/routes`, `backend/config`, and centralized tests under `backend/tests/` (excluding data-only `models`, `database` wiring, generated `docs`, `seed`, and CLI `scripts`).
- **Enforcement** (`make test-coverage-check`): Single overall percentage from one profile; fails if below `COVERAGE_THRESHOLD` (default 80%). The gate currently enforces 80% on this surface area.

## Structure

```
backend/tests/
├── README.md           # This file
├── helpers/            # Shared test utilities
│   ├── http.go        # Gin request/recorder helpers
│   └── db.go          # In-memory DB setup for tests
├── handlers/           # Handler-level tests (HTTP + DB)
├── utils/              # Tests for shared utilities (e.g. pagination)
└── fixtures/           # Shared test data (optional)
```
