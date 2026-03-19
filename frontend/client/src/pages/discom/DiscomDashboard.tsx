import { useState, useEffect, useRef, useMemo, useCallback } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomDashboard, useDiscomConsumption, useDiscomRevenue, useEnergySources } from "@/hooks/useApi";
import { BarChart, LineChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Lightning,
  CurrencyInr,
  Leaf,
  CalendarBlank,
  CaretDown,
  TrendUp,
  SolarPanel,
  BatteryCharging,
  Wind,
  Gauge,
  Plus as PhPlus,
  Minus as PhMinus,
  ArrowsOut as PhArrowsOut,
  ArrowsIn as PhArrowsIn,
} from "@phosphor-icons/react";
import { ArrowRight } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import L from "leaflet";

const TOTAL_ASSETS = 8;

type AssetStatus = "OFFLINE" | "LOW WIND" | "CHARGING" | "DISCHARGING" | "ACTIVE";
type AssetType = "solar" | "battery" | "fleet-hub" | "wind";
type AssetFilter = "all" | "solar" | "wind" | "battery" | "fleet-hub";

interface DERAsset {
  id: string;
  name: string;
  code: string;
  status: AssetStatus;
  capacityMW: number;
  currentOutputMW: number;
  type: AssetType;
  lat: number;
  lng: number;
}

const STATUS_PRIORITY: Record<AssetStatus, number> = {
  "OFFLINE": 0,
  "LOW WIND": 1,
  "CHARGING": 2,
  "DISCHARGING": 3,
  "ACTIVE": 4,
};

const ASSETS: DERAsset[] = [
  { id: "DER-001", name: "Solar Farm Alpha", code: "DER-001", status: "ACTIVE", capacityMW: 2.5, currentOutputMW: 2.1, type: "solar", lat: 28.6139, lng: 77.2090 },
  { id: "DER-002", name: "Grid Storage B1", code: "DER-002", status: "CHARGING", capacityMW: 5, currentOutputMW: -1.2, type: "battery", lat: 28.5355, lng: 77.3910 },
  { id: "DER-003", name: "Zypp Fleet Hub", code: "DER-003", status: "DISCHARGING", capacityMW: 1.2, currentOutputMW: 0.8, type: "fleet-hub", lat: 28.4595, lng: 77.0266 },
  { id: "DER-004", name: "Wind Turbine X", code: "DER-004", status: "LOW WIND", capacityMW: 1.8, currentOutputMW: 0.4, type: "wind", lat: 28.7041, lng: 77.1025 },
  { id: "DER-005", name: "Solar Farm Beta", code: "DER-005", status: "ACTIVE", capacityMW: 3.2, currentOutputMW: 2.8, type: "solar", lat: 28.5500, lng: 77.2500 },
  { id: "DER-006", name: "Grid Storage C2", code: "DER-006", status: "DISCHARGING", capacityMW: 4.0, currentOutputMW: 2.4, type: "battery", lat: 28.6300, lng: 77.3200 },
  { id: "DER-007", name: "Wind Cluster South", code: "DER-007", status: "ACTIVE", capacityMW: 6.0, currentOutputMW: 4.2, type: "wind", lat: 28.4100, lng: 77.1500 },
  { id: "DER-008", name: "BluSmart Fleet Hub", code: "DER-008", status: "CHARGING", capacityMW: 2.0, currentOutputMW: -0.6, type: "fleet-hub", lat: 28.6800, lng: 77.0800 },
];

const ASSET_FILTER_LABELS: { id: AssetFilter; label: string }[] = [
  { id: "all", label: "All" },
  { id: "solar", label: "Solar" },
  { id: "wind", label: "Wind" },
  { id: "battery", label: "Battery Storage" },
  { id: "fleet-hub", label: "Fleet Hubs" },
];

function statusColor(status: AssetStatus) {
  switch (status) {
    case "ACTIVE": return "bg-eco-green-500/10 text-eco-green-500 border-eco-green-500/25";
    case "CHARGING": return "bg-eco-blue-500/10 text-eco-blue-500 border-eco-blue-500/25";
    case "DISCHARGING": return "bg-amber-500/10 text-amber-500 border-amber-500/25";
    case "LOW WIND": return "bg-red-500/10 text-red-500 border-red-500/25";
    case "OFFLINE": return "bg-neutral-teal-400/10 text-neutral-teal-400 border-neutral-teal-400/25";
    default: return "bg-slate-500/10 text-slate-400 border-slate-500/25";
  }
}

