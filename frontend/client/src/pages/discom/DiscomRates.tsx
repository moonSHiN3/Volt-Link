import { useState } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarBlank,
  Fire,
  Leaf,
  Lightning,
  Clock,
  Plus,
  Warning,
  SolarPanel,
  Wind as WindIcon,
  Drop,
  Sliders,
  ArrowsOutSimple,
  Minus,
} from "@phosphor-icons/react";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";

interface EnergySource {
  id: string;
  name: string;
  type: "non-renewable" | "renewable";
  icon: "coal" | "solar" | "wind" | "hydro";
  baseRate: number;
  peakRate: number;
  peakStart: string;
  peakEnd: string;
}

const INITIAL_SOURCES: EnergySource[] = [
  { id: "coal", name: "Coal", type: "non-renewable", icon: "coal", baseRate: 6.50, peakRate: 8.50, peakStart: "18:00", peakEnd: "22:00" },
  { id: "solar", name: "Solar", type: "renewable", icon: "solar", baseRate: 4.80, peakRate: 6.20, peakStart: "14:00", peakEnd: "17:00" },
  { id: "wind", name: "Wind", type: "renewable", icon: "wind", baseRate: 4.60, peakRate: 5.80, peakStart: "18:00", peakEnd: "22:00" },
  { id: "hydro", name: "Hydro", type: "renewable", icon: "hydro", baseRate: 5.20, peakRate: 7.00, peakStart: "18:00", peakEnd: "22:00" },
];

const ICON_MAP = {
  coal: { icon: Fire, bg: "bg-slate-500/10", text: "text-slate-400" },
  solar: { icon: SolarPanel, bg: "bg-eco-green-500/10", text: "text-eco-green-500" },
  wind: { icon: WindIcon, bg: "bg-cyan-500/10", text: "text-cyan-500" },
  hydro: { icon: Drop, bg: "bg-teal-500/10", text: "text-teal-500" },
};

const AVAILABLE_SOURCES = [
  { value: "nuclear", label: "Nuclear", type: "non-renewable" as const, icon: "coal" as const },
  { value: "biomass", label: "Biomass", type: "renewable" as const, icon: "solar" as const },
  { value: "geothermal", label: "Geothermal", type: "renewable" as const, icon: "hydro" as const },
  { value: "natural-gas", label: "Natural Gas", type: "non-renewable" as const, icon: "coal" as const },
];

interface Guardrails {
  marginMin: number;
  marginMax: number;
  acMultiplierMin: number;
  acMultiplierMax: number;
  dcMultiplierMin: number;
  dcMultiplierMax: number;
  fleetDiscountMax: number;
}

const INITIAL_GUARDRAILS: Guardrails = {
  marginMin: 20,
  marginMax: 50,
  acMultiplierMin: 0.8,
  acMultiplierMax: 1.5,
  dcMultiplierMin: 1.2,
  dcMultiplierMax: 2.0,
  fleetDiscountMax: 25,
};

function InlineNumberField({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  unit = "₹",
  disabled,
  fieldId,
}: {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  disabled?: boolean;
  fieldId: string;
}) {
  const fmt = (v: number) => (step < 1 ? v.toFixed(2) : String(v));
  const decrement = () => onChange(Math.max(min, Number((value - step).toFixed(2))));
  const increment = () => onChange(Math.min(max, Number((value + step).toFixed(2))));

  return (
    <div className={cn("p-4 rounded-lg bg-muted/20 border border-border/30", disabled && "opacity-50 pointer-events-none")}>
      <div className="flex items-center justify-between">
        <span id={`label-${fieldId}`} className="text-sm font-semibold text-muted-foreground font-heading tracking-[0.02em]">{label}</span>
        <div className="flex items-center gap-2" role="group" aria-labelledby={`label-${fieldId}`}>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={decrement}
            disabled={value <= min}
            className="h-8 w-8 p-0"
            aria-label={`Decrease ${label}`}
            data-testid={`button-decrement-${fieldId}`}
          >
            <Minus className="w-3.5 h-3.5" weight="bold" />
          </Button>
          <div className="min-w-[70px] text-center px-2 py-1.5 rounded-md bg-neutral-teal-800 border border-border/40" aria-live="polite">
            <span className="text-sm font-bold font-display tabular-nums text-foreground">
              {unit === "₹" ? `₹${fmt(value)}` : `${fmt(value)}${unit}`}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={increment}
            disabled={value >= max}
            className="h-8 w-8 p-0"
            aria-label={`Increase ${label}`}
            data-testid={`button-increment-${fieldId}`}
          >
            <Plus className="w-3.5 h-3.5" weight="bold" />
          </Button>
        </div>
      </div>
    </div>
  );
}

