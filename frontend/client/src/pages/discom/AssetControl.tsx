import { useState } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import {
  SolarPanel,
  BatteryCharging,
  Lightning,
  Wind,
  Info,
  Wrench,
} from "@phosphor-icons/react";

type AssetStatus = "ACTIVE" | "CHARGING" | "DISCHARGING" | "LOW WIND";

interface DERAsset {
  id: string;
  name: string;
  code: string;
  status: AssetStatus;
  capacityMW: number;
  currentOutputMW: number;
  efficiency: number;
  outputSetpoint: number;
  aiOptimized: boolean;
  type: "solar" | "battery" | "fleet-hub" | "wind";
  soc?: number;
}

const ASSETS: DERAsset[] = [
  {
    id: "DER-001",
    name: "Solar Farm Alpha",
    code: "DER-001",
    status: "ACTIVE",
    capacityMW: 2.5,
    currentOutputMW: 2.1,
    efficiency: 94,
    outputSetpoint: 100,
    aiOptimized: true,
    type: "solar",
  },
  {
    id: "DER-002",
    name: "Grid Storage B1",
    code: "DER-002",
    status: "CHARGING",
    capacityMW: 5,
    currentOutputMW: -1.2,
    efficiency: 94,
    outputSetpoint: 80,
    aiOptimized: true,
    type: "battery",
    soc: 65,
  },
  {
    id: "DER-003",
    name: "Zypp Fleet Hub",
    code: "DER-003",
    status: "DISCHARGING",
    capacityMW: 1.2,
    currentOutputMW: 0.8,
    efficiency: 94,
    outputSetpoint: 90,
    aiOptimized: false,
    type: "fleet-hub",
  },
  {
    id: "DER-004",
    name: "Wind Turbine X",
    code: "DER-004",
    status: "LOW WIND",
    capacityMW: 1.8,
    currentOutputMW: 0.4,
    efficiency: 94,
    outputSetpoint: 100,
    aiOptimized: false,
    type: "wind",
  },
];

type ControlMode = "auto" | "manual" | "emergency";

function statusColor(status: AssetStatus) {
  switch (status) {
    case "ACTIVE":
      return "bg-eco-green-500/10 text-eco-green-500 border-eco-green-500/25";
    case "CHARGING":
      return "bg-eco-blue-500/10 text-eco-blue-500 border-eco-blue-500/25";
    case "DISCHARGING":
      return "bg-eco-blue-500/10 text-eco-blue-500 border-eco-blue-500/25";
    case "LOW WIND":
      return "bg-red-500/10 text-red-500 border-red-500/25";
    default:
      return "bg-slate-500/10 text-slate-400 border-slate-500/25";
  }
}

function assetIconVariant(type: DERAsset["type"]): string {
  switch (type) {
    case "solar":
      return "variant-warning";
    case "battery":
      return "variant-neutral";
    case "fleet-hub":
      return "variant-success";
    case "wind":
      return "variant-neutral";
  }
}

function AssetIcon({ type }: { type: DERAsset["type"] }) {
  switch (type) {
    case "solar":
      return <SolarPanel className="w-5 h-5" weight="duotone" />;
    case "battery":
      return <BatteryCharging className="w-5 h-5" weight="duotone" />;
    case "fleet-hub":
      return <Lightning className="w-5 h-5" weight="duotone" />;
    case "wind":
      return <Wind className="w-5 h-5" weight="duotone" />;
  }
}

