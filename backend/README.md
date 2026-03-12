# VoltLink Backend

REST API server for the VoltLink EV charging and fleet management platform. The backend serves three main user personas: **B2C Customers** (booking charging slots, earning energy credits, sustainability tracking), **CPO (Charge Point Operator) Managers** (managing charging stations, EVSEs, connectors, tariffs, analytics), and **DISCOM (Distribution Company) Managers** (grid locations, tariffs, power generation, demand forecasting).

## Tech Stack


| Component         | Technology                                        |
| ----------------- | ------------------------------------------------- |
| Language          | Go 1.24                                           |
| Web Framework     | [Gin](https://github.com/gin-gonic/gin)           |
| ORM               | [GORM](https://gorm.io/)                          |
| Database          | PostgreSQL 16 (prod), SQLite (tests)              |
| API Documentation | [Swagger/OpenAPI](https://swagger.io/) via swaggo |
| Hot Reload        | [Air](https://github.com/cosmtrek/air)            |


---

## Architecture

### Request Flow

```mermaid
flowchart LR
    Client[Client]
    Router[Gin Router]
    CORS[CORS Middleware]
    Handlers[Handlers]
    ORM[GORM]
    DB[(PostgreSQL)]
    Swagger[Swagger UI]

    Client --> Router
    Router --> CORS
    CORS --> Handlers
    Handlers --> ORM
    ORM --> DB
    Router --> Swagger
```



### Layered Architecture

```mermaid
flowchart TB
    subgraph api [API Layer]
        routes[routes/]
        handlers[handlers/]
    end

    subgraph data [Data Layer]
        models[models/]
        database[database/]
    end

    subgraph infra [Infrastructure]
        config[config/]
        seed[seed/]
    end

    routes --> handlers
    handlers --> models
    handlers --> database
    database --> models
    config --> database
    seed --> database
```



---

## Project Structure

```
backend/
├── main.go                      # Application entry point
├── go.mod                       # Go module definition
├── go.sum                       # Dependency checksums
├── Dockerfile                   # Multi-stage Docker build
├── .env.example                 # Environment variable template
├── .air.toml                    # Air hot-reload configuration
├── start.sh                     # Replit/runner startup script
│
├── config/
│   ├── config.go                # Environment configuration loader
│   └── config_test.go
│
├── database/
│   ├── database.go              # DB connection, migrations, custom indexes
│   └── database_test.go
│
├── models/                      # GORM entity definitions
│   ├── user.go                  # User entity (drivers, admins, CPO/DISCOM managers, B2C customers)
│   ├── fleet.go                 # Fleet entity
│   ├── vehicle.go               # Vehicle entity
│   ├── booking.go               # Booking entity
│   ├── session.go               # Charging session entity
│   ├── cpo_location.go          # CPO charging station location
│   ├── evse.go                  # Electric Vehicle Supply Equipment
│   ├── connector.go             # Connector (charging port)
│   ├── cpo_tariff.go            # CPO pricing tariffs
│   ├── cpo_consumption.go       # CPO consumption records
│   ├── cpo_demand_forecast.go   # CPO demand forecasts
│   ├── energy_source.go         # Energy source definitions
│   ├── grid_location.go         # DISCOM grid location
│   ├── grid_tariff.go           # Grid pricing tariffs
│   ├── grid_pricing_change_log.go # Tariff change audit log
│   ├── discom_power_generation.go # Power generation records
│   ├── discom_demand_forecast.go  # DISCOM demand forecasts
│   ├── ai_recommendation.go     # AI charging recommendations
│   ├── alert.go                 # Fleet alerts
│   ├── analytics_data.go        # Cost and usage data points
│   ├── driver_compliance_log.go # Driver compliance tracking
│   ├── family_member.go         # B2C family sharing
│   ├── station_rating.go        # Station ratings
│   ├── station_issue_report.go  # Station issue reports
│   ├── sustainability_score.go  # User sustainability scores
│   ├── energy_credit_ledger.go  # Energy credit accounts, ledger, transfers
│   └── extended_vehicle.go      # DTO for extended vehicle view
│
├── handlers/                    # HTTP request handlers
│   ├── user_handler.go          # User CRUD, sessions, compliance, family, sustainability, energy credits
│   ├── fleet_handler.go         # Fleet CRUD, vehicles, analytics, alerts
│   ├── vehicle_handler.go       # Vehicle CRUD, recommendations
│   ├── station_handler.go       # Charging station CRUD, slots, forecasts
│   ├── station_feedback_handler.go # Ratings and issue reports
│   ├── booking_handler.go       # Booking CRUD
│   ├── b2c_booking_handler.go   # B2C booking cancellation
│   ├── b2c_handler.go           # B2C family, sustainability, leaderboard
│   ├── session_handler.go       # Session CRUD, start/stop
│   ├── energy_handler.go        # Energy sources
│   ├── energy_credit_handler.go # Energy credit balance, ledger, transfers
│   ├── cpo_analytics.go         # CPO dashboard, performance, revenue analytics
│   ├── discom_handler.go        # DISCOM dashboard, power generation, consumption
│   ├── grid_handler.go          # Grid locations, tariffs, pricing logs
│   ├── alert_handler.go         # Fleet alerts
│   ├── recommendation_handler.go # AI recommendations CRUD
│   ├── pagination.go            # Pagination utilities
│   ├── forecast_utils.go        # Forecast helper functions
│   └── booking_handler_test.go  # Package-local tests
│
├── routes/
│   └── routes.go                # Gin router setup, CORS, route registration
│
├── seed/
│   └── seed.go                  # Database seeding logic (~1900 lines)
│
├── scripts/
│   ├── dbseed/
│   │   └── main.go              # Standalone seed utility
│   └── dbdrop/
│       └── main.go              # Database table drop utility
│
├── docs/                        # Generated Swagger documentation
│   ├── docs.go
│   ├── swagger.json
│   └── swagger.yaml
│
├── tests/                       # Centralized test suite
│   ├── README.md                # Test documentation
│   ├── handlers/                # Handler integration tests
│   ├── helpers/                 # Test utilities (DB, HTTP)
│   ├── routes/                  # Route tests
│   ├── seed/                    # Seed tests
│   ├── utils/                   # Utility tests
│   └── fixtures/                # Test fixtures
│
└── tmp/                         # Air build output (gitignored)
```

---

## Entity-Relationship Diagram

```mermaid
erDiagram
    User ||--o{ Fleet : manages
    User ||--o{ Booking : creates
    User ||--o| Vehicle : drives
    User ||--o{ FamilyMember : has
    User ||--o{ StationRating : submits
    User ||--o{ StationIssueReport : reports
    User ||--o| SustainabilityScore : has
    User ||--o| EnergyCreditAccount : owns
    User ||--o{ DriverComplianceLog : logs
    User ||--o{ AIRecommendation : receives
    User ||--o{ CPOLocation : manages_cpo
    User ||--o{ GridLocation : manages_discom

    Fleet ||--o{ Vehicle : contains
    Fleet ||--o{ Alert : generates
    Fleet ||--o{ CostDataPoint : tracks_cost
    Fleet ||--o{ UsageDataPoint : tracks_usage

    Vehicle ||--o{ Booking : reserved_for
    Vehicle }o--|| Fleet : belongs_to
    Vehicle }o--o| User : assigned_driver

    Booking }o--|| User : booked_by
    Booking }o--|| Vehicle : for_vehicle
    Booking }o--|| Connector : at_connector
    Booking ||--o| Session : starts

    Session }o--o| Booking : from_booking
    Session }o--|| Connector : uses
    Session }o--|| Vehicle : charges
    Session }o--|| User : initiated_by

    CPOLocation ||--o{ EVSE : has
    CPOLocation ||--o{ CPOTariff : prices
    CPOLocation ||--o{ CPOConsumption : records
    CPOLocation ||--o{ CPODemandForecast : forecasts
    CPOLocation }o--o| GridLocation : connected_to
    CPOLocation }o--|| User : managed_by_cpo

    EVSE ||--o{ Connector : contains
    EVSE }o--o| EnergySource : powered_by

    Connector }o--|| EVSE : part_of
    Connector }o--o| CPOTariff : priced_by

    GridLocation ||--o{ GridTariff : has_tariffs
    GridLocation ||--o{ GridPricingChangeLog : logs_changes
    GridLocation ||--o{ CPOLocation : supplies
    GridLocation ||--o{ DiscomPowerGeneration : generates
    GridLocation ||--o{ DiscomDemandForecast : forecasts
    GridLocation }o--|| User : managed_by_discom

    EnergyCreditAccount ||--o{ EnergyCreditLedgerEntry : tracks
    EnergyCreditAccount }o--|| User : belongs_to

    EnergyCreditTransfer }o--|| EnergyCreditAccount : from_account
    EnergyCreditTransfer }o--|| EnergyCreditAccount : to_account
```



---

## Domain Concepts

### User Roles


| Role           | Description                                   |
| -------------- | --------------------------------------------- |
| `driver`       | Fleet driver assigned to a vehicle            |
| `admin`        | System administrator                          |
| `FLEET_MGR`    | Fleet manager overseeing vehicles and drivers |
| `CPO_MGR`      | Charge Point Operator manager                 |
| `DISCOM_MGR`   | Distribution Company manager                  |
| `B2C_CUSTOMER` | End consumer using the platform               |


### Domain Areas

#### B2C Customer

- **Bookings**: Reserve charging slots at stations
- **Sessions**: Track charging/V2G sessions with kWh, cost, carbon savings
- **Sustainability**: Track and compare sustainability scores on leaderboard
- **Energy Credits**: Earn ONDC credits from charging, transfer credits to others
- **Family Sharing**: Add family members to share benefits
- **Station Feedback**: Rate stations and report issues

#### CPO Manager

- **Charging Stations**: Manage CPOLocation entities (stations)
- **EVSEs & Connectors**: Configure charging equipment and ports
- **Tariffs**: Set pricing per connector/station
- **Analytics**: Dashboard, performance metrics, revenue tracking
- **Demand Forecasting**: View predicted demand at stations

#### DISCOM Manager

- **Grid Locations**: Manage distribution grid points
- **Grid Tariffs**: Configure grid pricing
- **Power Generation**: Track power generation records
- **Consumption**: Monitor consumption data
- **Demand Forecasting**: Predict grid demand

#### Fleet Manager

- **Fleets**: Create and manage vehicle fleets
- **Vehicles**: Assign drivers, track SOC, location, service dates
- **Alerts**: Monitor fleet alerts
- **Compliance**: Track driver compliance logs
- **Analytics**: View fleet costs and usage over time

---

## API Reference

Base URL: `/api/v1`

For the complete API documentation with all ~75 endpoints, request/response schemas, and interactive testing:

- **Swagger UI**: `http://localhost:3001/api/v1/swagger/index.html`
- **OpenAPI Spec**: `[docs/swagger.json](docs/swagger.json)` / `[docs/swagger.yaml](docs/swagger.yaml)`

**API domains covered**:

- Users (CRUD, sessions, compliance, family, sustainability, energy credits)
- Fleets (CRUD, vehicles, analytics, alerts, costs, usage)
- Vehicles (CRUD, recommendations, active sessions)
- Charging Stations (CRUD, ratings, issues, slots, forecasts)
- Bookings (CRUD, cancellation, session linking)
- Sessions (CRUD, start/stop)
- Energy Sources
- CPO Analytics (dashboard, performance, revenue, pricing)
- DISCOM/Grid Management (dashboard, power generation, consumption, tariffs, forecasts)

---

## Getting Started

### Prerequisites

- **Go 1.24+**: [Download](https://go.dev/dl/)
- **PostgreSQL 16+**: [Download](https://www.postgresql.org/download/)
- **Air** (optional, for hot-reload): `go install github.com/cosmtrek/air@latest`
- **swag** (for Swagger generation): `go install github.com/swaggo/swag/cmd/swag@latest`

### Local Setup

1. **Clone the repository**
  ```bash
   git clone <repository-url>
   cd Volt-Link/backend
  ```
2. **Configure environment**
  ```bash
   cp .env.example .env
   # Edit .env with your PostgreSQL connection string
  ```
3. **Install dependencies**
  ```bash
   go mod download
  ```
4. **Generate Swagger docs** (if modified)
  ```bash
   swag init
   # Or from repo root: make swagger
  ```
5. **Run the server**
  ```bash
   # Direct run
   go run main.go

   # With hot-reload (recommended for development)
   air

   # Or from repo root
   make run-backend    # Direct
   make dev-backend    # With Air
  ```
6. **Access the API**
  - API: `http://localhost:3001/api/v1`
  - Swagger UI: `http://localhost:3001/api/v1/swagger/index.html`
  - Health: `http://localhost:3001/api/v1/health`

### Docker Compose (Full Stack)

From the repository root:

```bash
docker compose up --build
```

Services:


| Service    | Port | Description          |
| ---------- | ---- | -------------------- |
| `db`       | 5432 | PostgreSQL database  |
| `backend`  | 3001 | Go API server        |
| `frontend` | 8080 | Frontend application |


---

## Configuration

Environment variables (see `.env.example`):


| Variable        | Required | Default | Description                                                                                               |
| --------------- | -------- | ------- | --------------------------------------------------------------------------------------------------------- |
| `DATABASE_URL`  | Yes      | -       | PostgreSQL connection string (e.g., `postgresql://user:password@localhost:5432/voltlink?sslmode=disable`) |
| `GO_API_PORT`   | No       | `3001`  | HTTP server port                                                                                          |
| `NODE_ENV`      | No       | -       | Environment mode (development/production)                                                                 |
| `SKIP_GO_START` | No       | -       | Skip Go server start (used by frontend proxy)                                                             |


---

## Database Management

### Migrations

The application uses GORM's `AutoMigrate` for schema management. Migrations run automatically on startup.

**Migrated models** (28 total):

- User, Fleet, Vehicle, Booking, Session
- CPOLocation, CPOConsumption, CPOTariff, CPODemandForecast
- EVSE, Connector, EnergySource
- GridLocation, GridTariff, GridPricingChangeLog
- DiscomPowerGeneration, DiscomDemandForecast
- AIRecommendation, DriverComplianceLog, Alert
- CostDataPoint, UsageDataPoint
- FamilyMember, StationRating, StationIssueReport
- SustainabilityScore, EnergyCreditAccount, EnergyCreditLedgerEntry, EnergyCreditTransfer

**Custom indexes**:

- Partial unique index on `vehicles.driver_id` (WHERE `driver_id IS NOT NULL`) - enforces 1:1 driver-to-vehicle mapping while allowing unassigned vehicles

### Seeding

Demo data is seeded automatically on startup via `seed.Run()`. The seeding is idempotent (checks for existing data before inserting).

**Seed phases**:

1. `seedCoreDomain` - Users, energy sources, fleets, vehicles
2. `seedChargingInfra` - Grid locations/tariffs, CPO locations, EVSEs, connectors
3. `seedOperationalData` - Alerts, costs, usage, bookings, sessions, recommendations, compliance
4. `seedForecastsAndAnalytics` - Power generation, demand forecasts
5. `seedB2CFeatures` - B2C-specific data
6. `seedEnergyCreditAccounts` - Energy credit accounts and initial balances

**Manual commands** (from repo root):

```bash
make db-seed   # Run seed only (no table truncation)
make db-drop   # Drop all tables (destructive)
```

---

## Testing

### Framework

- Go standard `testing` package
- In-memory SQLite for integration tests
- Test helpers in `tests/helpers/` (HTTP request builders, DB setup)

### Running Tests

From repository root:

```bash
make test                  # Run all backend tests
make test-coverage         # Generate coverage report (backend/coverage.html)
make test-coverage-check   # Fail if coverage < 80%
```

From backend directory:

```bash
go test ./...                           # All packages
go test ./handlers/... ./tests/...      # Handlers + centralized tests
go test -coverprofile=coverage.out ./...
go tool cover -html=coverage.out        # View coverage in browser
```

### Test Structure

```
tests/
├── handlers/       # Handler integration tests
│   ├── user_test.go
│   ├── booking_test.go
│   ├── session_test.go
│   └── ...
├── helpers/        # Shared test utilities
│   ├── db.go       # In-memory SQLite setup
│   └── http.go     # Gin test context builders
├── routes/         # Route registration tests
├── seed/           # Seed function tests
├── utils/          # Utility tests (pagination)
└── fixtures/       # Shared test data
```

### Coverage Policy

- **Target**: 80% line coverage on business logic and HTTP layers
- **Included**: `handlers/`, `routes/`, `config/`, `tests/`
- **Excluded**: `docs/`, `seed/`, `models/`, `database/`, `scripts/`

See `tests/README.md` for detailed testing conventions.

---

## Makefile Commands

Run from the repository root:


| Command                    | Description                                   |
| -------------------------- | --------------------------------------------- |
| `make swagger`             | Generate Swagger documentation                |
| `make build-backend`       | Build Go binary (includes swagger generation) |
| `make run-backend`         | Run the API server directly                   |
| `make dev-backend`         | Run with Air hot-reload                       |
| `make dev`                 | Run full stack development environment        |
| `make db-seed`             | Seed database (no truncation)                 |
| `make db-drop`             | Drop all database tables                      |
| `make test`                | Run all backend tests                         |
| `make test-coverage`       | Generate coverage report                      |
| `make test-coverage-check` | Enforce 80% coverage threshold                |
| `make clean`               | Remove build artifacts                        |
| `make help`                | Show all available commands                   |


---

## Deployment

### Docker Build

The Dockerfile uses a multi-stage build:

```dockerfile
# Stage 1: Build
FROM golang:1.24.0-alpine AS builder
# Compiles to static binary: voltlink-api

# Stage 2: Runtime
FROM alpine:latest
# Minimal image with just the binary
EXPOSE 3001
CMD ["./voltlink-api"]
```

Build manually:

```bash
cd backend
docker build -t voltlink-backend .
docker run -p 3001:3001 -e DATABASE_URL="..." voltlink-backend
```

### Production Deployment

The `docker-compose.yml` at repo root provides a complete stack:

```yaml
services:
  db:        # PostgreSQL 16 with health checks
  backend:   # Go API (depends on db health)
  frontend:  # Frontend app (depends on backend)
```

**Environment for production**:

- Set `DATABASE_URL` with production PostgreSQL credentials
- Configure proper SSL (`sslmode=require` or `sslmode=verify-full`)
- Set `NODE_ENV=production`

---

## Pagination

All list endpoints support pagination via query parameters:


| Parameter   | Default | Max  | Description             |
| ----------- | ------- | ---- | ----------------------- |
| `page`      | 1       | -    | Page number (1-indexed) |
| `page_size` | 20      | 2000 | Items per page          |


**Response format**:

```json
{
  "data": [...],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total": 150,
    "total_pages": 8
  }
}
```

**Example**:

```bash
curl "http://localhost:3001/api/v1/users?page=2&page_size=50"
```

---

## Production Readiness Notes

The current implementation is suitable for development and demonstration. The following items should be addressed before production deployment:

### Security


| Gap                                     | Recommendation                                            |
| --------------------------------------- | --------------------------------------------------------- |
| No authentication                       | Implement JWT or OAuth2 authentication middleware         |
| No authorization                        | Add role-based access control (RBAC) to protect endpoints |
| CORS allows all origins (`*`)           | Restrict to specific allowed origins                      |
| No rate limiting                        | Add rate limiting middleware to prevent abuse             |
| No input sanitization beyond validation | Add comprehensive input sanitization                      |


### Database


| Gap                          | Recommendation                                                                                                                           |
| ---------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------- |
| No versioned migrations      | Adopt [golang-migrate](https://github.com/golang-migrate/migrate) or [goose](https://github.com/pressly/goose) for production migrations |
| AutoMigrate in production    | Disable AutoMigrate; use explicit versioned migrations                                                                                   |
| No connection pooling config | Configure GORM connection pool settings                                                                                                  |


### Infrastructure


| Gap                      | Recommendation                                                                  |
| ------------------------ | ------------------------------------------------------------------------------- |
| No external integrations | Add payment gateways, email services as needed                                  |
| No background jobs       | Add job queue (e.g., [asynq](https://github.com/hibiken/asynq)) for async tasks |
| No real-time updates     | Add WebSocket support if real-time features are needed                          |
| No caching layer         | Add Redis for caching frequently accessed data                                  |
| No observability         | Add structured logging, metrics (Prometheus), tracing (OpenTelemetry)           |
| No health check depth    | Enhance `/health` to check DB connectivity                                      |


### Operations


| Gap                    | Recommendation                                                 |
| ---------------------- | -------------------------------------------------------------- |
| Secrets in environment | Use secrets management (Vault, AWS Secrets Manager)            |
| No graceful shutdown   | Implement proper signal handling for zero-downtime deployments |
| No request ID tracking | Add request ID middleware for debugging                        |


---

## License

See repository root for license information.