export default function DiscomRates() {
  usePageEnter();
  const { toast } = useToast();

  const [sources, setSources] = useState<EnergySource[]>(INITIAL_SOURCES);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSourceType, setNewSourceType] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [guardrails, setGuardrails] = useState<Guardrails>(INITIAL_GUARDRAILS);

  const todayStr = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const updateSource = (id: string, field: keyof EnergySource, value: number | string) => {
    setSources((prev) => prev.map((s) => (s.id === id ? { ...s, [field]: value } : s)));
  };

  const updateGuardrail = (key: keyof Guardrails, value: number) => {
    setGuardrails((prev) => ({ ...prev, [key]: value }));
  };

  const handleAddSource = () => {
    const template = AVAILABLE_SOURCES.find((s) => s.value === newSourceType);
    if (!template) return;
    const newSrc: EnergySource = {
      id: template.value,
      name: template.label,
      type: template.type,
      icon: template.icon,
      baseRate: 5.00,
      peakRate: 7.00,
      peakStart: "18:00",
      peakEnd: "22:00",
    };
    setSources((prev) => [...prev, newSrc]);
    toast({ variant: "success", title: "Source Added", description: `${template.label} added as a new energy source.` });
    setIsAddOpen(false);
    setNewSourceType("");
  };

  const handleApplyAll = async () => {
    if (guardrails.marginMin >= guardrails.marginMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "Margin min must be less than margin max." });
      return;
    }
    if (guardrails.acMultiplierMin >= guardrails.acMultiplierMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "AC multiplier min must be less than max." });
      return;
    }
    if (guardrails.dcMultiplierMin >= guardrails.dcMultiplierMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "DC multiplier min must be less than max." });
      return;
    }
    setIsSaving(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsSaving(false);
    toast({ variant: "success", title: "Rates Published", description: "All tariff rates and guardrails have been published to CPOs." });
  };

  const existingIds = sources.map((s) => s.id);
  const addableSources = AVAILABLE_SOURCES.filter((s) => !existingIds.includes(s.value));

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
          Rate Configuration
        </h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Configure base and peak tariffs per energy source for CPO consumption
        </p>
      </div>

      <div className="flex items-center justify-between gap-3 mb-6">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-md border border-border bg-muted/30" data-testid="badge-discom-context">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-eco-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-eco-green-500" />
          </span>
          <span className="text-sm font-heading text-foreground">Karnataka DISCOM (BESCOM)</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-muted/30">
          <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-heading text-foreground">{todayStr}</span>
        </div>
      </div>

      <div className="space-y-6">

        <div className="card-with-corners p-5" data-testid="section-sources">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading flex items-center gap-2">
              <Lightning className="w-5 h-5 text-muted-foreground" weight="duotone" />
              Energy Sources & Tariffs
            </h3>
            <Button
              variant="outline"
              size="sm"
              onClick={() => setIsAddOpen(true)}
              disabled={addableSources.length === 0}
              data-testid="button-add-source"
              className="gap-1.5"
            >
              <Plus className="w-4 h-4" weight="bold" />
              Add Source
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-5 pl-7">
            Set base and peak pricing for each energy source. These rates flow to CPO pricing.
          </p>

          <div className="space-y-3 pl-7">
            {sources.map((source) => {
              const scheme = ICON_MAP[source.icon];
              const Icon = scheme.icon;
              return (
                <div
                  key={source.id}
                  className="p-4 rounded-lg bg-muted/20 border border-border/30"
                  data-testid={`source-card-${source.id}`}
                >
                  <div className="flex items-center gap-3 mb-4">
                    <div className={cn("w-10 h-10 rounded-md flex items-center justify-center flex-shrink-0", scheme.bg)}>
                      <Icon className={cn("w-5 h-5", scheme.text)} weight="duotone" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-base font-semibold font-heading text-foreground">{source.name}</span>
                        <span className={cn(
                          "px-2 py-0.5 rounded text-xs font-heading font-medium",
                          source.type === "renewable"
                            ? "bg-eco-green-500/10 text-eco-green-500"
                            : "bg-slate-500/10 text-slate-400"
                        )}>
                          {source.type === "renewable" ? "RE" : "Non-RE"}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
                    <InlineNumberField
                      label="Base Rate"
                      fieldId={`base-rate-${source.id}`}
                      value={source.baseRate}
                      onChange={(v) => updateSource(source.id, "baseRate", v)}
                      min={0}
                      max={20}
                      step={0.10}
                      unit="₹"
                    />
                    <InlineNumberField
                      label="Peak Rate"
                      fieldId={`peak-rate-${source.id}`}
                      value={source.peakRate}
                      onChange={(v) => updateSource(source.id, "peakRate", v)}
                      min={0}
                      max={30}
                      step={0.10}
                      unit="₹"
                    />
                    <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                      <div className="flex items-center justify-between">
                        <span id={`label-peak-start-${source.id}`} className="text-sm font-semibold text-muted-foreground font-heading tracking-[0.02em]">Peak Start</span>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
                          <Input
                            id={`peak-start-${source.id}`}
                            aria-labelledby={`label-peak-start-${source.id}`}
                            type="time"
                            value={source.peakStart}
                            onChange={(e) => updateSource(source.id, "peakStart", e.target.value)}
                            className="h-8 w-[100px] font-display tabular-nums text-sm bg-neutral-teal-800 border-border/40"
                            data-testid={`input-peak-start-${source.id}`}
                          />
                        </div>
                      </div>
                    </div>
                    <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                      <div className="flex items-center justify-between">
                        <span id={`label-peak-end-${source.id}`} className="text-sm font-semibold text-muted-foreground font-heading tracking-[0.02em]">Peak End</span>
                        <div className="flex items-center gap-2">
                          <Clock className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
                          <Input
                            id={`peak-end-${source.id}`}
                            aria-labelledby={`label-peak-end-${source.id}`}
                            type="time"
                            value={source.peakEnd}
                            onChange={(e) => updateSource(source.id, "peakEnd", e.target.value)}
                            className="h-8 w-[100px] font-display tabular-nums text-sm bg-neutral-teal-800 border-border/40"
                            data-testid={`input-peak-end-${source.id}`}
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="card-with-corners p-5" data-testid="section-guardrails">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading flex items-center gap-2">
              <Sliders className="w-5 h-5 text-muted-foreground" weight="duotone" />
              CPO Pricing Guardrails
            </h3>
          </div>
          <p className="text-sm text-muted-foreground mb-5 pl-7">
            Define the min/max bounds CPOs must stay within when setting their retail pricing.
          </p>

          <div className="space-y-4 pl-7">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  <ArrowsOutSimple className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">CPO Margin Range</span>
                </div>
                <div className="space-y-3">
                  <InlineNumberField
                    label="Min"
                    fieldId="margin-min"
                    value={guardrails.marginMin}
                    onChange={(v) => updateGuardrail("marginMin", v)}
                    min={5}
                    max={40}
                    step={1}
                    unit="%"
                  />
                  <InlineNumberField
                    label="Max"
                    fieldId="margin-max"
                    value={guardrails.marginMax}
                    onChange={(v) => updateGuardrail("marginMax", v)}
                    min={30}
                    max={80}
                    step={1}
                    unit="%"
                  />
                </div>
              </div>

              <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  <Lightning className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">AC Multiplier Range</span>
                </div>
                <div className="space-y-3">
                  <InlineNumberField
                    label="Min"
                    fieldId="ac-multiplier-min"
                    value={guardrails.acMultiplierMin}
                    onChange={(v) => updateGuardrail("acMultiplierMin", v)}
                    min={0.5}
                    max={1.2}
                    step={0.05}
                    unit="x"
                  />
                  <InlineNumberField
                    label="Max"
                    fieldId="ac-multiplier-max"
                    value={guardrails.acMultiplierMax}
                    onChange={(v) => updateGuardrail("acMultiplierMax", v)}
                    min={1.0}
                    max={2.5}
                    step={0.05}
                    unit="x"
                  />
                </div>
              </div>

              <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  <Lightning className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">DC Multiplier Range</span>
                </div>
                <div className="space-y-3">
                  <InlineNumberField
                    label="Min"
                    fieldId="dc-multiplier-min"
                    value={guardrails.dcMultiplierMin}
                    onChange={(v) => updateGuardrail("dcMultiplierMin", v)}
                    min={0.8}
                    max={1.5}
                    step={0.05}
                    unit="x"
                  />
                  <InlineNumberField
                    label="Max"
                    fieldId="dc-multiplier-max"
                    value={guardrails.dcMultiplierMax}
                    onChange={(v) => updateGuardrail("dcMultiplierMax", v)}
                    min={1.0}
                    max={3.0}
                    step={0.05}
                    unit="x"
                  />
                </div>
              </div>
            </div>

            <InlineNumberField
              label="Max Fleet Partner Discount"
              fieldId="fleet-discount-max"
              value={guardrails.fleetDiscountMax}
              onChange={(v) => updateGuardrail("fleetDiscountMax", v)}
              min={5}
              max={50}
              step={1}
              unit="%"
            />
          </div>
        </div>

        <div className="card-with-corners p-4 bg-amber-500/5 border border-amber-500/20" data-testid="notice-banner">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-start gap-3">
            <Warning className="w-5 h-5 text-amber-500 flex-shrink-0 mt-0.5" weight="duotone" />
            <div>
              <h4 className="text-sm font-semibold text-amber-500 font-heading mb-1">Impact Notice</h4>
              <p className="text-sm text-muted-foreground">
                Source-level pricing directly impacts CPO consumption rates and Time-of-Day (ToD) tariffs across all mapped zones.
              </p>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-3">
          <Button variant="outline" disabled={isSaving} data-testid="button-save-draft">
            Save Draft
          </Button>
          <Button onClick={handleApplyAll} disabled={isSaving} data-testid="button-publish-rates">
            {isSaving ? (
              <>
                <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                Publishing...
              </>
            ) : (
              "Publish Rates"
            )}
          </Button>
        </div>

      </div>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[380px] p-8">
          <DialogHeader>
            <DialogTitle className="font-heading">Add Energy Source</DialogTitle>
            <DialogDescription className="mt-[8px]">
              Select a new energy source to add to the tariff configuration.
            </DialogDescription>
          </DialogHeader>
          <div className="pt-4 space-y-4">
            <Select value={newSourceType} onValueChange={setNewSourceType}>
              <SelectTrigger className="h-11" data-testid="select-new-source">
                <SelectValue placeholder="Select energy source" />
              </SelectTrigger>
              <SelectContent>
                {addableSources.map((s) => (
                  <SelectItem key={s.value} value={s.value}>
                    <div className="flex items-center gap-2">
                      <span>{s.label}</span>
                      <span className={cn(
                        "text-xs px-1.5 py-0.5 rounded",
                        s.type === "renewable" ? "bg-eco-green-500/10 text-eco-green-500" : "bg-slate-500/10 text-slate-400"
                      )}>
                        {s.type === "renewable" ? "RE" : "Non-RE"}
                      </span>
                    </div>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <DialogFooter>
              <Button type="button" variant="outline" onClick={() => { setIsAddOpen(false); setNewSourceType(""); }}>Cancel</Button>
              <Button onClick={handleAddSource} disabled={!newSourceType}>Add Source</Button>
            </DialogFooter>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
