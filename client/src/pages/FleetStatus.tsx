import { useEffect, useRef, useState, useMemo } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  AlertCircle,
  CheckCircle,
  Wrench,
  Activity,
  Upload,
  Plus,
  Search,
  LayoutGrid,
  List,
  Car,
  MapPin,
  Clock,
  ChevronLeft,
  ChevronRight,
  Zap,
  Navigation,
} from "lucide-react";
import gsap from "gsap";
import {
  mockVehicles,
  mockStations,
  mockCostData,
  mockUsageData,
} from "@/shared/mock-data";
import { useTheme } from "@/providers/ThemeProvider";
import type { Vehicle } from "@/shared/types";

const ITEMS_PER_PAGE = 8;

function getRelativeTime(dateStr?: string): string {
  if (!dateStr) return "Unknown";
  const diff = Date.now() - new Date(dateStr).getTime();
  const mins = Math.floor(diff / 60000);
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  return `${days}d ago`;
}

function getBatteryColor(soc: number): string {
  if (soc <= 20) return "#ff4444";
  if (soc <= 40) return "#f97316";
  if (soc <= 60) return "#eab308";
  return "#00ff88";
}

function getStatusBadge(vehicle: Vehicle) {
  if (vehicle.currentSoc <= 20) return { label: "Critical", variant: "critical" as const };
  if (vehicle.status === "charging") return { label: "Charging", variant: "charging" as const };
  if (vehicle.status === "maintenance") return { label: "Maintenance", variant: "warning" as const };
  if (vehicle.status === "idle") return { label: "Idle", variant: "idle" as const };
  return { label: "Active", variant: "good" as const };
}

const badgeStyles = {
  critical: "bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/20",
  warning: "bg-volt-warning/15 text-volt-warning border-volt-warning/20",
  charging: "bg-volt-cyan-500/15 text-volt-cyan-500 border-volt-cyan-500/20",
  good: "bg-volt-success/15 text-volt-success border-volt-success/20",
  idle: "bg-muted text-muted-foreground border-border",
};

