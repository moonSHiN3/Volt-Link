# Volt-Link Platform

Volt-Link is a high-performance, production-ready platform for managing electric vehicle (EV) fleets, charging stations, and grid interaction.

## Architecture

The application is built using a modern full-stack architecture:

- **Frontend**: React-based dashboard with Vite, Tailwind CSS, and Shadcn UI.
- **Proxy Server**: Node.js/Express server (handles authentication and API routing).
- **Backend API**: Go (Gin Gonic) service for high-concurrency data processing and business logic.
- **Database**: PostgreSQL with GORM (Go Object Relational Mapper).
- **Documentation**: Swagger UI for API exploration.

## Project Structure

```
Volt-Link/
├── attached_assets/          # Static assets (images, etc.)
├── backend/                  # Go API service
│   ├── database/             # DB connection & migrations
│   ├── handlers/             # Route handlers
│   ├── models/               # GORM models
│   ├── routes/               # Route registration
│   ├── seed/                 # Database seed data
│   ├── docs/                 # Swagger generated docs
│   ├── tests/                # Centralized backend tests (handlers, utils, helpers)
│   └── main.go
├── frontend/                 # Node.js + React frontend
│   ├── client/               # React app (Vite)
│   │   └── src/
│   │       ├── components/   # UI components
│   │       ├── hooks/        # TanStack Query hooks
│   │       ├── pages/        # Page components
│   │       └── shared/       # Types & utilities
│   ├── server/               # Express proxy/static server
│   ├── script/               # Build scripts
│   ├── Dockerfile            # Frontend Docker image
│   ├── .dockerignore
│   └── package.json
├── docker-compose.yml
├── Makefile
└── README.md
```

## Getting Started

### Prerequisites

- Docker and Docker Compose
- Node.js (v20+)
- Go (v1.24+)

### Quick Start with Docker (Recommended)

To start the entire platform including the database in a containerized environment:

```bash
docker compose up --build
```

The application will be available at:
- **Frontend**: [http://localhost:8080](http://localhost:8080)
- **API Swagger Docs**: [http://localhost:3001/api/v1/swagger/index.html](http://localhost:3001/api/v1/swagger/index.html)

### Local Development

1. **Database**: Start a local PostgreSQL instance and set `DATABASE_URL`.
   ```bash
   docker compose up --build db
   ```

2. **Backend (with Hot-Reload)**:
   ```bash
   make dev-backend
   ```
   *Requires [Air](https://github.com/air-verse/air) to be installed.*

3. **Frontend**:
   ```bash
   make dev-frontend
   # or manually:
   cd frontend && npm install && npm run dev
   ```

Run the full stack locally:

```bash
make dev
```

### Makefile Commands

| Command | Description |
| --- | --- |
| `make swagger` | Generate Swagger documentation |
| `make build-backend` | Build the Go API binary (auto-generates docs) |
| `make run-backend` | Run the Go API directly (auto-generates docs) |
| `make dev-backend` | Run the Go API with live-reload (Air) |
| `make build-frontend` | Build the production frontend (`frontend/` context) |
| `make dev-frontend` | Run the frontend dev server |
| `make dev` | Run the full stack locally |
| `make db-seed` | Seed database data only (no truncation) |
| `make db-drop` | Drop all configured database tables |
| `make test` | Run all backend tests |
| `make test-coverage` | Generate backend coverage report (`backend/coverage.html`, focusing on business logic and HTTP layers; excludes generated docs, seed data, models, DB wiring, and CLI scripts) |
| `make test-coverage-check` | Fail if overall coverage over that surface area is below threshold (default 80%; target 80%) |
| `make clean` | Remove build artifacts |

### Backend testing

From the repo root, run `make test` to execute all backend unit tests. Use `make test-coverage` to generate a coverage report and `make test-coverage-check` to enforce overall coverage (default threshold 80%; goal 80% over backend business logic and HTTP layers, excluding generated docs, seed data, models, DB wiring, and CLI scripts). Override with `COVERAGE_THRESHOLD=80 make test-coverage-check`. See [backend/tests/README.md](backend/tests/README.md) for conventions and structure.

The QA workflow (`.github/workflows/qa.yml`) runs `make test-coverage-check` in the `backend-tests` job whenever backend code changes and **fails the build if coverage over this surface area drops below 80%**.

## API Documentation

The API is fully documented using Swagger. When the platform is running, visit the `/api/v1/swagger/index.html` endpoint to explore and test the available APIs.

## License

MIT
