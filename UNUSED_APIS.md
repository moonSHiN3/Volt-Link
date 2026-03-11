# Unused Backend APIs

This document lists all backend API endpoints that are not currently being used by the frontend application.

## Summary

| Category | Count |
|----------|-------|
| **Total Backend APIs** | 104 |
| **Used by Frontend** | 61 |
| **Unused APIs** | 43 |

---

## Unused APIs by Category

### Users APIs (7 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/users` | GetUsers |
| POST | `/api/v1/users` | CreateUser |
| PUT | `/api/v1/users/:id` | UpdateUser |
| DELETE | `/api/v1/users/:id` | DeleteUser |
| GET | `/api/v1/users/:id/family` | GetFamilyMembers |
| POST | `/api/v1/users/:id/family` | AddFamilyMember |
| DELETE | `/api/v1/users/:id/family/:fid` | DeleteFamilyMember |

### Fleets APIs (4 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/fleets/:id` | GetFleet |
| POST | `/api/v1/fleets` | CreateFleet |
| PUT | `/api/v1/fleets/:id` | UpdateFleet |
| DELETE | `/api/v1/fleets/:id` | DeleteFleet |

### Vehicles APIs (3 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| POST | `/api/v1/vehicles` | CreateVehicle |
| PUT | `/api/v1/vehicles/:id` | UpdateVehicle |
| DELETE | `/api/v1/vehicles/:id` | DeleteVehicle |

### Charging Stations APIs (8 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| POST | `/api/v1/charging-stations` | CreateStation |
| PUT | `/api/v1/charging-stations/:id` | UpdateStation |
| DELETE | `/api/v1/charging-stations/:id` | DeleteStation |
| POST | `/api/v1/charging-stations/:id/ratings` | CreateStationRating |
| GET | `/api/v1/charging-stations/:id/ratings` | GetAllStationRatings |
| POST | `/api/v1/charging-stations/:id/issues` | ReportStationIssue |
| GET | `/api/v1/charging-stations/:id/issues` | GetStationIssues |
| GET | `/api/v1/charging-stations/:id/rates` | GetStationRates |

### Recommendations APIs (4 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/recommendations/:id` | GetRecommendation |
| POST | `/api/v1/recommendations` | CreateRecommendation |
| PUT | `/api/v1/recommendations/:id` | UpdateRecommendation |
| DELETE | `/api/v1/recommendations/:id` | DeleteRecommendation |

### Bookings APIs (1 endpoint)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/bookings/:id/session` | GetSessionByBookingID |

### Sessions APIs (3 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/sessions` | GetSessions |
| GET | `/api/v1/sessions/:id` | GetSession |
| PATCH | `/api/v1/sessions/:id/start` | UpdateSession |

### Discom Grid APIs (9 endpoints)

| Method | Endpoint | Handler |
|--------|----------|---------|
| GET | `/api/v1/discoms/:discom_id/grid-locations` | GetGridLocations |
| GET | `/api/v1/discoms/:discom_id/grid-locations/:id` | GetGridLocation |
| POST | `/api/v1/discoms/:discom_id/grid-locations` | CreateGridLocation |
| PUT | `/api/v1/discoms/:discom_id/grid-locations/:id` | UpdateGridLocation |
| DELETE | `/api/v1/discoms/:discom_id/grid-locations/:id` | DeleteGridLocation |
| GET | `/api/v1/discoms/:discom_id/grid-tariffs/:id` | GetGridTariff |
| POST | `/api/v1/discoms/:discom_id/grid-tariffs` | CreateGridTariff |
| DELETE | `/api/v1/discoms/:discom_id/grid-tariffs/:id` | DeleteGridTariff |
| GET | `/api/v1/discoms/:discom_id/grid-pricing-logs` | GetGridPricingChangeLogs |

### Utility APIs (2 endpoints)

These are typically not called from the UI:

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/v1/health` | Health check endpoint |
| GET | `/api/v1/swagger/*any` | API documentation |

---

## Notes

- **Last Updated:** March 2026
- **Source:** `backend/routes/routes.go`
- **Frontend:** `frontend/client/src/hooks/useApi.ts`

Many of these unused APIs are CRUD operations (Create, Update, Delete) that may be intentionally reserved for:
- Admin functionality not yet implemented
- Mobile app integration
- Future feature development
- External API consumers

### Removed APIs (no longer in backend)
The following APIs have been removed from the backend:
- `GET /api/v1/users/:id/profile` - GetB2CProfile (redundant - use `/users/:id`, `/users/:id/family`, `/users/:id/sustainability` separately)
- `POST /api/v1/fleets/:id/action-recommendations` - CreateFleetActionRecommendation
- `POST /api/v1/b2c/credits/transfer` - TransferCredits
- `POST /api/v1/b2c/credits/sell` - SellCredits
- `POST /api/v1/b2c/credits/earn` - EarnCredits

The B2C credit endpoints were replaced by the new unified Energy Credits API (`/api/v1/users/:id/energy-credits/*`).
