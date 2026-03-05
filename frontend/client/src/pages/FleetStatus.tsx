import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { createPortal } from "react-dom";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";

import { cn } from "@/lib/utils";
import {
  ArrowRight,
  Loader2,
} from "lucide-react";
import {
  Car as PhCar,
  WarningCircle,
  CheckCircle as PhCheckCircle,
  Wrench as PhWrench,
  Pulse,
  Crosshair as PhTarget,
  Plus as PhPlus,
  Minus as PhMinus,
  ArrowsOut as PhArrowsOut,
  ArrowsIn as PhArrowsIn,
} from "@phosphor-icons/react";

import gsap from "gsap";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useVehicles, useChargingStations, useActionRecommendations } from "@/hooks/useApi";
import { useTheme } from "@/providers/ThemeProvider";
import type { Vehicle } from "@/shared/types";
import { VehicleCardItem } from "@/pages/Fleet";
import { FleetActionCenter } from "@/components/fleet/FleetActionCenter";
import { ActiveChargingSessions } from "@/components/fleet/ActiveChargingSessions";


interface MapTooltipData {
  vehicleId: string;
  soc: number;
  status: string;
  zone: string;
  x: number;
  y: number;
}

function MapTooltip({ data, isDark, containerRef }: { data: MapTooltipData; isDark: boolean; containerRef: React.RefObject<HTMLDivElement | null> }) {
  const socColor = data.soc <= 20 ? "#ff4444" : data.soc <= 40 ? "#f97316" : "#04eaaa";
  const socBg = data.soc <= 20 ? "rgba(255,68,68,0.15)" : data.soc <= 40 ? "rgba(249,115,22,0.15)" : "rgba(4,234,170,0.15)";

  const el = containerRef?.current;
  const rect = el ? el.getBoundingClientRect() : null;
  const fixedX = (rect?.left ?? 0) + data.x;
  const fixedY = (rect?.top ?? 0) + data.y;

  return createPortal(
    <div
      className="fixed z-[10000] pointer-events-none"
      style={{ left: fixedX, top: fixedY, transform: "translate(-50%, -100%)" }}
    >
      <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px] mb-2" data-testid={`tooltip-map-${data.vehicleId}`}>
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-3 mb-3">
            <span className="vdt-emphasis text-sm font-bold font-display">{data.vehicleId}</span>
            <span
              className="px-2 py-0.5 rounded-md text-xs font-semibold font-display tabular-nums"
              style={{ background: socBg, color: socColor }}
            >
              {data.soc}%
            </span>
          </div>
          <div
            className="vdt-divider pt-3 space-y-2"
            style={{ borderTopWidth: "1px" }}
          >
            <div className="flex items-center justify-between gap-6">
              <span className="vdt-muted text-sm">Status</span>
              <span className="vdt-value text-sm font-semibold font-display">{data.status}</span>
            </div>
            <div className="flex items-center justify-between gap-6">
              <span className="vdt-muted text-sm">Zone</span>
              <span className="vdt-value text-sm font-semibold font-display">{data.zone}</span>
            </div>
          </div>
        </div>
      </div>
      <div className="flex justify-center -mt-2">
        <div
          className="w-0 h-0"
          style={{
            borderLeft: "6px solid transparent",
            borderRight: "6px solid transparent",
            borderTop: isDark ? "6px solid rgba(21,33,40,0.85)" : "6px solid rgba(255,255,255,0.88)",
          }}
        />
      </div>
    </div>,
    document.body
  );
}

