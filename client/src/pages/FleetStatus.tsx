import { useEffect, useRef, useState, useMemo, useCallback } from "react";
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
  ArrowRight,
} from "lucide-react";
import gsap from "gsap";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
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
  return "#04eaaa";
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
  charging: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20",
  good: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20",
  idle: "bg-muted text-muted-foreground border-border",
};

function FleetMapSection() {
  const { actualTheme } = useTheme();
  const isDark = actualTheme === "dark";
  const [mapFilter, setMapFilter] = useState<"all" | "evs" | "stations">("all");
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      zoomControl: true,
      attributionControl: false,
    });

    tileLayerRef.current = L.tileLayer(
      isDark
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19 }
    ).addTo(map.current);

    return () => {
      clearMarkers();
      map.current?.remove();
      map.current = null;
    };
  }, []);

  useEffect(() => {
    if (!map.current || !tileLayerRef.current) return;
    tileLayerRef.current.remove();
    tileLayerRef.current = L.tileLayer(
      isDark
        ? "https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19 }
    ).addTo(map.current);
  }, [isDark]);

  useEffect(() => {
    if (!map.current) return;
    clearMarkers();

    if (mapFilter === "all" || mapFilter === "evs") {
      mockVehicles.forEach((vehicle) => {
        if (!vehicle.latitude || !vehicle.longitude) return;

        let markerClass = "marker-active";
        if (vehicle.currentSoc <= 20) markerClass = "marker-critical";
        else if (vehicle.status === "charging") markerClass = "marker-charging";
        else if (vehicle.currentSoc <= 50) markerClass = "marker-warning";

        const icon = L.divIcon({
          html: `<div class="fleet-vehicle-icon ${markerClass}" data-testid="marker-vehicle-${vehicle.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M18.92 6.01C18.72 5.42 18.16 5 17.5 5h-11c-.66 0-1.21.42-1.42 1.01L3 12v8c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-1h12v1c0 .55.45 1 1 1h1c.55 0 1-.45 1-1v-8l-2.08-5.99zM6.5 16c-.83 0-1.5-.67-1.5-1.5S5.67 13 6.5 13s1.5.67 1.5 1.5S7.33 16 6.5 16zm11 0c-.83 0-1.5-.67-1.5-1.5s.67-1.5 1.5-1.5 1.5.67 1.5 1.5-.67 1.5-1.5 1.5zM5 11l1.5-4.5h11L19 11H5z"/></svg></div>`,
          className: "fleet-marker-container",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const socClass = vehicle.currentSoc <= 20 ? "critical" : vehicle.currentSoc <= 50 ? "warning" : "good";
        const popupContent = `
          <div class="fleet-popup-content">
            <div class="fleet-popup-header">
              <strong>${vehicle.vehicleIdentifier}</strong>
              <span class="fleet-popup-badge ${socClass}">${vehicle.currentSoc}%</span>
            </div>
            <div class="fleet-popup-details">
              <div class="fleet-popup-row"><span>Status</span><span>${vehicle.status}</span></div>
              <div class="fleet-popup-row"><span>Zone</span><span>${vehicle.zone || "Unknown"}</span></div>
            </div>
          </div>
        `;

        const marker = L.marker([vehicle.latitude, vehicle.longitude], { icon })
          .bindPopup(popupContent, { className: "fleet-popup", closeButton: false, offset: [0, -8] })
          .addTo(map.current!);
        markersRef.current.push(marker);
      });
    }

    if (mapFilter === "all" || mapFilter === "stations") {
      mockStations.forEach((station) => {
        const icon = L.divIcon({
          html: `<div class="fleet-station-icon" data-testid="marker-station-${station.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2 3 14h9l-1 8 10-12h-9l1-8z"/></svg></div>`,
          className: "fleet-marker-container",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const popupContent = `
          <div class="fleet-popup-content">
            <div class="fleet-popup-header">
              <strong>${station.name}</strong>
            </div>
            <div class="fleet-popup-details">
              <div class="fleet-popup-row"><span>Available</span><span>${station.availableChargers}/${station.totalChargers}</span></div>
              <div class="fleet-popup-row"><span>Price</span><span>${station.pricePerKwh}/kWh</span></div>
            </div>
          </div>
        `;

        const marker = L.marker([station.latitude, station.longitude], { icon })
          .bindPopup(popupContent, { className: "fleet-popup", closeButton: false, offset: [0, -12] })
          .addTo(map.current!);
        markersRef.current.push(marker);
      });
    }
  }, [mapFilter, clearMarkers]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold" data-testid="text-map-title">Live Map</h2>
          <div className="flex items-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-eco-green-500 inline-block" /> Charging
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-eco-blue-500 inline-block" /> Active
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

      <Card className="fleet-map-wrapper rounded-xl border overflow-hidden relative" data-testid="section-fleet-map">
        <div ref={mapContainer} className="w-full h-full" />
        <div className="absolute bottom-4 right-4 z-[1000]">
          <div className={cn(
            "flex items-center gap-2 px-3 py-1.5 rounded-lg text-[10px] font-mono font-semibold",
            isDark ? "bg-[#1a1a1a]/90 text-white/70 shadow-lg" : "bg-white/95 text-black/50 shadow-md"
          )}>
            <Car className="w-3 h-3" />
            <span data-testid="text-map-summary">{mockVehicles.length} vehicles</span>
            <span className="opacity-30">·</span>
            <MapPin className="w-3 h-3" />
            <span data-testid="text-station-count">{mockStations.length} stations</span>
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
          <Card className="p-6 rounded-xl flex flex-col min-h-[160px] gradient-border-card" data-testid="card-status-critical">
            <div className="card-icon-box card-icon-critical mb-4">
              <AlertCircle className="w-5 h-5" />
            </div>
            <span className="text-[2.5rem] font-black leading-none mb-2" data-testid="text-critical-count">{lowBatteryCount}</span>
            <span className="text-sm font-medium text-muted-foreground mb-1">Vehicles need charging</span>
            <a href="#vehicles" className="flex items-center gap-1.5 text-sm font-semibold text-eco-green-700 dark:text-eco-green-500 mt-auto pt-3" data-testid="link-view-recommendations">
              View Recommendations
              <ArrowRight className="w-4 h-4" />
            </a>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[160px] gradient-border-card" data-testid="card-status-online">
            <div className="card-icon-box card-icon-success mb-4">
              <CheckCircle className="w-5 h-5" />
            </div>
            <span className="text-[2.5rem] font-black leading-none mb-2" data-testid="text-online-count">{activeVehicles}/{mockVehicles.length}</span>
            <span className="text-sm font-medium text-muted-foreground mb-1">Online Vehicles</span>
            <span className="text-xs text-muted-foreground/70" data-testid="text-availability">{availabilityPercent}% availability</span>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[160px] gradient-border-card" data-testid="card-status-maintenance">
            <div className="card-icon-box card-icon-warning mb-4">
              <Wrench className="w-5 h-5" />
            </div>
            <span className="text-[2.5rem] font-black leading-none mb-2" data-testid="text-maintenance-count">{maintenanceCount}</span>
            <span className="text-sm font-medium text-muted-foreground mb-1">Maintenance Due</span>
            <span className="text-xs text-muted-foreground/70">Next 7 days</span>
          </Card>

          <Card className="p-6 rounded-xl flex flex-col min-h-[160px] gradient-border-card" data-testid="card-status-efficiency">
            <div className="card-icon-box card-icon-neutral mb-4">
              <Activity className="w-5 h-5" />
            </div>
            <span className="text-[2.5rem] font-black leading-none mb-2" data-testid="text-efficiency-value">{avgEfficiency}</span>
            <span className="text-sm font-medium text-muted-foreground mb-1">Avg. Fuel Efficiency</span>
            <span className="text-xs text-muted-foreground/70">kWh per 100km</span>
          </Card>
        </div>

        <FleetMapSection />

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
                    className="p-5 rounded-xl cursor-pointer"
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
                          style={{ backgroundColor: vehicle.status === "maintenance" ? "#f97316" : "#04eaaa" }}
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
                    "rounded-xl w-9 p-0",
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
