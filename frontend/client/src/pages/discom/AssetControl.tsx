import { useState, useEffect, useRef } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { ToggleSwitch } from "@/components/ui/toggle-switch";
import gsap from "gsap";
import {
  SolarPanel,
  BatteryCharging,
  Lightning,
  Wind,
  Sparkle,
  Robot,
  Hand,
  Warning,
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
  irradiance?: number;
  windSpeed?: number;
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
    irradiance: 820,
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
    soc: 54,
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
    windSpeed: 8.2,
  },
  {
    id: "DER-005",
    name: "Solar Farm Beta",
    code: "DER-005",
    status: "ACTIVE",
    capacityMW: 3.2,
    currentOutputMW: 2.8,
    efficiency: 96,
    outputSetpoint: 100,
    aiOptimized: true,
    type: "solar",
    irradiance: 910,
  },
  {
    id: "DER-006",
    name: "Grid Storage C2",
    code: "DER-006",
    status: "DISCHARGING",
    capacityMW: 4.0,
    currentOutputMW: 2.4,
    efficiency: 91,
    outputSetpoint: 75,
    aiOptimized: true,
    type: "battery",
    soc: 38,
  },
  {
    id: "DER-007",
    name: "Wind Cluster South",
    code: "DER-007",
    status: "ACTIVE",
    capacityMW: 6.0,
    currentOutputMW: 4.2,
    efficiency: 88,
    outputSetpoint: 100,
    aiOptimized: true,
    type: "wind",
    windSpeed: 18.6,
  },
  {
    id: "DER-008",
    name: "BluSmart Fleet Hub",
    code: "DER-008",
    status: "CHARGING",
    capacityMW: 2.0,
    currentOutputMW: -0.6,
    efficiency: 92,
    outputSetpoint: 85,
    aiOptimized: false,
    type: "fleet-hub",
    soc: 72,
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
      return "bg-amber-500/10 text-amber-500 border-amber-500/25";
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

function SoCProgressBar({ soc }: { soc: number }) {
  const barRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const waveContainerRef = useRef<HTMLDivElement>(null);

  const textColor = soc < 20 ? "text-red-500" : soc < 50 ? "text-amber-500" : "text-eco-green-500";
  const barGradient =
    soc < 20
      ? "linear-gradient(90deg, #b91c1c, #ef4444)"
      : soc < 50
        ? "linear-gradient(90deg, #b45309, #f59e0b)"
        : undefined;

  useEffect(() => {
    const bar = barRef.current;
    const shimmer = shimmerRef.current;
    const glow = glowRef.current;
    const waveContainer = waveContainerRef.current;

    if (!bar) return;

    gsap.fromTo(
      bar,
      { scaleX: 0 },
      { scaleX: 1, duration: 1.2, ease: "power3.out", transformOrigin: "left center" },
    );

    const shimmerDuration = 1.2;
    const shimmerPause = 1.6;

    if (soc < 100 && shimmer) {
      gsap.set(shimmer, { left: "-40%" });
      gsap.to(shimmer, {
        left: "140%",
        duration: shimmerDuration,
        delay: 1,
        repeat: -1,
        repeatDelay: shimmerPause,
        ease: "power2.inOut",
      });
    }

    if (soc < 100 && glow) {
      gsap.fromTo(
        glow,
        { opacity: 0.4 },
        { opacity: 1, duration: 1.2, repeat: -1, yoyo: true, ease: "sine.inOut", delay: 0.5 },
      );
    }

    if (soc < 100 && waveContainer) {
      gsap.set(waveContainer, { left: "-40%", opacity: 0 });
      gsap.to(waveContainer, {
        left: "140%",
        duration: shimmerDuration,
        delay: 1,
        repeat: -1,
        repeatDelay: shimmerPause,
        ease: "power2.inOut",
      });
      gsap.fromTo(
        waveContainer,
        { opacity: 0 },
        {
          keyframes: [
            { opacity: 0, duration: 0 },
            { opacity: 0.52, duration: shimmerDuration * 0.1 },
            { opacity: 0.52, duration: shimmerDuration * 0.75 },
            { opacity: 0, duration: shimmerDuration * 0.15 },
          ],
          delay: 1,
          repeat: -1,
          repeatDelay: shimmerPause,
          ease: "none",
        },
      );
    }

    return () => {
      gsap.killTweensOf(bar);
      if (shimmer) gsap.killTweensOf(shimmer);
      if (glow) gsap.killTweensOf(glow);
      if (waveContainer) gsap.killTweensOf(waveContainer);
    };
  }, [soc]);

  return (
    <div className="pt-3 pb-4 px-4 rounded-lg bg-muted/20 border border-border/30">
      <div className="flex items-center justify-between mb-[4px]">
        <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em]">State of Charge</span>
        <span className={cn("text-base font-bold font-display tabular-nums", textColor)}>{soc}%</span>
      </div>
      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
        {soc < 100 && (
          <div
            ref={glowRef}
            className={`absolute top-0 left-0 h-full rounded-full blur-sm ${barGradient ? '' : 'bg-gradient-primary'}`}
            style={{ width: `${soc}%`, opacity: 0.4, ...(barGradient ? { background: barGradient } : {}) }}
          />
        )}
        <div
          ref={barRef}
          className={`absolute top-0 left-0 h-full rounded-full overflow-hidden ${barGradient ? '' : 'bg-gradient-primary'}`}
          style={{ width: `${soc}%`, ...(barGradient ? { background: barGradient } : {}) }}
        >
          {soc < 100 && (
            <div
              ref={shimmerRef}
              className="absolute top-0 h-full w-[40%]"
              style={{
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.72), transparent)",
                left: "-40%",
              }}
            />
          )}
          {soc < 100 && (
            <div
              ref={waveContainerRef}
              className="absolute top-0 h-full pointer-events-none"
              style={{ width: "40%", left: "-40%", opacity: 0 }}
            >
              <svg width="100%" height="100%" viewBox="0 0 80 8" preserveAspectRatio="none" aria-hidden="true">
                <path
                  d="M0,4 Q5,0 10,4 Q15,8 20,4 Q25,0 30,4 Q35,8 40,4 Q45,0 50,4 Q55,8 60,4 Q65,0 70,4 Q75,8 80,4"
                  fill="none"
                  stroke="rgba(255, 255, 255, 1)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

function AssetCard({ asset, mode }: { asset: DERAsset; mode: ControlMode }) {
  const [enabled, setEnabled] = useState(true);
  const [setpoint, setSetpoint] = useState(asset.outputSetpoint);

  const isSliderDisabled = mode !== "manual";
  const isToggleDisabled = mode === "emergency";
  const isOff = !enabled && !isToggleDisabled;
  const effectiveSetpoint = mode === "emergency" || isOff ? 0 : setpoint;

  return (
    <div className={cn("card-with-corners p-5 transition-opacity", mode === "emergency" && "opacity-75")} data-testid={`card-asset-${asset.id}`}>
      <div className="corner-accents" aria-hidden="true" />

      <div>
        <div className="flex items-start justify-between mb-4">
          <div className="flex items-center gap-3">
            <div className={assetIconVariant(asset.type)}>
              <div className="status-icon-minimal">
                <AssetIcon type={asset.type} />
              </div>
            </div>
            <div>
              <h3 className={cn("text-sm font-semibold", isOff && "text-neutral-teal-400")}>{asset.name}</h3>
              <p className={cn("text-sm mt-0.5", isOff ? "text-neutral-teal-400" : "text-neutral-teal-300")}>{asset.code}</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className={cn(
              "px-2.5 py-1 rounded-md text-xs font-semibold font-heading tracking-[0.02em] border",
              isOff
                ? "bg-neutral-teal-800/50 text-neutral-teal-400 border-neutral-teal-800"
                : mode === "emergency"
                  ? "bg-red-500/10 text-red-500 border-red-500/25"
                  : statusColor(asset.status)
            )}>
              {isOff ? "OFFLINE" : mode === "emergency" ? "STOPPED" : asset.status}
            </span>
            <ToggleSwitch
              enabled={mode === "emergency" ? false : enabled}
              onChange={setEnabled}
              data-testid={`toggle-asset-${asset.id}`}
              aria-label={`Toggle ${asset.name}`}
              className={isToggleDisabled ? "opacity-40 pointer-events-none" : ""}
            />
          </div>
        </div>

        <div className="grid grid-cols-3 gap-2 mb-4">
          <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
            <p className="status-label mb-1">Capacity</p>
            <p className={cn("text-lg font-bold font-display tabular-nums", isOff ? "text-neutral-teal-400" : "text-foreground")}>{asset.capacityMW} <span className={cn("text-xs font-heading font-normal", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>MW</span></p>
          </div>
          <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
            <p className="status-label mb-1">Current Output</p>
            <p className={cn("text-lg font-bold font-display tabular-nums", isOff ? "text-neutral-teal-400" : mode === "emergency" ? "text-red-500" : asset.currentOutputMW < 0 ? "text-eco-blue-500" : "text-eco-green-500")}>
              {isOff ? "0.0" : mode === "emergency" ? "0.0" : asset.currentOutputMW} <span className={cn("text-xs font-heading font-normal", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>MW</span>
            </p>
          </div>
          <div className="p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20 text-center">
            <p className="status-label mb-1">Efficiency</p>
            <p className={cn("text-lg font-bold font-display tabular-nums", isOff ? "text-neutral-teal-400" : "text-foreground")}>{isOff ? "—" : mode === "emergency" ? "—" : `${asset.efficiency}%`}</p>
          </div>
        </div>

        <div className={cn("p-4 rounded-lg border border-border/30", isOff ? "bg-muted/5" : isSliderDisabled ? "bg-muted/10" : "bg-muted/20")}>
          <div className="flex items-center justify-between mb-[4px]">
            <span className={cn("text-sm font-semibold tracking-[0.02em]", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>Output Setpoint</span>
            <span className={cn("text-base font-bold font-display tabular-nums", isOff && "text-neutral-teal-400")}>{effectiveSetpoint}%</span>
          </div>
          <input
            type="range"
            min={0}
            max={100}
            value={effectiveSetpoint}
            onChange={(e) => setSetpoint(Number(e.target.value))}
            className={cn("stepper-range-slider w-full", (isSliderDisabled || isOff) && "opacity-50 pointer-events-none")}
            style={{ "--slider-fill": `${effectiveSetpoint}%` } as React.CSSProperties}
            disabled={isSliderDisabled || isOff}
            data-testid={`slider-setpoint-${asset.id}`}
          />
          <div className={cn("flex items-center justify-between text-xs mt-[12px]", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>
            <span className="text-[14px] font-medium">0% (Curtail)</span>
            <span className="text-[14px] font-medium">100% (Max)</span>
          </div>
        </div>

        {asset.soc !== undefined && (
          <div className="mt-3">
            <SoCProgressBar soc={isOff ? 0 : mode === "emergency" ? 0 : asset.soc} />
          </div>
        )}

        {asset.type === "solar" && asset.irradiance !== undefined && (
          <div className={cn("mt-3 pt-3 pb-4 px-4 rounded-lg border border-dashed border-border/40", isOff ? "bg-transparent" : "bg-transparent")}>
            <div className="flex items-center gap-1.5 mb-2">
              <SolarPanel className={cn("w-3.5 h-3.5", isOff ? "text-neutral-teal-400" : "text-amber-500/60")} weight="duotone" />
              <span className={cn("text-xs uppercase tracking-wider font-heading", isOff ? "text-neutral-teal-400" : "text-muted-foreground/60")}>Environmental</span>
            </div>
            <div className="flex items-center justify-between mb-[4px]">
              <span className={cn("text-sm font-semibold tracking-[0.02em]", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>Solar Irradiance</span>
              <span className={cn("text-base font-bold font-display tabular-nums", isOff ? "text-neutral-teal-400" : "text-foreground")}>{isOff ? 0 : asset.irradiance} W/m²</span>
            </div>
            <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className={cn("absolute top-0 left-0 h-full rounded-full transition-all", isOff ? "bg-neutral-teal-700" : (asset.irradiance / 1000) > 0.7 ? "bg-amber-500/50" : (asset.irradiance / 1000) > 0.4 ? "bg-amber-500/30" : "bg-amber-500/15")}
                style={{ width: `${isOff ? 0 : Math.min((asset.irradiance / 1000) * 100, 100)}%` }}
              />
            </div>
            <span className={cn("mt-1 block text-[14px] font-medium", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>Peak ~1,000 W/m²</span>
          </div>
        )}

        {asset.type === "wind" && asset.windSpeed !== undefined && (
          <div className={cn("mt-3 pt-3 pb-4 px-4 rounded-lg border border-dashed border-border/40", isOff ? "bg-transparent" : "bg-transparent")}>
            <div className="flex items-center gap-1.5 mb-2">
              <Wind className={cn("w-3.5 h-3.5", isOff ? "text-neutral-teal-400" : "text-eco-blue-500/60")} weight="duotone" />
              <span className={cn("text-xs uppercase tracking-wider font-heading", isOff ? "text-neutral-teal-400" : "text-muted-foreground/60")}>Environmental</span>
            </div>
            <div className="flex items-center justify-between mb-[4px]">
              <span className={cn("text-sm font-semibold tracking-[0.02em]", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>Wind Speed</span>
              <span className={cn("text-base font-bold font-display tabular-nums", isOff ? "text-neutral-teal-400" : "text-foreground")}>{isOff ? 0 : asset.windSpeed} km/h</span>
            </div>
            <div className="relative h-1.5 bg-white/5 rounded-full overflow-hidden">
              <div
                className={cn("absolute top-0 left-0 h-full rounded-full transition-all", isOff ? "bg-neutral-teal-700" : asset.windSpeed > 15 ? "bg-eco-blue-500/50" : asset.windSpeed > 8 ? "bg-eco-blue-500/30" : "bg-eco-blue-500/15")}
                style={{ width: `${isOff ? 0 : Math.min((asset.windSpeed / 25) * 100, 100)}%` }}
              />
            </div>
            <span className={cn("mt-1 block text-[14px] font-medium", isOff ? "text-neutral-teal-400" : "text-muted-foreground")}>Optimal: 12–25 km/h</span>
          </div>
        )}

        {mode === "auto" && !isOff && (
          <div className="mt-3 flex items-center gap-1.5">
            <Sparkle className="w-3.5 h-3.5 text-eco-green-500 shrink-0" weight="duotone" />
            <span className="text-[#a8b8c2] tracking-wide text-[14px] font-medium">AI Optimization Active: setpoint managed automatically</span>
          </div>
        )}

        {mode === "emergency" && (
          <div className="mt-3 p-2.5 rounded-lg bg-red-500/5 border border-red-500/20 flex items-center gap-2">
            <Warning className="w-3.5 h-3.5 text-red-500 flex-shrink-0" weight="duotone" />
            <span className="text-xs text-red-400 font-heading">Emergency Stop — all output curtailed to 0%</span>
          </div>
        )}
      </div>
    </div>
  );
}

export default function AssetControl() {
  usePageEnter();
  const [mode, setMode] = useState<ControlMode>("auto");

  return (
    <div className="page-container space-y-6">
      <div className="mb-2">
        <h1 className="text-heading-2xl font-heading">Asset Control Center</h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Granular management of distributed energy resources.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-md border border-border bg-muted/30" data-testid="badge-discom-context">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-eco-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-eco-green-500" />
          </span>
          <span className="text-sm font-heading text-foreground">Karnataka DISCOM (BESCOM)</span>
        </div>

        <div className="tab-group">
          <button
            className={cn("tab-button", mode === "auto" && "active")}
            onClick={() => setMode("auto")}
            data-testid="tab-auto-optimized"
          >
            <span className="inline-flex items-center gap-1">
              <Robot className="w-4 h-4" weight="duotone" />
              Auto-Optimized
            </span>
          </button>
          <button
            className={cn("tab-button", mode === "manual" && "active")}
            onClick={() => setMode("manual")}
            data-testid="tab-manual-override"
          >
            <span className="inline-flex items-center gap-1">
              <Hand className="w-4 h-4" weight="duotone" />
              Manual Override
            </span>
          </button>
          <button
            className={cn("tab-button", mode === "emergency" && "active")}
            onClick={() => setMode("emergency")}
            data-testid="tab-emergency-stop"
          >
            <span className="inline-flex items-center gap-1">
              <Warning className="w-4 h-4" weight="duotone" />
              Emergency Stop
            </span>
          </button>
        </div>
      </div>

      {mode === "manual" && (
        <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 flex items-center gap-2">
          <Hand className="w-4 h-4 text-amber-500 flex-shrink-0" weight="duotone" />
          <span className="text-sm text-muted-foreground font-heading">Manual Override — you have direct control over asset setpoints</span>
        </div>
      )}

      {mode === "emergency" && (
        <div className="p-3 rounded-lg bg-red-500/5 border border-red-500/20 flex items-center gap-2">
          <Warning className="w-4 h-4 text-red-500 flex-shrink-0" weight="duotone" />
          <span className="text-sm text-red-400 font-heading">Emergency Stop Active — all assets curtailed to 0% output</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {ASSETS.map((asset) => (
          <AssetCard key={asset.id} asset={asset} mode={mode} />
        ))}
      </div>
    </div>
  );
}