function FleetMapVisualization() {
  const { actualTheme } = useTheme();
  const isDark = actualTheme === "dark";
  const [mapFilter, setMapFilter] = useState<"all" | "evs" | "stations">("all");

  const minLat = 12.910;
  const maxLat = 12.990;
  const minLng = 77.570;
  const maxLng = 77.660;

  const toX = (lng: number) => ((lng - minLng) / (maxLng - minLng)) * 100;
  const toY = (lat: number) => (1 - (lat - minLat) / (maxLat - minLat)) * 100;

  const filteredVehicles = mapFilter === "stations" ? [] : mockVehicles;
  const filteredStations = mapFilter === "evs" ? [] : mockStations;

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold" data-testid="text-map-title">Live Map</h2>
          <div className="flex items-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-volt-success inline-block" /> Charging
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-volt-cyan-500 inline-block" /> Active
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-volt-warning-red inline-block" /> Critical
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-muted-foreground/40 inline-block" /> Idle
            </span>
          </div>
        </div>
        <div className="flex items-center gap-1 p-1 rounded-xl bg-muted/50 border border-border/50">
          {(["all", "evs", "stations"] as const).map((f) => (
            <Button
              key={f}
              variant={mapFilter === f ? "default" : "ghost"}
              size="sm"
              className={cn(
                "rounded-lg text-xs",
                mapFilter === f && "bg-primary text-primary-foreground"
              )}
              onClick={() => setMapFilter(f)}
              data-testid={`button-map-filter-${f}`}
            >
              {f === "all" ? "All" : f === "evs" ? "EVs" : "Stations"}
            </Button>
          ))}
        </div>
      </div>

      <Card className="fleet-map-container rounded-xl border overflow-hidden" data-testid="section-fleet-map">
        <svg
          viewBox="0 0 100 100"
          className="w-full h-full"
          preserveAspectRatio="xMidYMid slice"
        >
          <defs>
            <radialGradient id="mapGlow" cx="50%" cy="50%" r="50%">
              <stop offset="0%" stopColor={isDark ? "rgba(0,212,255,0.06)" : "rgba(0,212,255,0.04)"} />
              <stop offset="100%" stopColor="transparent" />
            </radialGradient>
          </defs>

          <rect width="100" height="100" fill="url(#mapGlow)" />

          {[20, 40, 60, 80].map((pos) => (
            <g key={pos}>
              <line x1={pos} y1="0" x2={pos} y2="100" stroke={isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} strokeWidth="0.2" />
              <line x1="0" y1={pos} x2="100" y2={pos} stroke={isDark ? "rgba(255,255,255,0.04)" : "rgba(0,0,0,0.04)"} strokeWidth="0.2" />
            </g>
          ))}

          {[15, 35, 55, 75].map((pos) => (
            <g key={`diag-${pos}`}>
              <line x1={pos} y1="0" x2={pos + 30} y2="100" stroke={isDark ? "rgba(255,255,255,0.02)" : "rgba(0,0,0,0.02)"} strokeWidth="0.15" />
            </g>
          ))}

          <text x="5" y="8" fill={isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.12)"} fontSize="2.5" fontFamily="Inter, sans-serif" fontWeight="600">
            BANGALORE
          </text>
          <text x="5" y="12" fill={isDark ? "rgba(255,255,255,0.08)" : "rgba(0,0,0,0.06)"} fontSize="1.8" fontFamily="Inter, sans-serif">
            12.97°N 77.59°E
          </text>

          {filteredStations.map((station) => {
            const x = toX(station.longitude);
            const y = toY(station.latitude);
            if (x < 0 || x > 100 || y < 0 || y > 100) return null;
            return (
              <g key={station.id}>
                <rect
                  x={x - 1.5}
                  y={y - 1.5}
                  width="3"
                  height="3"
                  rx="0.5"
                  fill="#00d4ff"
                  opacity="0.8"
                  stroke={isDark ? "#1a1a1a" : "#ffffff"}
                  strokeWidth="0.4"
                />
                <text
                  x={x}
                  y={y + 4}
                  textAnchor="middle"
                  fill={isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)"}
                  fontSize="1.5"
                  fontFamily="Inter, sans-serif"
                >
                  {station.name.split(" ").slice(-1)[0]}
                </text>
              </g>
            );
          })}

          {filteredVehicles.map((vehicle) => {
            if (!vehicle.latitude || !vehicle.longitude) return null;
            const x = toX(vehicle.longitude);
            const y = toY(vehicle.latitude);
            if (x < 0 || x > 100 || y < 0 || y > 100) return null;
            const isCritical = vehicle.currentSoc <= 20;
            const isCharging = vehicle.status === "charging";
            const isIdle = vehicle.status === "idle" || vehicle.status === "maintenance";
            const color = isCritical ? "#ff4444" : isCharging ? "#00ff88" : isIdle ? "#666666" : "#00d4ff";
            return (
              <g key={vehicle.id}>
                {isCritical && (
                  <circle cx={x} cy={y} r="2.5" fill={color} opacity="0.15">
                    <animate attributeName="r" values="2.5;4;2.5" dur="2s" repeatCount="indefinite" />
                    <animate attributeName="opacity" values="0.15;0;0.15" dur="2s" repeatCount="indefinite" />
                  </circle>
                )}
                <circle
                  cx={x}
                  cy={y}
                  r="1.2"
                  fill={color}
                  stroke={isDark ? "#1a1a1a" : "#ffffff"}
                  strokeWidth="0.4"
                />
              </g>
            );
          })}
        </svg>

        <div className="absolute bottom-4 right-4 flex flex-col gap-1.5">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-mono",
            isDark ? "bg-black/50 text-white/60" : "bg-white/80 text-black/50"
          )}>
            <Navigation className="w-3 h-3" />
            <span data-testid="text-map-summary">{mockVehicles.length} vehicles · {mockStations.length} stations</span>
          </div>
        </div>
      </Card>
    </div>
  );
}

