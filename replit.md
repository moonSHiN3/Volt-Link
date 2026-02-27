# VoltLink - Grid-Aware EV Charging Intelligence Platform

## Overview
VoltLink is a B2B grid-aware EV charging decision intelligence platform designed for an investor demo. It features a stunning dark/light dual-theme UI with Swedish minimalism design, glassmorphism effects, GSAP animations, and comprehensive fleet management dashboards.

## Recent Changes
- **Feb 2026**: Added **CPO Station Performance** page (`/performance` under CPO role) — 3 filter dropdowns (date range, station, booking type), 4 summary stat cards (Total Sessions, Energy Dispensed, Avg. Utilization, Green Credits with trends), Recharts AreaChart for hourly traffic inflow + PieChart for B2B/B2C booking distribution, Historical Trends table (7-day), Green Credits tracker (kg CO₂ / renewable % / trees equivalent). Added to CPO sidebar Insights section. Mock data in `client/src/shared/mock-data-performance.ts`. Filters adjust data dynamically.
- **Feb 2026**: Added **CPO Station Detail** page (`/stations/:stationId` under CPO role) — mirrors Vehicle Detail structure: breadcrumb, header with gradient station icon + status badge + Edit/Actions buttons, pill-style 4-tab layout (Details fully built; Performance/Pricing/Bookings "Coming Soon"). Details tab: 3-col hero (map placeholder + Station Information InfoRows + Current Status with utilization bar, availability, power source, next maintenance), Charging Points grid with per-connector status badges, Amenities grid, Supported Connectors pill list. Connector data derived from station mock data. Clicking station cards on Stations list now navigates here. Route added before `/` in CPO switch.
- **Feb 2026**: Added **CPO (Charge Point Operator) tenant** — third tenant alongside Fleet Manager and DISCOM Manager. CPO Stations page (`/` when CPO role active) with 24 mock stations across 8 Indian cities, grid/list view, search, status filter (online/offline/maintenance), location filter, pagination (12/page), station card component with utilization bar, and CSV import modal with template download. Tenant switcher updated in sidebar footer. Role system extended to support `CPO` role. Mock data in `client/src/shared/mock-data-stations.ts`; station card in `client/src/components/cpo/StationCard.tsx`; page in `client/src/pages/cpo/CPOStations.tsx`.
- **Feb 2026**: Added **Fleet Logs** page (`/fleet/logs`) — AI recommendation outcome tracking with 53 mock entries across accepted/pending/declined statuses. Features search (vehicle, driver, station), status filter, date range filter, 4 summary stat cards (Total Energy, Active Vehicles, Avg Cost Savings, Grid Load Factor), paginated data table (20/page), decline reason tooltips, CSV/Excel export. Added to sidebar nav. Route registered before `/fleet/:vehicleId` to prevent routing conflicts. Mock data in `client/src/shared/mock-data-logs.ts`; export utilities in `client/src/utils/export.ts`.
- **Feb 2026**: UI polish on Vehicle Detail page — DetailsTab restructured as a 2-col outer grid (image | nested 2-col info cards). Current Assignment card icons removed; all fields now use consistent `Label → Value` InfoRow style. Edit buttons on both info cards use `Button ghost` with `bg-muted text-muted-foreground hover:text-foreground`, `rounded-lg`, opening blank Sheet drawers. Fleet Status metric card icons fully migrated from Lucide to Phosphor duotone (`WarningCircle`, `CheckCircle`, `Wrench`, `Pulse`). Row view vehicle thumbnail fixed to `w-16 h-10 rounded-sm` to match grid card proportions.
- **Feb 2026**: Backend — Added **Discom** (Distribution Company) API module: dashboard, power generation, consumption, revenue, demand forecast, load drill-down, and credits endpoints under `/api/v1/discom/*`. Added **B2C** (Business-to-Consumer) API module: user profile, family members, sustainability score, active session, energy credits (transfer/sell/earn), live rates, station rates/bookings, V2G sessions, and station ratings/issues under `/api/v1/b2c/*`. New models: `FamilyMember`, `StationRating`, `StationIssueReport`, `SustainabilityScore`. Extended existing `User`, `Booking`, `Session`, `EnergyCreditTransaction` models with B2C fields. Full Swagger documentation regenerated.
- **Feb 2026**: Added Vehicle Detail page (`/fleet/:vehicleId`) — breadcrumb + header with status badge, Actions dropdown, 4-tab layout (Details fully built; Maintenance/Logs/Documents "Coming Soon"). Details tab shows hero/info/assignment, current status (battery bar, last charged, next service), and monthly stats (4 stat cards). Vehicle cards in both Fleet and Fleet Status now navigate to this page on click. Added `.action-menu-item` and `.action-menu-item--danger` CSS utility classes.
- **Feb 2026**: Unified sidebar, topbar, and main content background colors for a seamless/cohesive look. Sidebar border is now invisible (matches background). Topbar glassmorphism restored using semi-transparent `--background` with backdrop-blur, removing the old hardcoded rgba values.
- **Feb 2026**: Fixed SVG fleet map marker glow bleed — replaced simple character-sum hash with FNV-1a hash for coordinate generation so all 24 vehicles have unique, spread-out Bangalore positions. Reduced critical marker glow radius to prevent visual overflow onto adjacent markers.
- **Feb 2026**: Added `Makefile` for streamlined project orchestration and `Air` support for Go backend hot-reloading.
- **Feb 2026**: Fully migrated all front-end mock data to a Go/PostgreSQL backend. Deleted `mock-data.ts` and replaced it with dynamic TanStack Query hooks. All screen data (Alerts, Analytics, Vehicles) now flows from the Go API service.
- **Feb 2026**: Restructured sidebar navigation: renamed Dashboard→Fleet Status, Fleet→Vehicle Management. Added new Drivers page with driver cards, search/filter, and mock data. Changed sidebar collapse from offcanvas (hides entirely) to icon mode (collapses to icon-only strip).
- **Feb 2026**: Built Fleet Status page as primary dashboard with 4 status cards (Critical/Online/Maintenance/Efficiency), SVG fleet map visualization with vehicle/station markers and filter controls, embedded analytics charts, searchable vehicle grid with grid/list view toggle and pagination. Expanded mock data to 24 vehicles with zones and varied statuses.
- **Feb 2026**: Initial MVP build with full design system, dashboard, fleet management, stations, charging sessions, analytics, alerts, and settings pages.

