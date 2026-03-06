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

export interface FleetFilters {
  manufacturers: string[];
  models: string[];
  socRange: [number, number];
}

export const DEFAULT_FILTERS: FleetFilters = {
  manufacturers: [],
  models: [],
  socRange: [0, 100],
};

export function hasActiveFilters(filters: FleetFilters): boolean {
  return (
    filters.manufacturers.length > 0 ||
    filters.models.length > 0 ||
    filters.socRange[0] > 0 ||
    filters.socRange[1] < 100
  );
}

export function applyFleetFilters(vehicles: Vehicle[], filters: FleetFilters): Vehicle[] {
  return vehicles.filter((v) => {
    if (filters.manufacturers.length > 0 && !filters.manufacturers.includes(v.make || "")) {
      return false;
    }
    if (filters.models.length > 0 && !filters.models.includes(v.model || "")) {
      return false;
    }
    if (v.currentSoc < filters.socRange[0] || v.currentSoc > filters.socRange[1]) {
      return false;
    }
    return true;
  });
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
    <div>
      <h4 className="text-sm font-semibold text-foreground mb-3 tracking-[0.02em]">{label}</h4>
      <div className="space-y-1">
        {options.map((opt) => {
          const isChecked = selected.includes(opt.value);
          return (
            <button
              key={opt.value}
              type="button"
              onClick={() => toggle(opt.value)}
              className={cn(
                "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                isChecked
                  ? "bg-eco-green-500/10 text-foreground"
                  : "text-muted-foreground hover:bg-muted/50 hover:text-foreground"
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
              <span className="font-display tabular-nums text-xs text-muted-foreground">{opt.count}</span>
            </button>
          );
        })}
      </div>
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

function RangeSlider({ label, range, onChange, min, max, unit }: RangeSliderProps) {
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
      <div className="flex items-center justify-between mb-3">
        <h4 className="text-sm font-semibold text-foreground tracking-[0.02em]">{label}</h4>
        <span className="font-display tabular-nums text-sm text-muted-foreground">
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
        />
        <input
          type="range"
          min={min}
          max={max}
          value={range[1]}
          onChange={handleMaxChange}
          className="range-thumb absolute w-full"
          data-testid="slider-soc-max"
        />
      </div>
    </div>
  );
}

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
      <DialogContent className="sm:max-w-[440px] bg-card border-neutral-teal-800 p-0 gap-0">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
          <DialogTitle className="flex items-center gap-2 text-base font-semibold">
            <PhFaders weight="duotone" className="w-5 h-5 text-eco-green-500" />
            Filter Vehicles
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-1">
            Narrow down the fleet list by manufacturer, model, or battery level.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-5 space-y-6 max-h-[60vh] overflow-y-auto">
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

          <ChecklistGroup
            label="Model"
            options={modelOptions}
            selected={draft.models}
            onChange={(models) => setDraft((prev) => ({ ...prev, models }))}
          />

          <RangeSlider
            label="Battery Level"
            range={draft.socRange}
            onChange={(socRange) => setDraft((prev) => ({ ...prev, socRange }))}
            min={0}
            max={100}
            unit="%"
          />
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
            <span className="text-xs text-muted-foreground font-display tabular-nums">
              {matchCount} vehicle{matchCount !== 1 ? "s" : ""}
            </span>
            <Button
              size="sm"
              onClick={handleApply}
              className="bg-eco-green-500 hover:bg-eco-green-500/90 text-neutral-teal-950 font-semibold px-5"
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
