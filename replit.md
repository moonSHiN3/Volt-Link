# VoltLink - Grid-Aware EV Charging Intelligence Platform

## Overview
VoltLink is a B2B grid-aware EV charging decision intelligence platform designed for an investor demo. It features a dark-only UI with Swedish minimalism design, glassmorphism effects, GSAP animations, and comprehensive fleet management dashboards. Light mode has been removed; the map uses a light tile theme by default for contrast. The platform's core purpose is to optimize EV charging decisions by integrating grid awareness and providing intelligence to Charge Point Operators (CPO), Fleet Managers, and Distribution Companies (DISCOM).

Key capabilities include:
- **CPO Station Performance**: Operational performance — utilization trends, energy dispensed, sessions, green credits, utilization by station, and historical trends.
- **CPO Revenue & Cost**: Financial analytics — total revenue, revenue per session, energy sold, avg rate, revenue trend, top stations by revenue, peak vs off-peak, grid pricing intelligence, and AI pricing recommendations.
- **CPO Bookings**: Booking volume, distribution (Fleet vs Consumer), conversion rate, cancellations, demand forecasts.
- **CPO Station Management**: Overview and detailed views of charging stations, including status, charging points, and amenities.
- **CPO Pricing Management**: Bulk and per-station pricing configuration with DISCOM rate integration, guardrails, real-time preview, and CSV upload.
- **Fleet Management**: Tracking and managing vehicle fleets, including detailed vehicle information, logs, and charging recommendations.
- **DISCOM Management**: Dashboards for power generation, consumption, revenue, demand forecasting, load drill-down, and DER asset control.
- **B2C Features**: User profiles, sustainability scores, active sessions, energy credit management, and station ratings/issues.

The project aims to demonstrate advanced decision intelligence for EV charging infrastructure, catering to various stakeholders in the EV ecosystem.

## User Preferences
- Dark-only theme (no light mode)
- Swedish minimalism design approach
- WCAG 2.1 AA accessibility compliance (enforced across all components)
- Keyboard navigation support
- Phosphor icons (duotone weight) as the standard icon library
- Button interaction style: `bg-muted text-muted-foreground hover:text-foreground` for subtle icon buttons

## Locked Layout & Style Rules (DO NOT CHANGE)
- **Fleet Status metric cards**: 4-column grid via `.status-cards-grid` using `repeat(4, 1fr)` with `gap: 1.5rem`
- **Fleet Status map**: Full-width Leaflet map with city cards overlaid inside the map container (absolute top-left, glassmorphism panel, `backdrop-blur-[20px]`). City cards show vehicle counts per city with active/charging/critical breakdown in rounded icon containers. Clicking a city card zooms the map to that city's vehicles. "All Cities" option shows all vehicles across cities. Map auto-fits bounds to rendered markers (respecting both city and SOC filter). City panel is accessible in fullscreen mode.
- **ActiveChargingSessions row layout**: Row 1 = VehicleID (left) | Battery% (right). Row 2 = progress bar with GSAP shimmer/glow. Row 3 = Station name (left) | Time to complete (right). No duplicate rows.
- **ActiveChargingSessions Row 3 text**: `text-sm` (14px) `text-neutral-teal-300` — never `text-xs`.
- **Max font weight**: `font-bold` (700). Never use `font-black` or `font-extrabold`.
- **`text-3xl`**: 40px (2.5rem). `.status-value`: `font-size: 2.5rem; font-weight: 700; line-height: 1.2; font-family: Address Sans Pro`.
- **Modal chart axis styles (LOCKED)**: Global Tremor/Recharts dark mode overrides — axis tick text: `fill: #A8B8C2`, `font-family: Montserrat`, `font-size: 0.875rem`. Grid lines: `stroke: #A8B8C2`. These must NOT change. Analytics page charts use the SAME global axis styles as modal charts.
- **Analytics page charts**: All chart cards use `card-with-corners` container (not `gradient-border-card`).
- **Chart/Graph color palette (LOCKED)**: Tailwind's `emerald`, `cyan`, `teal`, `amber`, `slate` palettes are overridden in `tailwind.config.ts` to use our brand colors. Tremor chart `colors` prop must ONLY use these names. The mapping is:
  - `emerald` → EcoGreen (`#04eaaa` at 500)
  - `cyan` → EcoBlue (`#10a6de` at 500)
  - `teal` → EcoTeal (`#207071` at 500)
  - `amber` → Warning amber (`#f59e0b` at 500) — for status/warning series
  - `slate` → Neutral-Teal scale (`#5A6D7A` at 500) — for secondary/muted series
  - Any new chart series must use colors from this palette. Do NOT use Tailwind defaults or arbitrary hex values in chart `colors` props.