## Architecture

### Frontend (client/src/)
- **Framework**: React 18 + TypeScript + Vite
- **Routing**: wouter
- **Styling**: Tailwind CSS with custom design tokens, dual dark/light theme
- **Animations**: GSAP for entrance/metric animations
- **Charts**: Recharts (AreaChart, BarChart, PieChart)
- **Icons**: Phosphor Icons (duotone, 24px) as primary; Lucide React for legacy/utility icons
- **Components**: shadcn/ui base components
- **State**: React Context (theme), TanStack Query for server state management
- **Data Fetching**: All data is fetched from `/api/v1/*` endpoints via `client/src/hooks/useApi.ts`

### Backend (backend/)
- **Framework**: Go (Gin Gonic)
- **ORM**: GORM (PostgreSQL)
- **API**: RESTful endpoints at `/api/v1/*`
- **Seeding**: Native Go seeder in `backend/seed/seed.go`
- **Docs**: Swagger/OpenAPI auto-generated docs

### Proxy & Static Server (server/)
- **Framework**: Express.js
- **Purpose**: Serves the frontend build and proxies `/api/*` requests to the Go backend.

### Key Pages
- `/` - Fleet Status (status cards, SVG map, charts, vehicle grid with search/pagination)
- `/fleet` - Vehicle Management (vehicle list with grid/row toggle, search/filter)
- `/fleet/:vehicleId` - Vehicle Detail (4-tab: Details, Maintenance, Logs, Documents)
- `/drivers` - Drivers (driver cards with status, search/filter, assignments)
- `/stations` - Charging Stations (station list, grid window filtering)
- `/charging` - Active/Recent Charging Sessions
- `/analytics` - Analytics & Insights (cost analysis, usage patterns, fleet status)
- `/alerts` - Alert Management (filter, dismiss, mark read)
- `/settings` - App Settings (theme, notifications, fleet config)