export default function FleetStatus() {
  useDocumentTitle("Fleet Status");
  const headerRef = useRef<HTMLDivElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");

  useEffect(() => {
    if (!headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
    );
  }, []);

  const lowBatteryCount = mockVehicles.filter((v) => v.currentSoc <= 20).length;
  const activeVehicles = mockVehicles.filter((v) => v.status === "active" || v.status === "charging").length;
  const maintenanceCount = mockVehicles.filter((v) => v.status === "maintenance").length;
  const avgEfficiency = (
    mockVehicles.reduce((acc, v) => acc + v.efficiencyKmPerKwh, 0) / mockVehicles.length
  ).toFixed(1);
  const availabilityPercent = Math.round((activeVehicles / mockVehicles.length) * 100);

  const filteredVehicles = useMemo(() => {
    if (!searchQuery.trim()) return mockVehicles;
    const q = searchQuery.toLowerCase();
    return mockVehicles.filter(
      (v) =>
        v.vehicleIdentifier.toLowerCase().includes(q) ||
        v.zone?.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q)
    );
  }, [searchQuery]);

  const totalPages = Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE);
  const paginatedVehicles = filteredVehicles.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  return (
    <ScrollArea className="h-full">
      <div className="p-8 max-w-[1600px] mx-auto space-y-8">
        <div ref={headerRef} className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-3xl font-extrabold tracking-tight" data-testid="text-dashboard-title">
              Fleet Status
            </h1>
            <p className="text-sm text-muted-foreground mt-2">
              Manage vehicles and charging schedules
            </p>
          </div>
          <div className="flex items-center gap-3">
            <Button variant="outline" className="rounded-xl gap-2" data-testid="button-import-data">
              <Upload className="w-4 h-4" />
              Import Data
            </Button>
            <Button className="rounded-xl gap-2 bg-volt-warning-red text-white" data-testid="button-add-vehicle">
              <Plus className="w-4 h-4" />
              Add Vehicle
            </Button>
          </div>
        </div>

        <div className="status-cards-grid" data-testid="section-status-cards">
          <Card className="p-6 rounded-xl flex flex-col min-h-[180px] hover-elevate transition-all duration-300 relative overflow-hidden" data-testid="card-status-critical">
            <div className="absolute left-0 top-3 bottom-3 w-1 rounded-full bg-volt-warning-red" />
            <div className="flex items-center justify-between mb-4">
              <AlertCircle className="w-6 h-6 text-volt-warning-red" />
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-volt-warning-red/15 text-volt-warning-red">
                Critical
              </span>
            </div>
            <span className="text-4xl font-black leading-none mb-2" data-testid="text-critical-count">{lowBatteryCount}</span>
            <span className="text-sm font-semibold mb-1">Vehicles need charging</span>
            <a href="#vehicles" className="text-sm font-semibold text-volt-cyan-500 mt-auto hover:text-volt-cyan-400 transition-colors" data-testid="link-view-recommendations">
              View Recommendations →
            </a>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[180px] hover-elevate transition-all duration-300 relative overflow-hidden" data-testid="card-status-online">
            <div className="absolute left-0 top-3 bottom-3 w-1 rounded-full bg-volt-success" />
            <div className="flex items-center justify-between mb-4">
              <CheckCircle className="w-6 h-6 text-volt-success" />
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-volt-success/15 text-volt-success">
                Online
              </span>
            </div>
            <span className="text-4xl font-black leading-none mb-2" data-testid="text-online-count">{activeVehicles}/{mockVehicles.length}</span>
            <span className="text-sm font-semibold mb-1">Online Vehicles</span>
            <span className="text-xs text-muted-foreground" data-testid="text-availability">{availabilityPercent}% availability</span>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[180px] hover-elevate transition-all duration-300 relative overflow-hidden" data-testid="card-status-maintenance">
            <div className="absolute left-0 top-3 bottom-3 w-1 rounded-full bg-volt-warning" />
            <div className="flex items-center justify-between mb-4">
              <Wrench className="w-6 h-6 text-volt-warning" />
              <span className="px-3 py-1 rounded-full text-[11px] font-semibold uppercase tracking-wider bg-volt-warning/15 text-volt-warning">
                Warning
              </span>
            </div>
            <span className="text-4xl font-black leading-none mb-2" data-testid="text-maintenance-count">{maintenanceCount}</span>
            <span className="text-sm font-semibold mb-1">Maintenance Due</span>
            <span className="text-xs text-muted-foreground">Next 7 days</span>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[180px] hover-elevate transition-all duration-300" data-testid="card-status-efficiency">
            <div className="flex items-center justify-between mb-4">
              <Activity className="w-6 h-6 text-muted-foreground" />
            </div>
            <span className="text-4xl font-black leading-none mb-2" data-testid="text-efficiency-value">{avgEfficiency}</span>
            <span className="text-sm font-semibold mb-1">Avg. Fuel Efficiency</span>
            <span className="text-xs text-muted-foreground">kWh per 100km</span>
          </Card>
        </div>

        <FleetMapVisualization />

        <div className="dashboard-grid">
          <div className="card-span-8">
            <CostChart data={mockCostData} />
          </div>
          <div className="card-span-4">
            <UsageChart data={mockUsageData} />
          </div>
        </div>

        <div id="vehicles" className="space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-lg font-semibold" data-testid="text-vehicles-title">
              Vehicles
              <span className="text-sm text-muted-foreground font-mono ml-2">
                ({filteredVehicles.length})
              </span>
            </h2>
            <div className="flex items-center gap-3">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  type="search"
                  placeholder="Search vehicles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="pl-9 w-[220px] rounded-xl h-9 text-sm"
                  data-testid="input-search-vehicles"
                />
              </div>
              <div className="flex items-center gap-0.5 p-0.5 rounded-lg bg-muted/50 border border-border/50">
                <Button
                  variant={viewMode === "grid" ? "default" : "ghost"}
                  size="icon"
                  className="rounded-md"
                  onClick={() => setViewMode("grid")}
                  data-testid="button-view-grid"
                >
                  <LayoutGrid className="w-4 h-4" />
                </Button>
                <Button
                  variant={viewMode === "list" ? "default" : "ghost"}
                  size="icon"
                  className="rounded-md"
                  onClick={() => setViewMode("list")}
                  data-testid="button-view-list"
                >
                  <List className="w-4 h-4" />
                </Button>
              </div>
            </div>
          </div>

          {viewMode === "grid" ? (
            <div className="vehicles-grid">
              {paginatedVehicles.map((vehicle) => {
                const badge = getStatusBadge(vehicle);
                return (
                  <Card
                    key={vehicle.id}
                    className="p-5 rounded-xl cursor-pointer transition-all duration-300 hover-elevate"
                    data-testid={`card-vehicle-${vehicle.id}`}
                  >
                    <div className="flex items-center justify-between mb-4">
                      <div className="flex items-center gap-2 font-semibold text-sm">
                        <Car className="w-4 h-4 text-muted-foreground" />
                        {vehicle.vehicleIdentifier}
                      </div>
                      <span className={cn(
                        "px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
                        badgeStyles[badge.variant]
                      )}>
                        {badge.label}
                      </span>
                    </div>

                    <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-border/50">
                      <span className="text-xs text-muted-foreground">Battery</span>
                      <span
                        className="text-2xl font-black"
                        style={{ color: getBatteryColor(vehicle.currentSoc) }}
                      >
                        {vehicle.currentSoc}%
                      </span>
                    </div>

                    <div className="space-y-2">
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <MapPin className="w-3 h-3" />
                        <span>{vehicle.zone || "Unknown"}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <Clock className="w-3 h-3" />
                        <span>Last update: {getRelativeTime(vehicle.lastLocationUpdate)}</span>
                      </div>
                      <div className="flex items-center gap-2 text-xs text-muted-foreground">
                        <span
                          className="w-1.5 h-1.5 rounded-full"
                          style={{ backgroundColor: vehicle.status === "maintenance" ? "#f97316" : "#00ff88" }}
                        />
                        <span>
                          {vehicle.status === "maintenance" ? "In Maintenance" : "In Service"}
                        </span>
                      </div>
                    </div>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="rounded-xl overflow-hidden">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vehicle</th>
                      <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                      <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Battery</th>
                      <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Zone</th>
                      <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Update</th>
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedVehicles.map((vehicle) => {
                      const badge = getStatusBadge(vehicle);
                      return (
                        <tr
                          key={vehicle.id}
                          className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
                          data-testid={`row-vehicle-${vehicle.id}`}
                        >
                          <td className="p-4 font-semibold font-mono text-sm">
                            <div className="flex items-center gap-2">
                              <Car className="w-4 h-4 text-muted-foreground" />
                              {vehicle.vehicleIdentifier}
                            </div>
                          </td>
                          <td className="p-4">
                            <span className={cn(
                              "px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
                              badgeStyles[badge.variant]
                            )}>
                              {badge.label}
                            </span>
                          </td>
                          <td className="p-4">
                            <span className="font-bold" style={{ color: getBatteryColor(vehicle.currentSoc) }}>
                              {vehicle.currentSoc}%
                            </span>
                          </td>
                          <td className="p-4 text-muted-foreground text-xs">{vehicle.zone || "—"}</td>
                          <td className="p-4 text-muted-foreground text-xs font-mono">{getRelativeTime(vehicle.lastLocationUpdate)}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {totalPages > 1 && (
            <div className="flex items-center justify-center gap-2 pt-4" data-testid="section-pagination">
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1"
                disabled={currentPage === 1}
                onClick={() => setCurrentPage((p) => p - 1)}
                data-testid="button-page-prev"
              >
                <ChevronLeft className="w-4 h-4" />
                Previous
              </Button>
              {Array.from({ length: totalPages }, (_, i) => (
                <Button
                  key={i + 1}
                  variant={currentPage === i + 1 ? "default" : "outline"}
                  size="sm"
                  className={cn(
                    "rounded-xl w-9 h-9 p-0",
                    currentPage === i + 1 && "bg-primary text-primary-foreground"
                  )}
                  onClick={() => setCurrentPage(i + 1)}
                  data-testid={`button-page-${i + 1}`}
                >
                  {i + 1}
                </Button>
              ))}
              <Button
                variant="outline"
                size="sm"
                className="rounded-xl gap-1"
                disabled={currentPage === totalPages}
                onClick={() => setCurrentPage((p) => p + 1)}
                data-testid="button-page-next"
              >
                Next
                <ChevronRight className="w-4 h-4" />
              </Button>
            </div>
          )}
        </div>
      </div>
    </ScrollArea>
  );
}
