import { useEffect, useRef, useState, useMemo, useCallback } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link, useLocation } from "wouter";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { exportToCSV } from "@/utils/export";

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
  CalendarBlank,
  Clock,
  DownloadSimple,
  Lightning as PhLightning,
  BatteryWarning as PhBatteryWarning,
} from "@phosphor-icons/react";

import gsap from "gsap";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useVehicles, useChargingStations, useFleetSessions } from "@/hooks/useApi";
import type { Vehicle } from "@/shared/types";
import { VehicleCardItem } from "@/pages/Fleet";
import { ActiveChargingSessions } from "@/components/fleet/ActiveChargingSessions";


interface MapTooltipData {
  vehicleId: string;
  soc: number;
  status: string;
  driver: string;
  zone: string;
  x: number;
  y: number;
}

function MapTooltip({ data }: { data: MapTooltipData }) {
  const isCharging = data.status === "charging";
  const socColor = isCharging ? "#10a6de" : data.soc <= 20 ? "#ef4444" : data.soc <= 40 ? "#f59e0b" : "#04eaaa";
  const socBg = isCharging ? "rgba(16,166,222,0.15)" : data.soc <= 20 ? "rgba(255,68,68,0.15)" : data.soc <= 40 ? "rgba(245,158,11,0.15)" : "rgba(4,234,170,0.15)";
  const socVariant = isCharging ? "soc-charging" : data.soc <= 20 ? "soc-critical" : data.soc <= 40 ? "soc-warning" : "soc-healthy";

  return (
    <div
      className="absolute z-[2000] pointer-events-none"
      style={{ left: data.x, top: data.y, transform: "translate(-50%, -100%)" }}
    >
      <div className={`map-tooltip-glass map-tooltip-arrow ${socVariant} rounded-sm min-w-[200px] mb-3`} data-testid={`tooltip-map-${data.vehicleId}`}>
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-6 mb-3">
            <span className="vdt-emphasis text-sm font-bold font-heading">{data.vehicleId}</span>
            <span
              className="px-2 py-0.5 rounded-md text-sm font-semibold font-heading"
              style={{ background: socBg, color: socColor }}
            >
              {data.soc}%
            </span>
          </div>
          <div
            className="vdt-divider pt-3"
            style={{ borderTopWidth: "1px" }}
          >
            <div className="grid gap-y-2" style={{ gridTemplateColumns: "auto 1fr" }}>
              {data.status === "charging" && (
                <>
                  <span className="vdt-muted text-sm pr-6">Status</span>
                  <span className="vdt-value text-sm font-semibold font-heading" style={{ color: "#10a6de" }}>Charging</span>
                </>
              )}
              <span className="vdt-muted text-sm pr-6">Driver</span>
              <span className="vdt-value text-sm font-semibold font-heading">{data.driver}</span>
              <span className="vdt-muted text-sm pr-6">Zone</span>
              <span className="vdt-value text-sm font-semibold font-heading">{data.zone}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface CityData {
  name: string;
  total: number;
  active: number;
  charging: number;
  critical: number;
  avgLat: number;
  avgLng: number;
}

function FleetMapSection({ vehicles, stations }: { vehicles: Vehicle[]; stations: any[] }) {
  const [mapFilter, setMapFilter] = useState<"all" | "healthy" | "low" | "critical" | "charging">("all");
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [tooltipData, setTooltipData] = useState<MapTooltipData | null>(null);
  const [selectedCity, setSelectedCity] = useState<string>("all");
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);
  const tileLayerRef = useRef<L.TileLayer | null>(null);

  const cityData = useMemo<CityData[]>(() => {
    const cityMap: Record<string, { total: number; active: number; charging: number; critical: number; lats: number[]; lngs: number[] }> = {};
    vehicles.forEach((v) => {
      const city = v.city || "Unknown";
      if (!cityMap[city]) cityMap[city] = { total: 0, active: 0, charging: 0, critical: 0, lats: [], lngs: [] };
      cityMap[city].total++;
      if (v.status === "active") cityMap[city].active++;
      if (v.status === "charging") cityMap[city].charging++;
      if (v.currentSoc <= 20) cityMap[city].critical++;
      if (v.latitude && v.longitude) {
        cityMap[city].lats.push(v.latitude);
        cityMap[city].lngs.push(v.longitude);
      }
    });
    return Object.entries(cityMap)
      .filter(([, d]) => d.lats.length > 0)
      .map(([name, d]) => ({
        name,
        total: d.total,
        active: d.active,
        charging: d.charging,
        critical: d.critical,
        avgLat: d.lats.reduce((a, b) => a + b, 0) / d.lats.length,
        avgLng: d.lngs.reduce((a, b) => a + b, 0) / d.lngs.length,
      }))
      .sort((a, b) => b.total - a.total);
  }, [vehicles]);

  const filteredVehicles = useMemo(() => {
    if (selectedCity === "all") return vehicles;
    return vehicles.filter((v) => (v.city || "Unknown") === selectedCity);
  }, [vehicles, selectedCity]);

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
      driver: vehicle.driver?.name || "Unassigned",
      zone: vehicle.zone || "Unknown",
      x: point.x,
      y: point.y - 8,
    });
  }, []);

  const fitMapToVehicles = useCallback((vList: Vehicle[]) => {
    if (!map.current) return;
    const coords = vList.filter((v) => v.latitude && v.longitude).map((v) => [v.latitude!, v.longitude!] as [number, number]);
    if (coords.length === 0) return;
    if (coords.length === 1) {
      map.current.setView(coords[0], 13, { animate: true });
    } else {
      const bounds = L.latLngBounds(coords);
      map.current.fitBounds(bounds, { padding: [40, 40], animate: true, maxZoom: 14 });
    }
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current, {
      center: [20.5937, 78.9629],
      zoom: 5,
      zoomControl: false,
      attributionControl: false,
    });

    tileLayerRef.current = L.tileLayer(
      "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&scale=2",
      {
        maxZoom: 19,
        detectRetina: true,
      }
    ).addTo(map.current);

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
    if (!map.current) return;
    clearMarkers();
    setTooltipData(null);

    const renderedVehicles: Vehicle[] = [];

    filteredVehicles.forEach((vehicle) => {
      if (!vehicle.latitude || !vehicle.longitude) return;

      const isCharging = vehicle.status === "charging";

      let markerClass = "marker-healthy";
      let markerColor = "#04eaaa";
      let markerCategory: "healthy" | "low" | "critical" | "charging" = "healthy";

      if (isCharging) {
        markerClass = "marker-charging";
        markerColor = "#10a6de";
        markerCategory = "charging";
      } else if (vehicle.currentSoc <= 20) {
        markerClass = "marker-critical";
        markerColor = "#ef4444";
        markerCategory = "critical";
      } else if (vehicle.currentSoc <= 40) {
        markerClass = "marker-low";
        markerColor = "#f59e0b";
        markerCategory = "low";
      }

      if (mapFilter !== "all" && mapFilter !== markerCategory) return;

      renderedVehicles.push(vehicle);

      const carSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 256 256" fill="currentColor"><path d="M240,112H229.2L201.42,49.5A16,16,0,0,0,186.8,40H69.2a16,16,0,0,0-14.62,9.5L26.8,112H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-16h96v16a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V128h8a8,8,0,0,0,0-16Z" opacity="0.2"/><path d="M240,104H229.2L201.42,41.5A16,16,0,0,0,186.8,32H69.2a16,16,0,0,0-14.62,9.5L26.8,104H16a8,8,0,0,0,0,16h8v80a16,16,0,0,0,16,16H64a16,16,0,0,0,16-16v-8h96v8a16,16,0,0,0,16,16h24a16,16,0,0,0,16-16V120h8a8,8,0,0,0,0-16ZM80,152H56a8,8,0,0,1,0-16H80a8,8,0,0,1,0,16Zm120,0H176a8,8,0,0,1,0-16h24a8,8,0,0,1,0,16ZM44.31,104,69.2,48H186.8l24.89,56Z"/></svg>`;
      const lightningSvg = `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 256 256" fill="currentColor"><path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,13Z" opacity="0.2"/><path d="M215.79,118.17a8,8,0,0,0-5-5.66L153.18,90.9l14.66-73.33a8,8,0,0,0-13.69-7l-112,120a8,8,0,0,0,3,13l57.63,21.61L88.16,238.43a8,8,0,0,0,13.69,7l112-120A8,8,0,0,0,215.79,118.17Z"/></svg>`;
      const markerSvg = isCharging ? lightningSvg : carSvg;

      const glowStyle = markerCategory === "critical" ? `box-shadow: 0 0 8px 3px ${markerColor}66;` : "";
      const icon = L.divIcon({
        html: `<div class="fleet-vehicle-icon ${markerClass}" style="border:2px solid ${markerColor}; ${glowStyle} color: ${markerColor};" data-testid="marker-vehicle-${vehicle.id}">${markerSvg}</div>`,
        className: "fleet-marker-container",
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([vehicle.latitude, vehicle.longitude], { icon })
        .addTo(map.current!);
      marker.on("mouseover", () => {
        showTooltipForVehicle(vehicle, marker);
      });
      marker.on("mouseout", () => {
        setTooltipData(null);
      });
      markersRef.current.push(marker);
    });

    fitMapToVehicles(renderedVehicles);
  }, [mapFilter, clearMarkers, filteredVehicles, stations, showTooltipForVehicle, fitMapToVehicles]);

  const handleCitySelect = useCallback((cityName: string) => {
    setSelectedCity(cityName);
    setTooltipData(null);
  }, []);

  return (
    <div className="space-y-4">
      <div className="mb-4 flex items-center justify-between">
        <h2 className="text-xl !font-bold" data-testid="text-map-title">Live Map</h2>
      </div>
      <div data-testid="section-map-with-cities">
        <Card className="fleet-map-wrapper rounded-lg border overflow-visible relative" data-testid="section-fleet-map">
          <div className="absolute top-3 left-3 z-[1000] max-h-[calc(100%-24px)] overflow-y-auto">
            <div className="tab-group tab-group-glass tab-group-vertical" data-testid="panel-city-cards">
              <button
                className={cn("tab-button", selectedCity === "all" && "active")}
                onClick={() => handleCitySelect("all")}
                data-testid="button-city-all"
              >
                <div className="text-sm font-heading font-semibold">All Cities</div>
                <div className="flex items-baseline gap-1.5 mt-0.5">
                  <span className="text-lg font-bold font-display tabular-nums">{vehicles.length}</span>
                  <span className="text-sm text-muted-foreground font-heading">vehicles</span>
                </div>
              </button>

              {cityData.map((city) => {
                const isSelected = selectedCity === city.name;
                return (
                  <button
                    key={city.name}
                    className={cn("tab-button", isSelected && "active")}
                    onClick={() => handleCitySelect(city.name)}
                    data-testid={`button-city-${city.name.toLowerCase()}`}
                  >
                    <div className="text-sm font-heading font-semibold">{city.name}</div>
                    <div className="flex items-baseline gap-1.5 mt-0.5">
                      <span className="text-lg font-bold font-display tabular-nums">{city.total}</span>
                      <span className="text-sm text-muted-foreground font-heading">vehicles</span>
                    </div>
                    <div className="flex items-center gap-2.5 mt-2">
                      <span className="flex items-center gap-1.5 text-[#04eaaa] text-sm">
                        <span className="w-6 h-6 rounded-full bg-[#04eaaa]/15 flex items-center justify-center shrink-0">
                          <PhCar weight="duotone" className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-display tabular-nums">{city.active}</span>
                      </span>
                      <span className="flex items-center gap-1.5 text-[#10a6de] text-sm">
                        <span className="w-6 h-6 rounded-full bg-[#10a6de]/15 flex items-center justify-center shrink-0">
                          <PhLightning weight="duotone" className="w-3.5 h-3.5" />
                        </span>
                        <span className="font-display tabular-nums">{city.charging}</span>
                      </span>
                      {city.critical > 0 && (
                        <span className="flex items-center gap-1.5 text-red-500 text-sm">
                          <span className="w-6 h-6 rounded-full bg-red-500/15 flex items-center justify-center shrink-0">
                            <PhBatteryWarning weight="duotone" className="w-3.5 h-3.5" />
                          </span>
                          <span className="font-display tabular-nums">{city.critical}</span>
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
          <div ref={mapContainer} className="w-full h-full rounded-lg overflow-hidden" role="img" aria-label="Live fleet map showing vehicle locations" />
          {tooltipData && <MapTooltip data={tooltipData} />}
          <div className="absolute top-3 right-3 z-[1000]">
            <div className="tab-group tab-group-glass" role="tablist" aria-label="Filter vehicles by status">
              {(["all", "healthy", "low", "critical", "charging"] as const).map((f) => (
                <button
                  key={f}
                  role="tab"
                  aria-selected={mapFilter === f}
                  className={cn("tab-button", mapFilter === f && "active")}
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
            "bg-[#152128]/80 border border-[#243038] shadow-[0_4px_16px_rgba(0,0,0,0.3),0_1px_4px_rgba(0,0,0,0.2)]"
          )}>
            <button
              className={cn(
                "w-9 h-9 flex items-center justify-center transition-colors border-b",
                "text-[#E5EAED] hover:bg-[#243038] border-[#243038]"
              )}
              onClick={() => map.current?.zoomIn()}
              data-testid="button-map-zoom-in"
            >
              <PhPlus className="w-4 h-4" weight="bold" />
            </button>
            <button
              className={cn(
                "w-9 h-9 flex items-center justify-center transition-colors border-b",
                "text-[#E5EAED] hover:bg-[#243038] border-[#243038]"
              )}
              onClick={() => map.current?.zoomOut()}
              data-testid="button-map-zoom-out"
            >
              <PhMinus className="w-4 h-4" weight="bold" />
            </button>
            <button
              className={cn(
                "w-9 h-9 flex items-center justify-center transition-colors",
                "text-[#E5EAED] hover:bg-[#243038]"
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
    </div>
  );
}

export default function FleetStatus() {
  useDocumentTitle("Fleet Status");
  const [, navigate] = useLocation();
  const headerRef = useRef<HTMLDivElement>(null);
  const [liveTime, setLiveTime] = useState(new Date());

  useEffect(() => {
    const timer = setInterval(() => setLiveTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const { data: response, isLoading: vehiclesLoading } = useVehicles('FLEET001', 1, 1000);
  const vehicles = response?.data || [];
  const { data: stations = [], isLoading: stationsLoading } = useChargingStations();

  const todaySessionFilters = useMemo(() => {
    const now = new Date();
    const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    return { startDate: startOfDay.toISOString(), endDate: now.toISOString() };
  }, []);
  const { data: todaySessions } = useFleetSessions('FLEET001', todaySessionFilters);

  usePageEnter();

  useEffect(() => {
    if (!headerRef.current) return;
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
  const activeVehicles = vehicles.length;
  const maintenanceCount = vehicles.filter((v) => v.status === "maintenance").length;
  const avgEfficiency = useMemo(() => {
    if (todaySessions && todaySessions.length > 0) {
      let totalKwh = 0;
      let weightedKm = 0;
      todaySessions.forEach(s => {
        const kwh = s.kwh || 0;
        const eff = s.vehicleEfficiency || 0;
        if (kwh > 0 && eff > 0) {
          totalKwh += kwh;
          weightedKm += kwh * eff;
        }
      });
      if (totalKwh > 0) return (weightedKm / totalKwh).toFixed(1);
    }
    if (vehicles.length > 0) {
      return (vehicles.reduce((acc, v) => acc + v.efficiencyKmPerKwh, 0) / vehicles.length).toFixed(1);
    }
    return "0.0";
  }, [todaySessions, vehicles]);
  const efficiencyUnit = "km/kWh";
  const [showEfficiencyModal, setShowEfficiencyModal] = useState(false);

  const efficiencyByMake = useMemo(() => {
    if (todaySessions && todaySessions.length > 0) {
      const makeMap: Record<string, { totalKwh: number; weightedKm: number; vehicleIds: Set<number> }> = {};
      todaySessions.forEach(s => {
        const make = s.vehicleMake || 'Unknown';
        const kwh = s.kwh || 0;
        const eff = s.vehicleEfficiency || 0;
        if (kwh <= 0 || eff <= 0) return;
        if (!makeMap[make]) makeMap[make] = { totalKwh: 0, weightedKm: 0, vehicleIds: new Set() };
        makeMap[make].totalKwh += kwh;
        makeMap[make].weightedKm += kwh * eff;
        makeMap[make].vehicleIds.add(s.vehicleId);
      });
      const sorted = Object.entries(makeMap)
        .filter(([, d]) => d.totalKwh > 0)
        .map(([make, { totalKwh, weightedKm, vehicleIds }]) => ({
          make,
          'Avg. Efficiency': parseFloat((weightedKm / totalKwh).toFixed(1)),
          vehicles: vehicleIds.size,
        }))
        .sort((a, b) => b['Avg. Efficiency'] - a['Avg. Efficiency']);
      if (sorted.length <= 8) return sorted;
      const top = sorted.slice(0, 8);
      const rest = sorted.slice(8);
      const othersTotal = rest.reduce((s, r) => s + r['Avg. Efficiency'] * r.vehicles, 0);
      const othersCount = rest.reduce((s, r) => s + r.vehicles, 0);
      top.push({
        make: 'Others',
        'Avg. Efficiency': parseFloat((othersTotal / othersCount).toFixed(1)),
        vehicles: othersCount,
      });
      return top;
    }
    const makeMap: Record<string, { total: number; count: number }> = {};
    vehicles.forEach(v => {
      const make = v.make || 'Unknown';
      if (!makeMap[make]) makeMap[make] = { total: 0, count: 0 };
      makeMap[make].total += v.efficiencyKmPerKwh || 0;
      makeMap[make].count += 1;
    });
    const sorted = Object.entries(makeMap)
      .map(([make, { total, count }]) => ({
        make,
        'Avg. Efficiency': parseFloat((total / count).toFixed(1)),
        vehicles: count,
      }))
      .sort((a, b) => b['Avg. Efficiency'] - a['Avg. Efficiency']);
    if (sorted.length <= 8) return sorted;
    const top = sorted.slice(0, 8);
    const rest = sorted.slice(8);
    const othersTotal = rest.reduce((s, r) => s + r['Avg. Efficiency'] * r.vehicles, 0);
    const othersCount = rest.reduce((s, r) => s + r.vehicles, 0);
    top.push({
      make: 'Others',
      'Avg. Efficiency': parseFloat((othersTotal / othersCount).toFixed(1)),
      vehicles: othersCount,
    });
    return top;
  }, [todaySessions, vehicles]);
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
          <div className="flex items-center gap-3" data-testid="badge-live-datetime">
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
              <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-heading text-foreground">
                {liveTime.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
              <Clock weight="duotone" className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-heading tabular-nums text-foreground" data-testid="text-live-time">
                {liveTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
              </span>
            </div>
          </div>
        </div>

        <div className="status-cards-grid" data-testid="section-status-cards">
          <div className="status-card-gradient variant-critical" data-testid="card-status-critical">
            <div className="flex items-center justify-between">
              <div className="status-label">Battery Critical</div>
              <div className="status-icon-minimal">
                <WarningCircle className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-critical-count">{lowBatteryCount}</div>
            <Button
              variant="link"
              onClick={() => navigate("/fleet?filter=battery-critical")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-critical"
            >
              View →
            </Button>
          </div>

          <div className="status-card-gradient variant-success" data-testid="card-status-online">
            <div className="flex items-center justify-between">
              <div className="status-label">Active Vehicles</div>
              <div className="status-icon-minimal">
                <PhCheckCircle className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-online-count">{activeVehicles}/{vehicles.length}</div>
            <Button
              variant="link"
              onClick={() => navigate("/fleet?filter=active")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-online"
            >
              View →
            </Button>
          </div>

          <div className="status-card-gradient variant-warning" data-testid="card-status-maintenance">
            <div className="flex items-center justify-between">
              <div className="status-label">Attention Required</div>
              <div className="status-icon-minimal">
                <PhWrench className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-maintenance-count">{maintenanceCount}</div>
            <Button
              variant="link"
              onClick={() => navigate("/fleet?filter=attention-required")}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-maintenance"
            >
              View →
            </Button>
          </div>

          <div className="status-card-gradient variant-neutral" data-testid="card-status-efficiency">
            <div className="flex items-center justify-between">
              <div className="status-label">Avg. Efficiency</div>
              <div className="status-icon-minimal">
                <Pulse className="w-5 h-5" weight="duotone" />
              </div>
            </div>
            <div className="status-value" data-testid="text-efficiency-value">{avgEfficiency} <span className="text-sm text-muted-foreground font-heading font-normal">{efficiencyUnit}</span></div>
            <Button
              variant="link"
              onClick={() => setShowEfficiencyModal(true)}
              className="status-action p-0 h-auto no-underline justify-start"
              data-testid="link-view-efficiency"
            >
              Breakdown →
            </Button>
          </div>

        </div>

        <FleetMapSection vehicles={vehicles} stations={stations} />

        <ActiveChargingSessions />

        <div id="vehicles" className="space-y-5">
          <div className="flex items-center justify-between gap-4 flex-wrap">
            <h2 className="text-xl !font-bold flex items-baseline gap-2" data-testid="text-vehicles-title">
              Vehicles
              <span className="text-sm text-muted-foreground font-heading font-normal">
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

      <Dialog open={showEfficiencyModal} onOpenChange={setShowEfficiencyModal}>
        <DialogContent className="max-w-5xl p-8" data-testid="modal-efficiency-breakdown">
          <DialogHeader>
            <DialogTitle className="font-heading">Efficiency by Manufacturer</DialogTitle>
            <DialogDescription className="mt-2">Average km/kWh across vehicle manufacturers in your fleet (Today)</DialogDescription>
          </DialogHeader>
          {efficiencyByMake.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-16 top-7 w-8 h-8 bg-muted text-muted-foreground hover:text-foreground"
              data-testid="button-download-efficiency-breakdown"
              onClick={() => exportToCSV(efficiencyByMake, 'efficiency-by-manufacturer-today')}
            >
              <DownloadSimple weight="bold" className="w-4 h-4" />
              <span className="sr-only">Download</span>
            </Button>
          )}
          <div className="h-[400px] mt-4">
            {efficiencyByMake.length > 0 ? (
              <BarChart
                className="h-full"
                data={efficiencyByMake}
                index="make"
                categories={['Avg. Efficiency']}
                colors={['emerald']}
                yAxisWidth={100}
                valueFormatter={(v) => `${v} km/kWh`}
                showAnimation={true}
                customTooltip={createChartTooltip((v) => `${v} km/kWh`, ['emerald'])}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No vehicle data available
              </div>
            )}
          </div>
          {efficiencyByMake.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {efficiencyByMake.map(item => (
                <div key={item.make} className="p-3 rounded-lg bg-muted/30 border border-border/30">
                  <div className="text-sm text-muted-foreground font-heading uppercase tracking-wider">{item.make}</div>
                  <div className="text-lg font-bold font-display tabular-nums mt-1">{item['Avg. Efficiency']} <span className="text-sm text-muted-foreground font-heading font-normal">km/kWh</span></div>
                  <div className="text-sm text-muted-foreground mt-0.5">{item.vehicles} vehicle{item.vehicles !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