function AssetCard({ asset }: { asset: DERAsset }) {
  const [enabled, setEnabled] = useState(true);
  const [setpoint, setSetpoint] = useState(asset.outputSetpoint);

  return (
    <div className="card-with-corners p-5" data-testid={`card-asset-${asset.id}`}>
      <div className="corner-accents" aria-hidden="true" />

      <div className="flex items-start justify-between mb-4">
        <div className="flex items-center gap-3">
          <div className={assetIconVariant(asset.type)}>
            <div className="status-icon-minimal">
              <AssetIcon type={asset.type} />
            </div>
          </div>
          <div>
            <h3 className="text-sm font-semibold font-heading text-foreground">{asset.name}</h3>
            <p className="text-xs text-muted-foreground font-display tabular-nums">{asset.code}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span className={cn("px-2.5 py-1 rounded-md text-xs font-semibold font-heading tracking-[0.02em] border", statusColor(asset.status))}>
            {asset.status}
          </span>
          <button
            onClick={() => setEnabled(!enabled)}
            className={cn(
              "relative w-10 h-[22px] rounded-full transition-colors",
              enabled ? "bg-eco-blue-500" : "bg-neutral-teal-700"
            )}
            data-testid={`toggle-asset-${asset.id}`}
            aria-label={`Toggle ${asset.name}`}
          >
            <span className={cn(
              "absolute top-[3px] w-4 h-4 rounded-full bg-white transition-transform",
              enabled ? "left-[22px]" : "left-[3px]"
            )} />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-2 mb-4">
        <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-heading mb-1">Capacity</p>
          <p className="text-sm font-bold font-display tabular-nums text-foreground">{asset.capacityMW} <span className="text-xs text-muted-foreground font-heading">MW</span></p>
        </div>
        <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-heading mb-1">Current Output</p>
          <p className={cn("text-sm font-bold font-display tabular-nums", asset.currentOutputMW < 0 ? "text-eco-blue-500" : "text-eco-green-500")}>
            {asset.currentOutputMW} <span className="text-xs text-muted-foreground font-heading">MW</span>
          </p>
        </div>
        <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
          <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-heading mb-1">Efficiency</p>
          <p className="text-sm font-bold font-display tabular-nums text-foreground">{asset.efficiency}%</p>
        </div>
      </div>

      <div className="mb-1">
        <div className="flex items-center justify-between mb-2">
          <div className="flex items-center gap-1.5">
            <Wrench className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
            <span className="text-sm text-muted-foreground font-heading">Output Setpoint</span>
          </div>
          <span className={cn("text-sm font-bold font-display tabular-nums", setpoint < 50 ? "text-red-500" : "text-eco-green-500")}>{setpoint}%</span>
        </div>
        <div className="relative">
          <input
            type="range"
            min={0}
            max={100}
            value={setpoint}
            onChange={(e) => setSetpoint(Number(e.target.value))}
            className="stepper-range-slider w-full"
            style={{ "--slider-fill": `${setpoint}%` } as React.CSSProperties}
            data-testid={`slider-setpoint-${asset.id}`}
          />
          <div className="flex items-center justify-between mt-1">
            <span className="text-[10px] text-muted-foreground font-heading">0% (Curtail)</span>
            <span className="text-[10px] text-muted-foreground font-heading">50%</span>
            <span className="text-[10px] text-muted-foreground font-heading">100% (Max)</span>
          </div>
        </div>
      </div>

      {asset.soc !== undefined && (
        <div className="mt-3 p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
          <div className="flex items-center justify-between mb-1.5">
            <div className="flex items-center gap-1.5">
              <BatteryCharging className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
              <span className="text-xs text-muted-foreground font-heading">State of Charge</span>
            </div>
            <span className="text-xs font-bold font-display tabular-nums text-eco-green-500">{asset.soc}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-neutral-teal-800 overflow-hidden">
            <div
              className="h-full rounded-full bg-eco-green-500 transition-all"
              style={{ width: `${asset.soc}%` }}
            />
          </div>
        </div>
      )}

      {asset.aiOptimized && (
        <div className="mt-3 p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 flex items-center gap-2">
          <Info className="w-3.5 h-3.5 text-eco-blue-500 flex-shrink-0" weight="duotone" />
          <span className="text-xs text-muted-foreground font-heading">AI Optimization Active: Setpoint managed automatically</span>
        </div>
      )}
    </div>
  );
}

export default function AssetControl() {
  usePageEnter();
  const [mode, setMode] = useState<ControlMode>("auto");

  return (
    <div className="page-container space-y-6">
      <div className="card-with-corners p-4" data-testid="banner-simulation-context">
        <div className="corner-accents" aria-hidden="true" />
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-lg bg-eco-green-500/10 border border-eco-green-500/25 flex items-center justify-center">
              <Lightning className="w-5 h-5 text-eco-green-500" weight="duotone" />
            </div>
            <div>
              <p className="text-[10px] uppercase tracking-wider text-muted-foreground font-heading">Current Simulation Context</p>
              <p className="text-sm font-semibold font-heading text-foreground">Karnataka DISCOM (BESCOM)</p>
            </div>
          </div>
          <span className="px-2.5 py-1 rounded-md text-xs font-semibold font-heading tracking-[0.02em] bg-eco-green-500/10 text-eco-green-500 border border-eco-green-500/25">
            Live Data Stream
          </span>
        </div>
      </div>

      <div className="mb-2">
        <h1 className="text-heading-2xl font-heading">Asset Control Center</h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Granular management of distributed energy resources.
        </p>
      </div>

      <div className="flex items-center gap-1">
        <button
          className={cn("tab-button flex items-center gap-1", mode === "auto" && "active")}
          onClick={() => setMode("auto")}
          data-testid="tab-auto-optimized"
        >
          Auto-Optimized
        </button>
        <button
          className={cn("tab-button flex items-center gap-1", mode === "manual" && "active")}
          onClick={() => setMode("manual")}
          data-testid="tab-manual-override"
        >
          Manual Override
        </button>
        <button
          className={cn("tab-button flex items-center gap-1", mode === "emergency" && "active")}
          onClick={() => setMode("emergency")}
          data-testid="tab-emergency-stop"
        >
          Emergency Stop
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ASSETS.map((asset) => (
          <AssetCard key={asset.id} asset={asset} />
        ))}
      </div>
    </div>
  );
}
