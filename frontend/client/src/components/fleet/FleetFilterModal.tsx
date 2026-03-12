import { useState, useCallback, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import {
  Faders as PhFaders,
  Check as PhCheck,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import type { Vehicle } from "@/shared/types";

export type BatteryStatus = "critical" | "low" | "healthy";
export type ServiceStatus = "up-to-date" | "due-soon" | "overdue";

export interface FleetFilters {
  manufacturers: string[];
  models: string[];
  batteryStatuses: BatteryStatus[];
  serviceStatuses: ServiceStatus[];
  socRange: [number, number];
}

export const DEFAULT_FILTERS: FleetFilters = {
  manufacturers: [],
  models: [],
  batteryStatuses: [],
  serviceStatuses: [],
  socRange: [0, 100],
};

export function hasActiveFilters(filters: FleetFilters): boolean {
  return (
    filters.manufacturers.length > 0 ||
    filters.models.length > 0 ||
    filters.batteryStatuses.length > 0 ||
    filters.serviceStatuses.length > 0 ||
    filters.socRange[0] > 0 ||
    filters.socRange[1] < 100
  );
}

function getVehicleBatteryStatus(v: Vehicle): BatteryStatus {
  if (v.currentSoc <= 20) return "critical";
  if (v.currentSoc <= 40) return "low";
  return "healthy";
}

export function getVehicleServiceStatus(v: Vehicle): ServiceStatus {
  const hash = String(v.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const daysSince = (hash * 7 + 3) % 120;
  if (v.status === "maintenance") return "overdue";
  if (daysSince > 90) return "due-soon";
  return "up-to-date";
}

export function applyFleetFilters(vehicles: Vehicle[], filters: FleetFilters): Vehicle[] {
  return vehicles.filter((v) => {
    if (filters.manufacturers.length > 0 && !filters.manufacturers.includes(v.make || "")) {
      return false;
    }
    if (filters.models.length > 0 && !filters.models.includes(v.model || "")) {
      return false;
    }
    if (filters.batteryStatuses.length > 0 && !filters.batteryStatuses.includes(getVehicleBatteryStatus(v))) {
      return false;
    }
    if (filters.serviceStatuses.length > 0 && !filters.serviceStatuses.includes(getVehicleServiceStatus(v))) {
      return false;
    }
    if (v.currentSoc < filters.socRange[0] || v.currentSoc > filters.socRange[1]) {
      return false;
    }
    return true;
  });
}

export function getActiveFilterPills(filters: FleetFilters): { key: string; label: string; field: keyof FleetFilters; value?: string }[] {
  const pills: { key: string; label: string; field: keyof FleetFilters; value?: string }[] = [];

  const statusLabels: Record<BatteryStatus, string> = { critical: "Critical", low: "Low", healthy: "Healthy" };
  filters.batteryStatuses.forEach((s) => {
    pills.push({ key: `status-${s}`, label: statusLabels[s], field: "batteryStatuses", value: s });
  });

  const serviceLabels: Record<ServiceStatus, string> = { "up-to-date": "Up to Date", "due-soon": "Due Soon", "overdue": "Overdue" };
  filters.serviceStatuses.forEach((s) => {
    pills.push({ key: `service-${s}`, label: serviceLabels[s], field: "serviceStatuses", value: s });
  });

  filters.manufacturers.forEach((m) => {
    pills.push({ key: `make-${m}`, label: m, field: "manufacturers", value: m });
  });

  filters.models.forEach((m) => {
    pills.push({ key: `model-${m}`, label: m, field: "models", value: m });
  });

  if (filters.socRange[0] > 0 || filters.socRange[1] < 100) {
    pills.push({ key: "soc-range", label: `${filters.socRange[0]}%–${filters.socRange[1]}%`, field: "socRange" });
  }

  return pills;
}

export function removeFilterPill(
  filters: FleetFilters,
  field: keyof FleetFilters,
  value?: string
): FleetFilters {
  const next = { ...filters };
  if (field === "manufacturers") {
    next.manufacturers = filters.manufacturers.filter((m) => m !== value);
  } else if (field === "models") {
    next.models = filters.models.filter((m) => m !== value);
  } else if (field === "batteryStatuses") {
    next.batteryStatuses = filters.batteryStatuses.filter((s) => s !== value);
  } else if (field === "serviceStatuses") {
    next.serviceStatuses = filters.serviceStatuses.filter((s) => s !== value);
  } else if (field === "socRange") {
    next.socRange = [0, 100];
  }
  return next;
}

interface ChecklistGroupProps {
  label: string;
  options: { value: string; count: number }[];
  selected: string[];
  onChange: (selected: string[]) => void;
}

function ChecklistGroup({ label, options, selected, onChange }: ChecklistGroupProps) {
  const toggle = (value: string) => {
    if (selected.includes(value)) {
      onChange(selected.filter((s) => s !== value));
    } else {
      onChange([...selected, value]);
    }
  };

  return (
    <div className="space-y-1">
      {options.map((opt) => {
        const isChecked = selected.includes(opt.value);
        return (
          <button
            key={opt.value}
            type="button"
            role="checkbox"
            aria-checked={isChecked}
            onClick={() => toggle(opt.value)}
            className={cn(
              "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
              isChecked
                ? "bg-eco-green-500/10 text-foreground"
                : "text-foreground hover:bg-muted/50"
            )}
            data-testid={`filter-${label.toLowerCase()}-${opt.value}`}
          >
            <div
              className={cn(
                "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                isChecked
                  ? "bg-eco-green-500 border-eco-green-500"
                  : "border-neutral-teal-700"
              )}
            >
              {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
            </div>
            <span className="flex-1 text-left">{opt.value}</span>
            <span className="font-display tabular-nums text-sm text-muted-foreground">{opt.count}</span>
          </button>
        );
      })}
    </div>
  );
}

interface RangeSliderProps {
  label: string;
  range: [number, number];
  onChange: (range: [number, number]) => void;
  min: number;
  max: number;
  unit: string;
}

function RangeSlider({ range, onChange, min, max, unit }: RangeSliderProps) {
  const handleMinChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.min(Number(e.target.value), range[1]);
    onChange([val, range[1]]);
  };

  const handleMaxChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = Math.max(Number(e.target.value), range[0]);
    onChange([range[0], val]);
  };

  const leftPercent = ((range[0] - min) / (max - min)) * 100;
  const rightPercent = ((range[1] - min) / (max - min)) * 100;

  return (
    <div>
      <div className="flex items-center justify-end mb-3">
        <span className="font-display tabular-nums text-base text-muted-foreground">
          {range[0]}{unit} — {range[1]}{unit}
        </span>
      </div>
      <div className="relative h-10 flex items-center">
        <div className="absolute w-full h-1 rounded-full bg-neutral-teal-800" />
        <div
          className="absolute h-1 rounded-full"
          style={{
            left: `${leftPercent}%`,
            right: `${100 - rightPercent}%`,
            background: "linear-gradient(90deg, #04eaaa, #10a6de)",
          }}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={range[0]}
          onChange={handleMinChange}
          className="range-thumb absolute w-full"
          data-testid="slider-soc-min"
          aria-label="Minimum battery level"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={range[0]}
        />
        <input
          type="range"
          min={min}
          max={max}
          value={range[1]}
          onChange={handleMaxChange}
          className="range-thumb absolute w-full"
          data-testid="slider-soc-max"
          aria-label="Maximum battery level"
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={range[1]}
        />
      </div>
    </div>
  );
}

const BATTERY_STATUS_OPTIONS: { value: BatteryStatus; label: string; color: string }[] = [
  { value: "critical", label: "Critical (≤ 20%)", color: "#ef4444" },
  { value: "low", label: "Low (21–40%)", color: "#f59e0b" },
  { value: "healthy", label: "Healthy (> 40%)", color: "#04eaaa" },
];

const SERVICE_STATUS_OPTIONS: { value: ServiceStatus; label: string; color: string }[] = [
  { value: "up-to-date", label: "Up to Date", color: "#04eaaa" },
  { value: "due-soon", label: "Due Soon", color: "#f59e0b" },
  { value: "overdue", label: "Overdue", color: "#ef4444" },
];

interface FleetFilterModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  vehicles: Vehicle[];
  filters: FleetFilters;
  onApply: (filters: FleetFilters) => void;
}

export function FleetFilterModal({
  open,
  onOpenChange,
  vehicles,
  filters,
  onApply,
}: FleetFilterModalProps) {
  const [draft, setDraft] = useState<FleetFilters>(filters);

  const resetToApplied = useCallback(() => {
    setDraft(filters);
  }, [filters]);

  const statusCounts = useMemo(() => {
    return {
      critical: vehicles.filter((v) => v.currentSoc <= 20).length,
      low: vehicles.filter((v) => v.currentSoc > 20 && v.currentSoc <= 40).length,
      healthy: vehicles.filter((v) => v.currentSoc > 40).length,
    };
  }, [vehicles]);

  const serviceCounts = useMemo(() => {
    const counts: Record<ServiceStatus, number> = { "up-to-date": 0, "due-soon": 0, "overdue": 0 };
    vehicles.forEach((v) => { counts[getVehicleServiceStatus(v)]++; });
    return counts;
  }, [vehicles]);

  const manufacturerOptions = useMemo(() => {
    const counts: Record<string, number> = {};
    vehicles.forEach((v) => {
      const make = v.make || "Unknown";
      counts[make] = (counts[make] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }, [vehicles]);

  const modelOptions = useMemo(() => {
    const relevantVehicles =
      draft.manufacturers.length > 0
        ? vehicles.filter((v) => draft.manufacturers.includes(v.make || ""))
        : vehicles;

    const counts: Record<string, number> = {};
    relevantVehicles.forEach((v) => {
      const model = v.model || "Unknown";
      counts[model] = (counts[model] || 0) + 1;
    });
    return Object.entries(counts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count }));
  }, [vehicles, draft.manufacturers]);

  const matchCount = useMemo(() => {
    return applyFleetFilters(vehicles, draft).length;
  }, [vehicles, draft]);

  const handleApply = () => {
    onApply(draft);
    onOpenChange(false);
  };

  const handleReset = () => {
    setDraft(DEFAULT_FILTERS);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (nextOpen) {
      resetToApplied();
    }
    onOpenChange(nextOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[640px] p-0 gap-0">
        <DialogHeader className="pl-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <PhFaders weight="duotone" className="w-5 h-5 text-eco-green-500" />
            Filter Vehicles
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-2">
            Narrow down the fleet list by charge status, manufacturer, model, or service.
          </DialogDescription>
        </DialogHeader>

        <div>
          <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
            <div className="pl-6 pr-4 py-4 flex items-start">
              <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Charge Status</span>
            </div>
            <div className="px-4 py-3">
              <div className="space-y-1">
                {BATTERY_STATUS_OPTIONS.map((opt) => {
                  const isChecked = draft.batteryStatuses.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          batteryStatuses: isChecked
                            ? prev.batteryStatuses.filter((s) => s !== opt.value)
                            : [...prev.batteryStatuses, opt.value],
                        }));
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                        isChecked
                          ? "bg-eco-green-500/10 text-foreground"
                          : "text-foreground hover:bg-muted/50"
                      )}
                      data-testid={`filter-status-${opt.value}`}
                    >
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                          isChecked
                            ? "bg-eco-green-500 border-eco-green-500"
                            : "border-neutral-teal-700"
                        )}
                      >
                        {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                      </div>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span className="flex-1 text-left">{opt.label}</span>
                      <span className="font-display tabular-nums text-sm text-muted-foreground">
                        {statusCounts[opt.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
            <div className="pl-6 pr-4 py-4 flex items-start">
              <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Service</span>
            </div>
            <div className="px-4 py-3">
              <div className="space-y-1">
                {SERVICE_STATUS_OPTIONS.map((opt) => {
                  const isChecked = draft.serviceStatuses.includes(opt.value);
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => {
                        setDraft((prev) => ({
                          ...prev,
                          serviceStatuses: isChecked
                            ? prev.serviceStatuses.filter((s) => s !== opt.value)
                            : [...prev.serviceStatuses, opt.value],
                        }));
                      }}
                      className={cn(
                        "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                        isChecked
                          ? "bg-eco-green-500/10 text-foreground"
                          : "text-foreground hover:bg-muted/50"
                      )}
                      data-testid={`filter-service-${opt.value}`}
                    >
                      <div
                        className={cn(
                          "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                          isChecked
                            ? "bg-eco-green-500 border-eco-green-500"
                            : "border-neutral-teal-700"
                        )}
                      >
                        {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                      </div>
                      <span
                        className="w-2 h-2 rounded-full shrink-0"
                        style={{ backgroundColor: opt.color }}
                      />
                      <span className="flex-1 text-left">{opt.label}</span>
                      <span className="font-display tabular-nums text-sm text-muted-foreground">
                        {serviceCounts[opt.value]}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
            <div className="pl-6 pr-4 py-4 flex items-start">
              <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Manufacturer</span>
            </div>
            <div className="px-4 py-3 max-h-[176px] overflow-y-auto scrollbar-thin">
              <ChecklistGroup
                label="Manufacturer"
                options={manufacturerOptions}
                selected={draft.manufacturers}
                onChange={(manufacturers) =>
                  setDraft((prev) => ({
                    ...prev,
                    manufacturers,
                    models: prev.models.filter((m) => {
                      const vehiclesOfModel = vehicles.filter((v) => v.model === m);
                      return (
                        manufacturers.length === 0 ||
                        vehiclesOfModel.some((v) => manufacturers.includes(v.make || ""))
                      );
                    }),
                  }))
                }
              />
            </div>
          </div>

          <div className="grid grid-cols-[160px_1fr]">
            <div className="pl-6 pr-4 py-4 flex items-start">
              <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Model</span>
            </div>
            <div className="px-4 py-3 max-h-[176px] overflow-y-auto scrollbar-thin">
              <ChecklistGroup
                label="Model"
                options={modelOptions}
                selected={draft.models}
                onChange={(models) => setDraft((prev) => ({ ...prev, models }))}
              />
            </div>
          </div>

          {/* Battery Health filter — hidden until battery health data is displayed in card/table views
          <div className="grid grid-cols-[160px_1fr]">
            <div className="pl-6 pr-4 py-4 flex items-start">
              <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Battery Health</span>
            </div>
            <div className="px-4 py-3">
              <RangeSlider
                label="Battery Health"
                range={draft.socRange}
                onChange={(socRange) => setDraft((prev) => ({ ...prev, socRange }))}
                min={0}
                max={100}
                unit="%"
              />
            </div>
          </div>
          */}
        </div>

        <div className="px-6 py-4 border-t border-neutral-teal-800/50 flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={handleReset}
            className="text-muted-foreground hover:text-foreground"
            data-testid="button-filter-reset"
          >
            Reset All
          </Button>
          <div className="flex items-center gap-3">
            <span className="text-base text-muted-foreground font-display tabular-nums">
              {matchCount} vehicle{matchCount !== 1 ? "s" : ""}
            </span>
            <Button
              size="sm"
              onClick={handleApply}
              className="font-semibold px-5"
              data-testid="button-filter-apply"
            >
              Apply
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}