- **Chart card header style (LOCKED)**: All chart/graph card titles must use `text-lg font-semibold leading-none tracking-tight font-heading` (matching modal `DialogTitle`). Subtitles use `text-sm text-muted-foreground mt-2`.

## System Architecture

### Frontend (frontend/client/src/)
- **Framework**: React 18 + TypeScript + Vite
- **Routing**: wouter
- **Styling**: Tailwind CSS with custom design tokens, dual dark/light theme
- **Animations**: GSAP for entrance/metric animations
- **Charts**: Tremor (@tremor/react) — AreaChart, BarChart, LineChart, DonutChart with 'emerald' brand color
- **Icons**: Phosphor Icons (duotone, 24px) as primary; Lucide React for legacy/utility icons
- **Components**: shadcn/ui base components
- **State**: React Context (theme), TanStack Query for server state management
- **Data Fetching**: All data is fetched from `/api/v1/*` endpoints via `frontend/client/src/hooks/useApi.ts`

### Backend (backend/)
- **Framework**: Go (Gin Gonic)
- **ORM**: GORM (PostgreSQL)
- **API**: RESTful endpoints at `/api/v1/*`
- **Seeding**: Native Go seeder in `backend/seed/seed.go`
- **Docs**: Swagger/OpenAPI auto-generated documentation

### Proxy & Static Server (frontend/server/)
- **Framework**: Express.js
- **Purpose**: Serves the frontend build and proxies `/api/*` requests to the Go backend.

### Core Features and Pages
- **Fleet Status (`/`)**: Command center dashboard with status cards, full-width Leaflet live map, Active Charging Sessions, and vehicle grid. No analytics charts on this page.
- **Vehicle Management (`/fleet`)**: List and management of vehicles with search, unified filter modal (Battery Status, Manufacturer, Model, Battery Level range), dismissible filter pills, and column sorting in list view.
- **Vehicle Detail (`/fleet/:vehicleId`)**: Detailed view of a single vehicle, including status, assignments, and statistics.
- **Drivers (`/drivers`)**: Management of drivers with cards, search, filter, and assignments.
- **Charging Stations (`/stations`)**: List and management of charging stations.
- **Active/Recent Charging Sessions (`/charging`)**: Overview of charging activities.
- **Analytics & Insights (`/analytics`)**: Cost analysis, usage patterns, and fleet performance insights.
- **Alert Management (`/alerts`)**: System alerts with filtering and status management.
- **App Settings (`/settings`)**: Configuration options for the application.
- **CPO Tenant**: Dedicated pages for CPO operations — Station Status dashboard, Station Management, three Insights pages (Performance, Revenue & Cost, Bookings), and Pricing Management.
- **DISCOM Asset Control (`/discom/assets`)**: DER asset management with Solar, Battery, Fleet Hub, and Wind cards; output setpoint sliders, toggle switches, SoC bars, AI optimization banner, and simulation context.
- **CPO Pricing Management (`/pricing`)**: Single-page inline editor (no wizard/stepper). Sections: Region & DISCOM (with inline 7-day demand forecast bar chart), Margins & Multipliers (with inline resulting rates preview), Customer Discounts (with inline discount impact cards), Bulk Update (CSV), and Summary (final pricing + Save Draft / Apply Pricing buttons). All pricing config is local (CITY_DISCOMS map, no backend API). Max width `max-w-4xl`.
- **Fleet Logs (`/fleet/logs`)**: Tracking AI recommendation outcomes with detailed logs, filters, and export options.

### Design System
- **Color Palette**: EcoGreen (#04eaaa), EcoBlue (#10a6de), EcoTeal (#207071).
- **Brand Gradient**: `linear-gradient(-136.286deg, #04eaaa, #10a6de)`.
- **Neutral-Teal Scale** (dark mode grays): Manual desaturated scale from #040C10 (950) to #F2F5F7 (50), hue locked at 200° with progressive desaturation (60%→6%). Key stops: 950=#040C10 (bg), 900=#152128 (subtle border), 800=#243038 (border), 700=#344149 (hover), 400=#7A8D9A (muted-fg), 50=#F2F5F7 (fg). Surface intermediates: card=#0A1419, popover=#0F1C23, accent=#243038.
- **Fonts**: Montserrat (headings, body), Address Sans Pro (numerics, overlines, captions), Kode Mono (monospace).
- **Typography**: Defined type scales for headings and body text, with specific usage for numeric and informational elements.
- **Theming**: Dark-only mode. No light mode toggle.
- **Visual Effects**: Glassmorphism with `backdrop-blur`, consistent border radius tiers.
- **Accessibility**: WCAG 2.2 AA compliance for dark mode color contrast.

## External Dependencies
- **PostgreSQL**: Database for persistent storage, managed via GORM.
- **Swagger/OpenAPI**: For auto-generated API documentation.
