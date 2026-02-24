# Volt-Link Platform

Volt-Link is a high-performance, production-ready platform for managing electric vehicle (EV) fleets, charging stations, and grid interaction.

## Architecture

The application is built using a modern full-stack architecture:

- **Frontend**: React-based dashboard with Vite, Tailwind CSS, and Shadcn UI.
- **Proxy Server**: Node.js/Express server (handles authentication and API routing).
- **Backend API**: Go (Gin Gonic) service for high-concurrency data processing and business logic.
- **Database**: PostgreSQL with Drizzle ORM.
- **Documentation**: Swagger UI for API exploration.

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
- **API Swagger Docs**: [http://localhost:8080/api/v1/swagger/index.html](http://localhost:8080/api/v1/swagger/index.html)

### Local Development

1. **Database**: Start a local PostgreSQL instance and set `DATABASE_URL`.
2. **Backend**:
   ```bash
   cd backend
   go mod download
   go run main.go
   ```
3. **Frontend & Proxy**:
   ```bash
   npm install
   npm run dev
   ```

## Production Considerations

### 1. Hardening
- Use environment variables for all secrets (`DATABASE_URL`, `SESSION_SECRET`).
- Enable HTTPS at the load balancer level.
- Set `NODE_ENV=production`.

### 2. Scalability
- The Go backend is stateless and can be scaled horizontally.
- Use a managed database service (e.g., AWS RDS, Supabase) for production.
- Implement Redis for session management in a multi-node setup.

### 3. Monitoring & Logging
- The application uses structured logging.
- Integrate with Prometheus/Grafana or ELK stack for production observability.

## API Documentation

The API is fully documented using Swagger. When the platform is running, visit the `/api/v1/swagger/index.html` endpoint to explore and test the available APIs.

## License

MIT
