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
make test              # Run all backend tests
make test-coverage     # Generate coverage report (excludes generated docs)
make test-coverage-check  # Fail if overall coverage below threshold (default 48%)
```

From the **backend** directory:

```bash
go test ./...                    # All packages including tests/
go test ./handlers/... ./tests/...  # Handlers + centralized tests
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out
```

## Coverage policy

- **Target**: **≥80%** line coverage over all maintainable packages (generated `docs` excluded).
- **Enforcement** (`make test-coverage-check`): Single overall percentage from one profile; fails if below `COVERAGE_THRESHOLD` (default 48%). Raise threshold over time: 48% → 65% → 80%.
- **Phased**: Current gate passes at 48%; add tests under `backend/tests/handlers`, `backend/tests/seed`, and package tests to reach 65% then 80%.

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