### Design System
- **Primary**: EcoGreen (#04eaaa / eco-green-500)
- **Secondary**: EcoBlue (#10a6de / eco-blue-500)
- **Accent**: EcoTeal (#207071 / eco-teal-500)
- **Brand Gradient**: linear-gradient(-136.286deg, #04eaaa, #10a6de)
- **Warning**: #f97316 (volt-warning) / #ef4444 (destructive red)
- **Fonts**: Montserrat (headings/`font-heading` + body/`font-sans`), Address Sans Pro (numerics, overlines, captions/`font-display`, installed locally as OTF), Kode Mono (mono/`font-mono`)
- **Montserrat heading type scale** (Scale 1.309, Base 16): `text-heading-5xl` 80px/5rem, `text-heading-4xl` 61px/3.813rem, `text-heading-3xl` 47px/2.938rem, `text-heading-2xl` 36px/2.25rem (font-weight 700 baked in), `text-heading-xl` 27px/1.688rem, `text-heading-lg` 21px/1.313rem, `text-heading-base` 16px/1rem, `text-heading-sm` 12px/0.75rem, `text-heading-xs` 9px/0.563rem
- **Page heading pattern**: `text-heading-2xl font-heading` — bold weight (700) is automatic, no `font-bold` needed, no `tracking-tight`
- **Numeric display font**: Address Sans Pro (`font-display tabular-nums`) — used for all numeric values, IDs, overlines, and captions
- **Overline**: `.text-overline` CSS class — Address Sans Pro, 10px, medium (500), uppercase, `letter-spacing: 0.1em`, muted foreground
- **Caption**: `.text-caption` CSS class — Address Sans Pro, 10px, regular (400), `letter-spacing: 0.02em`, tabular nums, muted foreground
- **Montserrat type scale** (Scale 1.2, Base 16): `text-body-3xl` 48px/3rem, `text-body-2xl` 40px/2.5rem, `text-body-xl` 33px/2.063rem, `text-body-lg` 28px/1.75rem, `text-body-md` 23px/1.438rem, `text-body-base` 19px/1.188rem, `text-body-sm` 16px/1rem, `text-xs` 13px/0.813rem, `text-body-xs` 11px/0.688rem
- **Dark mode**: Default, with light mode toggle
- **Glass effects**: `.glass-panel` CSS class with backdrop-blur
- **Border radius tiers**: `1rem` containers, `var(--radius)` (0.75rem) buttons/inputs, `0.5rem` small details, pill = `9999px`
- **Vehicle thumbnails**: `w-16 h-10 rounded-sm` landscape rectangle — consistent across grid and row views
- **WCAG 2.2 AA**: Dark uses #04eaaa/#10a6de for text; Light uses #028c66/#0a6486 for accessible contrast

### API Endpoints

#### Core (B2B Fleet)
- `GET /api/v1/fleets/:id/vehicles` - Fleet vehicles
- `GET /api/v1/vehicles/extended` - All vehicles with extended driver/location data
- `GET /api/v1/vehicles/:id` - Single vehicle
- `GET /api/v1/vehicles/:id/recommendations` - Vehicle charging recommendations
- `GET /api/v1/charging-stations` - All stations
- `GET /api/v1/charging-stations/:id` - Single station
- `GET /api/v1/fleets/:id/analytics` - Fleet analytics
- `GET /api/v1/fleets/:id/sessions` - Charging sessions
- `GET /api/v1/analytics/costs` - Cost data points
- `GET /api/v1/analytics/usage` - Usage data points
- `GET /api/v1/alerts` - System alerts
- `GET /api/v1/drivers` - All drivers

#### Discom (Distribution Company)
- `GET /api/v1/discom/dashboard` - Discom overview dashboard
- `GET /api/v1/discom/power-generation` - Power generation data
- `GET /api/v1/discom/consumption` - Consumption data
- `GET /api/v1/discom/revenue` - Revenue data
- `GET /api/v1/discom/demand-forecast` - Demand forecasts
- `GET /api/v1/discom/load-drill-down` - Hourly load drill-down
- `GET /api/v1/discom/credits` - Energy credits

#### B2C (Business-to-Consumer)
- `GET /api/v1/b2c/users/:id/profile` - B2C user profile
- `GET/POST /api/v1/b2c/users/:id/family` - Family members
- `DELETE /api/v1/b2c/users/:id/family/:fid` - Remove family member
- `GET /api/v1/b2c/users/:id/sustainability` - Sustainability score
- `GET /api/v1/b2c/users/:id/active-session` - Active charging session
- `GET /api/v1/b2c/users/:id/credits` - User energy credits
- `POST /api/v1/b2c/credits/transfer|sell|earn` - Credit operations
- `GET /api/v1/b2c/live-rates` - Live charging rates
- `GET /api/v1/b2c/stations/:id/rates` - Station-specific rates
- `POST /api/v1/b2c/bookings/:id/cancel` - Cancel booking
- `POST /api/v1/b2c/v2g/sessions` - Create V2G session
- `GET/POST /api/v1/b2c/stations/:id/ratings` - Station ratings
- `GET/POST /api/v1/b2c/stations/:id/issues` - Station issue reports

## Development Workflow

### Adding a New Backend Model & API
1. **Define Model**: Add `models/filename.go`. Include JSON tags.
2. **Migrate**: Add to `AutoMigrate` list in `database/database.go`.
3. **Seed**: Add a seed function in `seed/seed.go` and call it in `Run`.
4. **Handler**: Create a handler in `handlers/` and use `database.DB` to fetch data.
5. **Route**: Add the endpoint to `routes/routes.go`.
6. **Swagger**: Update Swagger comments if you want the docs to sync.

### Integrating in Frontend
1. **Type**: Define the interface in `client/src/shared/types.ts`.
2. **Hook**: Add a `useYourFeature` hook in `client/src/hooks/useApi.ts`.
3. **Component**: Import and call the hook in your React component.

## User Preferences
- Dark mode as default theme
- Swedish minimalism design approach
- WCAG 2.2 AA accessibility compliance
- Keyboard navigation support
- Phosphor icons (duotone weight) as the standard icon library
- Button interaction style: `bg-muted text-muted-foreground hover:text-foreground` for subtle icon buttons