function outputColor(output: number) {
  if (output < 0) return "text-eco-blue-500";
  if (output === 0) return "text-neutral-teal-400";
  return "text-eco-green-500";
}

function AssetIcon({ type }: { type: AssetType }) {
  switch (type) {
    case "solar": return <SolarPanel className="w-5 h-5" weight="duotone" />;
    case "battery": return <BatteryCharging className="w-5 h-5" weight="duotone" />;
    case "fleet-hub": return <Lightning className="w-5 h-5" weight="duotone" />;
    case "wind": return <Wind className="w-5 h-5" weight="duotone" />;
  }
}

function assetIconBg(type: AssetType) {
  switch (type) {
    case "solar": return "bg-amber-500/15 text-amber-500";
    case "battery": return "bg-eco-blue-500/15 text-eco-blue-500";
    case "fleet-hub": return "bg-eco-green-500/15 text-eco-green-500";
    case "wind": return "bg-cyan-500/15 text-cyan-500";
  }
}

function markerColor(type: AssetType) {
  switch (type) {
    case "solar": return "#f59e0b";
    case "battery": return "#10a6de";
    case "fleet-hub": return "#04eaaa";
    case "wind": return "#06b6d4";
  }
}

function useGridFrequency() {
  const [freq, setFreq] = useState(49.938);
  useEffect(() => {
    const interval = setInterval(() => {
      setFreq(49.9 + Math.random() * 0.2);
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  return freq;
}

interface AssetTooltipData {
  name: string;
  code: string;
  type: AssetType;
  status: AssetStatus;
  capacityMW: number;
  currentOutputMW: number;
  x: number;
  y: number;
}

function AssetMapTooltip({ data }: { data: AssetTooltipData }) {
  const color = markerColor(data.type);
  const statusBg = `${color}26`;
  const typeLabel: Record<AssetType, string> = {
    solar: "Solar",
    battery: "Battery",
    "fleet-hub": "Fleet Hub",
    wind: "Wind",
  };

  return (
    <div
      className="absolute z-[2000] pointer-events-none"
      style={{ left: data.x, top: data.y, transform: "translate(-50%, -100%)" }}
    >
      <div className="map-tooltip-glass map-tooltip-arrow soc-healthy rounded-sm min-w-[200px] mb-3" data-testid={`tooltip-map-${data.code}`}>
        <div className="px-4 pt-3 pb-3">
          <div className="flex items-center justify-between gap-6 mb-3">
            <span className="vdt-emphasis text-sm font-bold font-heading">{data.name}</span>
            <span
              className="px-2 py-0.5 rounded-md text-sm font-semibold font-heading"
              style={{ background: statusBg, color }}
            >
              {data.status}
            </span>
          </div>
          <div
            className="vdt-divider pt-3"
            style={{ borderTopWidth: "1px" }}
          >
            <div className="grid gap-y-2" style={{ gridTemplateColumns: "auto 1fr" }}>
              <span className="vdt-muted text-sm pr-6">Type</span>
              <span className="vdt-value text-sm font-semibold font-heading">{typeLabel[data.type]}</span>
              <span className="vdt-muted text-sm pr-6">ID</span>
              <span className="vdt-value text-sm font-semibold font-heading">{data.code}</span>
              <span className="vdt-muted text-sm pr-6">Capacity</span>
              <span className="vdt-value text-sm font-semibold font-heading">{data.capacityMW} MW</span>
              <span className="vdt-muted text-sm pr-6">Output</span>
              <span className="vdt-value text-sm font-semibold font-heading" style={{ color }}>{data.currentOutputMW} MW</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function DERMapSection() {
  const [assetFilter, setAssetFilter] = useState<AssetFilter>("all");
  const [mapFullscreen, setMapFullscreen] = useState(false);
  const [tooltipData, setTooltipData] = useState<AssetTooltipData | null>(null);
  const mapContainer = useRef<HTMLDivElement>(null);
  const map = useRef<L.Map | null>(null);
  const markersRef = useRef<L.Marker[]>([]);

  const filteredAssets = useMemo(() => {
    if (assetFilter === "all") return ASSETS;
    return ASSETS.filter(a => a.type === assetFilter);
  }, [assetFilter]);

  const clearMarkers = useCallback(() => {
    markersRef.current.forEach(m => m.remove());
    markersRef.current = [];
  }, []);

  const showTooltipForAsset = useCallback((asset: DERAsset, marker: L.Marker) => {
    if (!map.current) return;
    const point = map.current.latLngToContainerPoint(marker.getLatLng());
    setTooltipData({
      name: asset.name,
      code: asset.code,
      type: asset.type,
      status: asset.status,
      capacityMW: asset.capacityMW,
      currentOutputMW: asset.currentOutputMW,
      x: point.x,
      y: point.y - 8,
    });
  }, []);

  const fitMapToAssets = useCallback((assets: DERAsset[]) => {
    if (!map.current || assets.length === 0) return;
    const coords = assets.map(a => [a.lat, a.lng] as [number, number]);
    if (coords.length === 1) {
      map.current.setView(coords[0], 13, { animate: true });
    } else {
      const bounds = L.latLngBounds(coords);
      map.current.fitBounds(bounds, { padding: [50, 50], animate: true, maxZoom: 14 });
    }
  }, []);

  useEffect(() => {
    if (!mapContainer.current || map.current) return;

    map.current = L.map(mapContainer.current, {
      center: [28.58, 77.20],
      zoom: 10,
      zoomControl: false,
      attributionControl: false,
    });

    L.tileLayer(
      "https://mt1.google.com/vt/lyrs=m&x={x}&y={y}&z={z}&scale=2",
      { maxZoom: 19, detectRetina: true }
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

    const assetSvg: Record<AssetType, string> = {
      solar: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M232,216H24l40.7-72H191.3Z" opacity="0.2"/><path d="M32,104a8,8,0,0,1,8-8H56a8,8,0,0,1,0,16H40A8,8,0,0,1,32,104ZM71.43,58.75A8,8,0,0,0,82.75,47.43L71.43,36.12A8,8,0,0,0,60.12,47.43ZM128,40a8,8,0,0,0,8-8V16a8,8,0,0,0-16,0V32A8,8,0,0,0,128,40Zm50.91,21.09a8,8,0,0,0,5.66-2.34l11.31-11.32a8,8,0,0,0-11.31-11.31L173.25,47.43a8,8,0,0,0,5.66,13.66ZM192,104a8,8,0,0,0,8,8h16a8,8,0,0,0,0-16H200A8,8,0,0,0,192,104ZM88,112a8,8,0,0,0,8-8,32,32,0,0,1,64,0,8,8,0,0,0,16,0,48,48,0,0,0-96,0A8,8,0,0,0,88,112ZM238.91,220a8,8,0,0,1-6.91,4H24a8,8,0,0,1-7-11.94l40.69-72a8,8,0,0,1,7-4.06H191.3a8,8,0,0,1,7,4.06l40.69,72A8,8,0,0,1,238.91,220Zm-52.27-68H162.27l3.48,16h29.93Zm-37.26,16-3.48-16H110.1l-3.48,16Zm-46.24,16-5.21,24h60.14l-5.21-24ZM60.32,168H90.25l3.48-16H69.36ZM37.71,208H81.55l5.22-24H51.28Zm180.58,0-13.57-24H169.23l5.22,24Z"/></svg>`,
      battery: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M216,80v96a16,16,0,0,1-16,16H32a16,16,0,0,1-16-16V80A16,16,0,0,1,32,64H200A16,16,0,0,1,216,80Z" opacity="0.2"/><path d="M200,56H32A24,24,0,0,0,8,80v96a24,24,0,0,0,24,24H200a24,24,0,0,0,24-24V80A24,24,0,0,0,200,56Zm8,120a8,8,0,0,1-8,8H32a8,8,0,0,1-8-8V80a8,8,0,0,1,8-8H200a8,8,0,0,1,8,8Zm-24-48a8,8,0,0,1-8,8H148.94l13.72,24a8,8,0,1,1-13.88,8L128,131.12,107.22,168a8,8,0,0,1-13.88-8l13.72-24H80a8,8,0,0,1,0-16h27.06L93.34,96a8,8,0,0,1,13.88-8L128,116.88,148.78,80a8,8,0,1,1,13.88,8L148.94,112H176A8,8,0,0,1,184,128Zm64-32v64a8,8,0,0,1-16,0V96a8,8,0,0,1,16,0Z"/></svg>`,
      "fleet-hub": `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M213.85,125.46l-112,120a8,8,0,0,1-13.69-7l14.66-73.33L45.19,143.49a8,8,0,0,1-3-13l112-120a8,8,0,0,1,13.69,7L153.18,90.9l57.63,21.61a8,8,0,0,1,3,13Z" opacity="0.2"/><path d="M215.79,118.17a8,8,0,0,0-5-5.66L153.18,90.9l14.66-73.33a8,8,0,0,0-13.69-7l-112,120a8,8,0,0,0,3,13l57.63,21.61L88.16,238.43a8,8,0,0,0,13.69,7l112-120A8,8,0,0,0,215.79,118.17Z"/></svg>`,
      wind: `<svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="currentColor" viewBox="0 0 256 256"><path d="M222.47,152.63A40,40,0,0,1,168,184H40a8,8,0,0,1,0-16H168a24,24,0,1,0-17.2-40.63,8,8,0,0,1-11.44-11.18A40,40,0,0,1,222.47,152.63ZM184,96a40,40,0,0,0-6.47-21.8,8,8,0,0,0-11.44,11.18A24,24,0,1,1,152,120H40a8,8,0,0,0,0,16H152A40,40,0,0,0,184,96Z" opacity="0.2"/><path d="M184,184a32,32,0,0,1-32,32c-13.7,0-26.95-8.93-31.5-21.22a8,8,0,0,1,15-5.56C138.13,196.09,146.28,200,152,200a16,16,0,0,0,0-32H40a8,8,0,0,1,0-16H152A32,32,0,0,1,184,184Zm-64-80A32,32,0,1,0,152,72c-13.7,0-26.95,8.93-31.5,21.22a8,8,0,0,0,15,5.56C138.13,91.91,146.28,88,152,88a16,16,0,0,1,0,32H40a8,8,0,0,0,0,16H152A32.06,32.06,0,0,0,120,104Zm88,0a40,40,0,0,0-40-40c-15.49,0-31.32,9.25-37.55,21.94a8,8,0,0,0,14.31,7.12C149.18,84.59,160.46,80,168,80a24,24,0,0,1,0,48H40a8,8,0,0,0,0,16H168A40,40,0,0,0,208,104Z"/></svg>`,
    };

    filteredAssets.forEach(asset => {
      const color = markerColor(asset.type);
      const svg = assetSvg[asset.type];
      const icon = L.divIcon({
        className: "fleet-marker-container",
        html: `<div class="fleet-vehicle-icon" style="border:2px solid ${color}; box-shadow: 0 0 8px 3px ${color}66; color: ${color};" data-testid="marker-asset-${asset.id}">${svg}</div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
      });

      const marker = L.marker([asset.lat, asset.lng], { icon }).addTo(map.current!);
      marker.on("mouseover", () => showTooltipForAsset(asset, marker));
      marker.on("mouseout", () => setTooltipData(null));
      markersRef.current.push(marker);
    });

    fitMapToAssets(filteredAssets);
  }, [assetFilter, clearMarkers, filteredAssets, showTooltipForAsset, fitMapToAssets]);

  const legendItems = [
    { label: "Solar Generation", color: markerColor("solar") },
    { label: "Wind Power", color: markerColor("wind") },
    { label: "Battery Storage", color: markerColor("battery") },
    { label: "EV Fleet Hubs", color: markerColor("fleet-hub") },
  ];

  return (
    <div className="space-y-4" data-testid="section-der-map">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold font-heading" data-testid="text-map-title">Geospatial Asset Distribution</h2>
          <p className="text-sm text-muted-foreground mt-1">Real-time location and status of all connected DERs.</p>
        </div>
      </div>
      <Card className="fleet-map-wrapper rounded-lg border overflow-visible relative" data-testid="section-der-map-card">
        <div className="absolute top-3 left-3 z-[1000]">
          <div className="rounded-lg border border-border bg-card/90 backdrop-blur-md px-4 py-3">
            <div className="text-xs font-heading font-semibold text-muted-foreground uppercase tracking-wider mb-2">Asset Types</div>
            <div className="space-y-1.5">
              {legendItems.map(item => (
                <div key={item.label} className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full" style={{ background: item.color }} />
                  <span className="text-xs font-heading text-foreground">{item.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
        <div ref={mapContainer} className="w-full h-full rounded-lg overflow-hidden" role="img" aria-label="DER asset map showing asset locations" />
        {tooltipData && <AssetMapTooltip data={tooltipData} />}
        <div className="absolute top-3 right-3 z-[1000]">
          <div className="tab-group tab-group-glass" role="tablist" aria-label="Filter assets by type">
            {ASSET_FILTER_LABELS.map(f => (
              <button
                key={f.id}
                role="tab"
                aria-selected={assetFilter === f.id}
                className={cn("tab-button", assetFilter === f.id && "active")}
                onClick={() => setAssetFilter(f.id)}
                data-testid={`button-map-filter-${f.id}`}
              >
                {f.label}
              </button>
            ))}
          </div>
        </div>
        <div className={cn(
          "absolute bottom-4 right-4 z-[1000] flex flex-col gap-0 rounded-xl overflow-hidden backdrop-blur-[20px]",
          "bg-[#152128]/80 border border-[#243038] shadow-[0_4px_16px_rgba(0,0,0,0.3),0_1px_4px_rgba(0,0,0,0.2)]"
        )}>
          <button
            className={cn("w-9 h-9 flex items-center justify-center transition-colors border-b", "text-[#E5EAED] hover:bg-[#243038] border-[#243038]")}
            onClick={() => map.current?.zoomIn()}
            data-testid="button-map-zoom-in"
          >
            <PhPlus className="w-4 h-4" weight="bold" />
          </button>
          <button
            className={cn("w-9 h-9 flex items-center justify-center transition-colors border-b", "text-[#E5EAED] hover:bg-[#243038] border-[#243038]")}
            onClick={() => map.current?.zoomOut()}
            data-testid="button-map-zoom-out"
          >
            <PhMinus className="w-4 h-4" weight="bold" />
          </button>
          <button
            className={cn("w-9 h-9 flex items-center justify-center transition-colors", "text-[#E5EAED] hover:bg-[#243038]")}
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
  );
}

function ConnectedAssetsList() {
  const sorted = useMemo(() => {
    return [...ASSETS].sort((a, b) => STATUS_PRIORITY[a.status] - STATUS_PRIORITY[b.status]);
  }, []);

  const displayAssets = sorted.slice(0, 4);

  return (
    <div data-testid="section-asset-list">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <h2 className="text-xl font-bold flex items-baseline gap-2 font-heading">
          Assets Requiring Attention
          <span className="text-sm text-muted-foreground font-heading font-normal">
            ({ASSETS.length})
          </span>
        </h2>
        <Link href="/discom/assets">
          <Button variant="outline" className="rounded-md gap-2" data-testid="button-all-assets">
            <Gauge className="w-4 h-4" weight="duotone" />
            All Assets
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      <div className="card-with-corners p-6">
        <div className="corner-accents" aria-hidden="true" />
        <div className="space-y-3">
          {displayAssets.map(asset => (
            <div
              key={asset.id}
              className="flex items-center justify-between gap-4 px-4 py-3 rounded-lg border border-border bg-muted/20 hover:bg-muted/40 transition-colors"
              data-testid={`asset-row-${asset.id}`}
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center shrink-0", assetIconBg(asset.type))}>
                  <AssetIcon type={asset.type} />
                </div>
                <div className="min-w-0">
                  <div className="text-sm font-semibold font-heading text-foreground truncate">{asset.name}</div>
                  <div className="text-muted-foreground font-heading mt-[2px] mb-[2px] text-[14px] font-medium">
                    ID: {asset.code} · {asset.capacityMW} MW
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-4 shrink-0">
                <div className="text-right">
                  <div className="text-xs text-muted-foreground font-heading uppercase tracking-wider font-medium">Output</div>
                  <div className={cn("text-sm font-bold font-display tabular-nums", outputColor(asset.currentOutputMW))}>
                    {asset.currentOutputMW} MW
                  </div>
                </div>
                <span className={cn("text-xs font-heading font-semibold px-2.5 py-1 rounded-full border", statusColor(asset.status))}>
                  {asset.status}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function DiscomDashboard() {
  usePageEnter();
  const [sourceId, setSourceId] = useState<string>("all");
  const [showSourceMenu, setShowSourceMenu] = useState(false);
  const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const gridFreq = useGridFrequency();

  const filters = {
    source_id: sourceId !== "all" ? sourceId : undefined,
    start_date: startDate,
    end_date: endDate
  };

  const { data: dashboardData, isLoading: dashboardLoading } = useDiscomDashboard('DISCOM001', filters);
  const { data: consumptionData, isLoading: consumptionLoading } = useDiscomConsumption('DISCOM001', filters);
  const { data: revenueData, isLoading: revenueLoading } = useDiscomRevenue('DISCOM001', filters);
  const { data: sources, isLoading: sourcesLoading } = useEnergySources();

  if (dashboardLoading || consumptionLoading || revenueLoading || sourcesLoading) {
    return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading dashboard data...</p></div>;
  }

  const consumptionByDate: Record<string, any> = {};
  (consumptionData || []).forEach(d => {
    const dateStr = format(new Date(d.date), "MMM dd");
    if (!consumptionByDate[dateStr]) consumptionByDate[dateStr] = { date: dateStr };
    const cpoKey = d.cpo_location?.name || `CPO ${d.cpo_location_id}`;
    consumptionByDate[dateStr][cpoKey] = (consumptionByDate[dateStr][cpoKey] || 0) + d.net_consumption;
  });
  const consumptionChartData = Object.values(consumptionByDate).sort((a, b) => {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });
  const cpoKeys = Array.from(
    new Set((consumptionData || []).map(d => d.cpo_location?.name || `CPO ${d.cpo_location_id}`))
  );
  const tremorColors = ["emerald", "cyan", "amber", "teal", "slate"];

  const revenueByDate: Record<string, any> = {};
  (revenueData || []).forEach(d => {
    const dateStr = format(new Date(d.date), "MMM dd");
    if (!revenueByDate[dateStr]) revenueByDate[dateStr] = { date: dateStr };
    const gridKey = d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`);
    revenueByDate[dateStr][gridKey] = (revenueByDate[dateStr][gridKey] || 0) + d.revenue;
  });
  const revenueChartData = Object.values(revenueByDate).sort((a, b) => {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });
  const revCpoKeys = Array.from(
    new Set((revenueData || []).map(d => d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`)))
  );

  const totalCapacity = 25.7;
  const currentLoad = 13.9;
  const todayRevenue = 4.82;
  const carbonOffset = 28.6;

  return (
    <div className="page-container space-y-6">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <h1 className="text-heading-2xl font-heading">Virtual Power Plant</h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Aggregate, optimize, and dispatch distributed energy resources.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0" data-testid="badge-live-datetime">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-heading text-foreground">
              {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <Lightning weight="duotone" className="w-4 h-4 text-eco-green-500" />
            <span className="text-sm font-heading tabular-nums text-eco-green-500 font-semibold" data-testid="text-grid-freq">
              {gridFreq.toFixed(3)} Hz
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4" data-testid="section-metric-cards">
        <SummaryStatCard
          label="Total Capacity"
          value={totalCapacity.toString()}
          suffix="MW"
          icon={<Lightning className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 2.4, periodLabel: "vs last hour" }}
          tooltip="Total generation capacity across all DER assets"
          testId="card-total-capacity"
        />
        <SummaryStatCard
          label="Current Load"
          value={currentLoad.toString()}
          suffix="MW"
          icon={<TrendUp className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: -3.1, periodLabel: "vs last hour" }}
          invertColor
          tooltip="Current power draw across the distribution network"
          testId="card-current-load"
        />
        <SummaryStatCard
          label="Today's Revenue"
          value={`₹${todayRevenue}`}
          suffix="L"
          icon={<CurrencyInr className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 6.3, periodLabel: "vs yesterday" }}
          tooltip="Total revenue earned today from energy dispatch and grid services"
          testId="card-today-revenue"
        />
        <SummaryStatCard
          label="Carbon Offset"
          value={carbonOffset.toString()}
          suffix="Tons"
          icon={<Leaf className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 10.7, periodLabel: "vs yesterday" }}
          tooltip="Total CO₂ emissions avoided through clean energy dispatch"
          testId="card-carbon-offset"
        />
      </div>

      <DERMapSection />

      <ConnectedAssetsList />

      <div className="space-y-6">
        <div className="flex items-center justify-between gap-4 flex-wrap">
          <h2 className="text-xl font-bold font-heading">Analytics</h2>
          <div className="flex items-center gap-3 flex-wrap">
            <div className="relative">
              <button
                className="flex items-center justify-between gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30 text-sm font-heading min-w-[160px]"
                onClick={() => setShowSourceMenu(v => !v)}
                data-testid="button-filter-source"
              >
                <span className="truncate">
                  {sourceId === 'all' ? 'All Sources' : (sources?.find(s => s.id === sourceId)?.name || sourceId)}
                </span>
                <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
              </button>
              {showSourceMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowSourceMenu(false)} />
                  <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" />
                      <button
                        className={cn('action-menu-item', sourceId === 'all' && 'bg-white/10')}
                        onClick={() => { setSourceId('all'); setShowSourceMenu(false); }}
                        data-testid="option-source-all"
                      >
                        All Sources
                      </button>
                      {sources?.map(s => (
                        <button
                          key={s.id}
                          className={cn('action-menu-item', sourceId === s.id && 'bg-white/10')}
                          onClick={() => { setSourceId(s.id); setShowSourceMenu(false); }}
                          data-testid={`option-source-${s.id}`}
                        >
                          {s.name}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
              <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
              <input
                type="date"
                value={startDate}
                onChange={e => { if (e.target.value) setStartDate(e.target.value); }}
                className="bg-transparent text-sm font-heading tabular-nums text-foreground outline-none border-none"
                data-testid="input-start-date"
              />
            </div>

            <span className="text-muted-foreground text-sm">to</span>

            <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
              <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
              <input
                type="date"
                value={endDate}
                onChange={e => { if (e.target.value) setEndDate(e.target.value); }}
                className="bg-transparent text-sm font-heading tabular-nums text-foreground outline-none border-none"
                data-testid="input-end-date"
              />
            </div>
          </div>
        </div>

        <div className="grid gap-6 md:grid-cols-2">
          <div className="card-with-corners p-6">
            <div className="corner-accents" aria-hidden="true" />
            <div className="mb-4">
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Historical Consumption</h3>
              <p className="text-sm text-muted-foreground mt-2">Net consumption trends across CPOs</p>
            </div>
            <div className="h-[300px]">
              <BarChart
                data={consumptionChartData}
                index="date"
                categories={cpoKeys}
                colors={tremorColors.slice(0, cpoKeys.length)}
                stack={true}
                showLegend={true}
                className="h-full"
                customTooltip={createChartTooltip((v) => `${v.toFixed(0)} kWh`, tremorColors.slice(0, cpoKeys.length))}
              />
            </div>
          </div>

          <div className="card-with-corners p-6">
            <div className="corner-accents" aria-hidden="true" />
            <div className="mb-4">
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Revenue Overview</h3>
              <p className="text-sm text-muted-foreground mt-2">Projected revenue from EV charging loads</p>
            </div>
            <div className="h-[300px]">
              <LineChart
                data={revenueChartData}
                index="date"
                categories={revCpoKeys}
                colors={tremorColors.slice(0, revCpoKeys.length)}
                showLegend={true}
                valueFormatter={(v) => `₹${v.toFixed(2)}`}
                className="h-full"
                customTooltip={createChartTooltip((v) => `₹${v.toFixed(2)}`, tremorColors.slice(0, revCpoKeys.length))}
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
