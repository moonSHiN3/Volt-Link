import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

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
  MapPin,
  ChevronLeft,
  ChevronRight,
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  Car as PhCar,
  MapTrifold,
  Lightning,
} from "@phosphor-icons/react";
import gsap from "gsap";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useVehicles, useChargingStations } from "@/hooks/useApi";
import { useTheme } from "@/providers/ThemeProvider";
import type { Vehicle } from "@/shared/types";
import { useCosts, useUsage } from "@/hooks/useApi";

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
  return "#04eaaa";
}

function getStatusBadge(vehicle: Vehicle) {
  if (vehicle.currentSoc <= 20) return { label: "Critical", variant: "critical" as const };
  if (vehicle.currentSoc <= 40) return { label: "Low", variant: "low" as const };
  return { label: "Healthy", variant: "healthy" as const };
}

const badgeStyles = {
  critical: "bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/20",
  low: "bg-volt-warning/15 text-volt-warning border-volt-warning/20",
  healthy: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20",
};

function FleetMapSection({ vehicles, stations }: { vehicles: Vehicle[]; stations: any[] }) {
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
      vehicles.forEach((vehicle) => {
        if (!vehicle.latitude || !vehicle.longitude) return;

        let markerClass = "marker-healthy";
        let borderStyle = "border:2px solid rgba(4,234,170,0.5)";
        if (vehicle.currentSoc <= 20) {
          markerClass = "marker-critical";
          borderStyle = "border:2px solid rgba(239,68,68,0.9)";
        } else if (vehicle.currentSoc <= 40) {
          markerClass = "marker-low";
          borderStyle = "border:2px solid rgba(249,115,22,0.7)";
        }

        const icon = L.divIcon({
          html: `<div class="fleet-vehicle-icon ${markerClass}" style="${borderStyle}" data-testid="marker-vehicle-${vehicle.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 256 256" fill="currentColor"><path d="M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-8h96v8a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM80,152H56a8,8,0,0,1,0-16H80a8,8,0,0,1,0,16Zm120,0H176a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM44.31,104,69.2,48H186.8l24.89,56Z"/></svg></div>`,
          className: "fleet-marker-container",
          iconSize: [32, 32],
          iconAnchor: [16, 16],
        });

        const socClass = vehicle.currentSoc <= 20 ? "critical" : vehicle.currentSoc <= 40 ? "warning" : "good";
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
      stations.forEach((station) => {
        const icon = L.divIcon({
          html: `<div class="fleet-station-icon" data-testid="marker-station-${station.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 256 256" fill="currentColor"><path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,12.95Z"/></svg></div>`,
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
  }, [mapFilter, clearMarkers, vehicles, stations]);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h2 className="text-lg font-semibold" data-testid="text-map-title">Live Map</h2>
          <div className="flex items-center gap-4 mt-2">
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-eco-green-500 inline-block" /> Healthy
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-volt-warning inline-block" /> Low
            </span>
            <span className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <span className="w-2.5 h-2.5 rounded-full bg-volt-warning-red inline-block animate-pulse" /> Critical
            </span>
          </div>
        </div>
        <div className="tab-group">
          {(["all", "evs", "stations"] as const).map((f) => (
            <button
              key={f}
              className={cn("tab-button", mapFilter === f && "active")}
              onClick={() => setMapFilter(f)}
              data-testid={`button-map-filter-${f}`}
            >
              {f === "all" ? "All" : f === "evs" ? "EVs" : "Stations"}
            </button>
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
            <PhCar className="w-3 h-3" weight="duotone" />
            <span data-testid="text-map-summary">{vehicles.length} vehicles</span>
            <span className="opacity-30">·</span>
            <MapPin className="w-3 h-3" />
            <span data-testid="text-station-count">{stations.length} stations</span>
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

  const { data: vehicles = [], isLoading: vehiclesLoading } = useVehicles();
  const { data: stations = [], isLoading: stationsLoading } = useChargingStations();
  const { data: mockCostData = [] } = useCosts();
  const { data: mockUsageData = [] } = useUsage();

  useEffect(() => {
    if (!headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
    );

    const shimmer = headerRef.current.querySelector(".shimmer-overlay");
    if (shimmer) {
      gsap.to(shimmer, {
        left: "100%",
        duration: 1.5,
        ease: "power2.inOut",
        repeat: -1,
        repeatDelay: 3,
        delay: 1,
      });
    }
  }, []);

  const lowBatteryCount = vehicles.filter((v) => v.currentSoc <= 20).length;
  const activeVehicles = vehicles.filter((v) => v.status === "active" || v.status === "charging").length;
  const maintenanceCount = vehicles.filter((v) => v.status === "maintenance").length;
  const avgEfficiency = vehicles.length > 0
    ? (vehicles.reduce((acc, v) => acc + v.efficiencyKmPerKwh, 0) / vehicles.length).toFixed(1)
    : "0.0";
  const availabilityPercent = vehicles.length > 0
    ? Math.round((activeVehicles / vehicles.length) * 100)
    : 0;

  const filteredVehicles = useMemo(() => {
    if (!searchQuery.trim()) return vehicles;
    const q = searchQuery.toLowerCase();
    return vehicles.filter(
      (v) =>
        v.vehicleIdentifier.toLowerCase().includes(q) ||
        v.zone?.toLowerCase().includes(q) ||
        v.status.toLowerCase().includes(q)
    );
  }, [searchQuery, vehicles]);

  const totalPages = Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE);
  const paginatedVehicles = filteredVehicles.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery]);

  if (vehiclesLoading || stationsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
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
            <button className="btn-secondary" data-testid="button-import-data">
              <Upload className="w-4 h-4" />
              <span>Import Data</span>
            </button>
            <button className="btn-primary" data-testid="button-add-vehicle">
              <span className="shimmer-overlay" />
              <Plus className="w-4 h-4" />
              <span>Add Vehicle</span>
            </button>
          </div>
        </div>

        <div className="status-cards-grid" data-testid="section-status-cards">
          <div className="status-card-gradient variant-critical" data-testid="card-status-critical">
            <div className="status-icon-minimal">
              <AlertCircle className="w-5 h-5" />
            </div>
            <div className="status-value" data-testid="text-critical-count">{lowBatteryCount}</div>
            <div className="status-label">Vehicles need charging</div>
            <a href="#vehicles" className="status-action" data-testid="link-view-recommendations">
              View Recommendations
              <ArrowRight className="w-4 h-4" />
            </a>
          </div>

          <div className="status-card-gradient variant-success" data-testid="card-status-online">
            <div className="status-icon-minimal">
              <CheckCircle className="w-5 h-5" />
            </div>
            <div className="status-value" data-testid="text-online-count">{activeVehicles}/{vehicles.length}</div>
            <div className="status-label">Online Vehicles</div>
            <div className="status-meta" data-testid="text-availability">{availabilityPercent}% availability</div>
          </div>

          <div className="status-card-gradient variant-warning" data-testid="card-status-maintenance">
            <div className="status-icon-minimal">
              <Wrench className="w-5 h-5" />
            </div>
            <div className="status-value" data-testid="text-maintenance-count">{maintenanceCount}</div>
            <div className="status-label">Maintenance Due</div>
            <div className="status-meta">Next 7 days</div>
          </div>

          <div className="status-card-gradient variant-neutral" data-testid="card-status-efficiency">
            <div className="status-icon-minimal">
              <Activity className="w-5 h-5" />
            </div>
            <div className="status-value" data-testid="text-efficiency-value">{avgEfficiency}</div>
            <div className="status-label">Avg. Fuel Efficiency</div>
            <div className="status-meta">kWh per 100km</div>
          </div>
        </div>

        <FleetMapSection vehicles={vehicles} stations={stations} />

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
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                <input
                  type="search"
                  placeholder="Search vehicles..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="search-input w-[260px]"
                  data-testid="input-search-vehicles"
                />
              </div>
              <div className="tab-group">
                <button
                  className={cn("tab-button icon-only", viewMode === "grid" && "active")}
                  onClick={() => setViewMode("grid")}
                  data-testid="button-view-grid"
                  aria-label="Grid view"
                >
                  <LayoutGrid className="w-[18px] h-[18px]" />
                </button>
                <button
                  className={cn("tab-button icon-only", viewMode === "list" && "active")}
                  onClick={() => setViewMode("list")}
                  data-testid="button-view-list"
                  aria-label="List view"
                >
                  <List className="w-[18px] h-[18px]" />
                </button>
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
                        <PhCar className="w-4 h-4 text-muted-foreground" weight="duotone" />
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

                    <div className="space-y-2.5">
                      <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                        <span className="w-6 h-6 rounded-md bg-muted/50 flex items-center justify-center flex-shrink-0">
                          <MapTrifold className="w-3.5 h-3.5" weight="duotone" />
                        </span>
                        <span>Zone: {vehicle.zone || "Unknown"}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                        <span className="w-6 h-6 rounded-md bg-muted/50 flex items-center justify-center flex-shrink-0">
                          <Lightning className="w-3.5 h-3.5" weight="duotone" />
                        </span>
                        <span>Last charged: {getRelativeTime(vehicle.lastLocationUpdate)}</span>
                      </div>
                      <div className="flex items-center gap-2.5 text-xs text-muted-foreground">
                        <span className="w-6 h-6 rounded-md bg-muted/50 flex items-center justify-center flex-shrink-0">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: vehicle.status === "maintenance" ? "#f97316" : "#04eaaa" }}
                          />
                        </span>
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
                              <PhCar className="w-4 h-4 text-muted-foreground" weight="duotone" />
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
    </div>
  );
}