function FleetMapWithActionCenter({ vehicles, stations }: { vehicles: Vehicle[]; stations: any[] }) {
  const { actualTheme } = useTheme();
  const { data: recommendations = [] } = useActionRecommendations();
  const pendingItems = recommendations.filter((item: any) => item.status !== 'completed' && item.status !== 'dismissed');

  const isDark = actualTheme === "dark";
  const [mapFilter, setMapFilter] = useState<"all" | "healthy" | "low" | "critical">("all");
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [tooltipData, setTooltipData] = useState<MapTooltipData | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach((m) => m.remove());
    markersRef.current = [];
  }, []);

  const showTooltipForVehicle = useCallback((vehicle: Vehicle, marker: L.Marker) => {
    if (!map.current) return;
    const point = map.current.latLngToContainerPoint(marker.getLatLng());
    setTooltipData({
      vehicleId: vehicle.vehicleIdentifier,
      soc: vehicle.currentSoc,
      status: vehicle.status,
      zone: vehicle.zone || "Unknown",
      x: point.x,
      y: point.y - 8,
    });
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current, {
      center: [12.9716, 77.5946],
      zoom: 12,
      zoomControl: false,
      attributionControl: false,
    });

    tileLayerRef.current = L.tileLayer(
      isDark
        ? "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19 }
    ).addTo(map.current);

    map.current.on("click", () => setTooltipData(null));
    map.current.on("movestart", () => setTooltipData(null));
    map.current.on("zoomstart", () => setTooltipData(null));

    const handleFullscreenChange = () => {
      if (!document.fullscreenElement) setMapFullscreen(false);
      setTimeout(() => map.current?.invalidateSize(), 200);
    };
    document.addEventListener("fullscreenchange", handleFullscreenChange);

    return () => {
      document.removeEventListener("fullscreenchange", handleFullscreenChange);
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
        ? "https://{s}.basemaps.cartocdn.com/dark_nolabels/{z}/{x}/{y}{r}.png"
        : "https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png",
      { maxZoom: 19 }
    ).addTo(map.current);
  }, [isDark]);

  useEffect(() => {
    if (!map.current) return;
    clearMarkers();
    setTooltipData(null);

    vehicles.forEach((vehicle) => {
      if (!vehicle.latitude || !vehicle.longitude) return;

      let markerClass = "marker-healthy";
      let borderStyle = "border:2px solid rgba(4,234,170,0.5)";
      let socCategory: "healthy" | "low" | "critical" = "healthy";
      if (vehicle.currentSoc <= 20) {
        markerClass = "marker-critical";
        borderStyle = "border:2px solid rgba(239,68,68,0.9)";
        socCategory = "critical";
      } else if (vehicle.currentSoc <= 40) {
        markerClass = "marker-low";
        borderStyle = "border:2px solid rgba(249,115,22,0.7)";
        socCategory = "low";
      }

      if (mapFilter !== "all" && mapFilter !== socCategory) return;

      const icon = L.divIcon({
        html: `<div class="fleet-vehicle-icon ${markerClass}" style="${borderStyle}" data-testid="marker-vehicle-${vehicle.id}"><svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 256 256" fill="currentColor"><path d="M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-8h96v8a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM80,152H56a8,8,0,0,1,0-16H80a8,8,0,0,1,0,16Zm120,0H176a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM44.31,104,69.2,48H186.8l24.89,56Z"/></svg></div>`,
        className: "fleet-marker-container",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([vehicle.latitude, vehicle.longitude], { icon })
        .addTo(map.current!);
      marker.on("click", (e: L.LeafletMouseEvent) => {
        L.DomEvent.stopPropagation(e);
        showTooltipForVehicle(vehicle, marker);
      });
      markersRef.current.push(marker);
    });
  }, [mapFilter, clearMarkers, vehicles, stations, showTooltipForVehicle]);

  return (
    <div className="space-y-4">
      <div className="map-action-grid">
        <div className="map-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold" data-testid="text-map-title">Live Map</h2>
            {/* Legend — commented out for now
            <div className="flex items-center gap-4">
              <span className="flex items-center gap-1.5 text-sm text-neutral-teal-300">
                <span className="w-2.5 h-2.5 rounded-full bg-eco-green-500 inline-block" /> Healthy
              </span>
              <span className="flex items-center gap-1.5 text-sm text-neutral-teal-300">
                <span className="w-2.5 h-2.5 rounded-full bg-volt-warning inline-block" /> Low
              </span>
              <span className="flex items-center gap-1.5 text-sm text-neutral-teal-300">
                <span className="w-2.5 h-2.5 rounded-full bg-volt-warning-red inline-block animate-pulse" /> Critical
              </span>
            </div>
            */}
          </div>
          <Card className="fleet-map-wrapper rounded-lg border overflow-hidden relative" data-testid="section-fleet-map">
            <div ref={mapContainer} className="w-full h-full" />
            {tooltipData && <MapTooltip data={tooltipData} isDark={isDark} containerRef={mapContainer} />}
            <div className="absolute top-3 right-3 z-[1000]">
              <div className={cn(
                "flex rounded-lg overflow-hidden shadow-lg backdrop-blur-[20px]",
                isDark ? "bg-[#152128]/80 border border-[#243038] shadow-[0_4px_16px_rgba(0,0,0,0.3),0_1px_4px_rgba(0,0,0,0.2)]" : "bg-white/80 border border-black/10 shadow-[0_4px_16px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.04)]"
              )}>
                {(["all", "healthy", "low", "critical"] as const).map((f) => (
                  <button
                    key={f}
                    className={cn(
                      "px-3 py-1.5 text-xs font-semibold uppercase tracking-wider transition-colors",
                      mapFilter === f
                        ? "bg-brand-green text-white"
                        : isDark ? "text-[#7A8D9A] hover:text-[#E5EAED]" : "text-black/50 hover:text-black/80"
                    )}
                    onClick={() => setMapFilter(f)}
                    data-testid={`button-map-filter-${f}`}
                  >
                    {f === "all" ? "All" : f.charAt(0).toUpperCase() + f.slice(1)}
                  </button>
                ))}
              </div>
            </div>
            <div className={cn(
              "absolute bottom-4 right-4 z-[1000] flex flex-col gap-0 rounded-xl overflow-hidden backdrop-blur-[20px]",
              isDark ? "bg-[#152128]/80 border border-[#243038] shadow-[0_4px_16px_rgba(0,0,0,0.3),0_1px_4px_rgba(0,0,0,0.2)]" : "bg-white/80 border border-black/10 shadow-[0_4px_16px_rgba(0,0,0,0.08),0_1px_4px_rgba(0,0,0,0.04)]"
            )}>
              <button
                className={cn(
                  "w-9 h-9 flex items-center justify-center transition-colors border-b",
                  isDark
                    ? "text-[#E5EAED] hover:bg-[#243038] border-[#243038]"
                    : "text-neutral-700 hover:bg-neutral-100 border-black/10"
                )}
                onClick={() => map.current?.zoomIn()}
                data-testid="button-map-zoom-in"
              >
                <PhPlus className="w-4 h-4" weight="bold" />
              </button>
              <button
                className={cn(
                  "w-9 h-9 flex items-center justify-center transition-colors border-b",
                  isDark
                    ? "text-[#E5EAED] hover:bg-[#243038] border-[#243038]"
                    : "text-neutral-700 hover:bg-neutral-100 border-black/10"
                )}
                onClick={() => map.current?.zoomOut()}
                data-testid="button-map-zoom-out"
              >
                <PhMinus className="w-4 h-4" weight="bold" />
              </button>
              <button
                className={cn(
                  "w-9 h-9 flex items-center justify-center transition-colors",
                  isDark
                    ? "text-[#E5EAED] hover:bg-[#243038]"
                    : "text-neutral-700 hover:bg-neutral-100"
                )}
                onClick={() => {
                  const wrapper = mapContainer.current?.closest('.fleet-map-wrapper') as HTMLElement | null;
                  if (!wrapper) return;
                  if (!document.fullscreenElement) {
                    wrapper.requestFullscreen();
                    setMapFullscreen(true);
                  } else {
                    document.exitFullscreen();
                    setMapFullscreen(false);
                  }
                  setTimeout(() => map.current?.invalidateSize(), 200);
                }}
                data-testid="button-map-fullscreen"
              >
                {mapFullscreen
                  ? <PhArrowsIn className="w-4 h-4" weight="bold" />
                  : <PhArrowsOut className="w-4 h-4" weight="bold" />
                }
              </button>
            </div>
          </Card>
        </div>
        <div className="action-col flex flex-col">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-lg font-semibold" data-testid="text-action-center-title">
              Action Center
            </h2>
            <span className="min-w-[22px] h-[22px] flex items-center justify-center rounded-full bg-red-500 text-white text-xs font-bold font-display tabular-nums">
              {pendingItems.length}
            </span>
          </div>
          <FleetActionCenter />
        </div>
      </div>
    </div>
  );
}

export default function FleetStatus() {
  useDocumentTitle("Fleet Status");
  const [, navigate] = useLocation();
  const headerRef = useRef<HTMLDivElement>(null);

  const { data: response, isLoading: vehiclesLoading } = useVehicles(1, 1000);
  const vehicles = response?.data || [];
  const { data: stations = [], isLoading: stationsLoading } = useChargingStations();

  usePageEnter();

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
  const topVehicles = useMemo(() => {
    return [...vehicles]
      .sort((a, b) => a.currentSoc - b.currentSoc)
      .slice(0, 8);
  }, [vehicles]);

  if (vehiclesLoading || stationsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-container space-y-8">
        <div ref={headerRef} className="flex items-start justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-heading-2xl font-heading" data-testid="text-dashboard-title">
              Fleet Status
            </h1>
            <p className="text-base text-neutral-teal-300 mt-2 tracking-[0.02em]">
              Manage vehicles and charging schedules
            </p>
          </div>
        </div>

        <div className="status-cards-grid" data-testid="section-status-cards">
          <div className="status-card-gradient variant-critical" data-testid="card-status-critical">
            <div className="flex items-center justify-between">
              <div className="status-label">Critical Vehicles</div>
              <div className="status-icon-minimal">
                <WarningCircle className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-critical-count">{lowBatteryCount}</div>
            <button
              onClick={() => navigate("/fleet?status=critical")}
              className="status-action"
              data-testid="link-view-critical"
            >
              View All →
            </button>
          </div>

          <div className="status-card-gradient variant-success" data-testid="card-status-online">
            <div className="flex items-center justify-between">
              <div className="status-label">Online Vehicles</div>
              <div className="status-icon-minimal">
                <PhCheckCircle className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-online-count">{activeVehicles}/{vehicles.length}</div>
            <button
              onClick={() => navigate("/fleet?status=online")}
              className="status-action"
              data-testid="link-view-online"
            >
              View All →
            </button>
          </div>

          <div className="status-card-gradient variant-warning" data-testid="card-status-maintenance">
            <div className="flex items-center justify-between">
              <div className="status-label">Maintenance Due</div>
              <div className="status-icon-minimal">
                <PhWrench className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-maintenance-count">{maintenanceCount}</div>
            <button
              onClick={() => navigate("/fleet?status=maintenance")}
              className="status-action"
              data-testid="link-view-maintenance"
            >
              View All →
            </button>
          </div>

          <div className="status-card-gradient variant-neutral" data-testid="card-status-efficiency">
            <div className="flex items-center justify-between">
              <div className="status-label">Avg. Fuel Efficiency</div>
              <div className="status-icon-minimal">
                <Pulse className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-efficiency-value">{avgEfficiency}</div>
            <div className="status-meta">kWh per 100km</div>
          </div>
        </div>

        <FleetMapWithActionCenter vehicles={vehicles} stations={stations} />

        <ActiveChargingSessions />

        <div id="vehicles" className="space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-lg font-semibold" data-testid="text-vehicles-title">
              Vehicles
              <span className="text-sm text-muted-foreground font-display tabular-nums ml-2">
                ({vehicles.length})
              </span>
            </h2>
            <Link href="/fleet">
              <Button variant="outline" className="rounded-md gap-2" data-testid="button-manage-vehicles">
                <PhCar className="w-4 h-4" weight="duotone" />
                Manage Vehicles
                <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </div>

          <div className="vehicles-grid">
            {topVehicles.map((vehicle) => (
              <VehicleCardItem key={vehicle.id} vehicle={vehicle} onClick={() => navigate(`/fleet/${vehicle.id}`)} />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
