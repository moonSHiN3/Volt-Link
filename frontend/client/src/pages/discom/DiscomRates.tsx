import { useState } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  CalendarBlank,
  Fire,
  Leaf,
  Lightning,
  Clock,
  PencilSimple,
  Plus,
  Warning,
  SolarPanel,
  Wind as WindIcon,
  Drop,
  Sliders,
  ArrowsOutSimple,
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

const GUARDRAIL_FIELDS: { key: keyof Guardrails; label: string; unit: string; step: number; absMin: number; absMax: number }[] = [
  { key: "marginMin", label: "Margin Floor", unit: "%", step: 1, absMin: 5, absMax: 40 },
  { key: "marginMax", label: "Margin Ceiling", unit: "%", step: 1, absMin: 30, absMax: 80 },
  { key: "acMultiplierMin", label: "AC Multiplier Floor", unit: "x", step: 0.05, absMin: 0.5, absMax: 1.2 },
  { key: "acMultiplierMax", label: "AC Multiplier Ceiling", unit: "x", step: 0.05, absMin: 1.0, absMax: 2.5 },
  { key: "dcMultiplierMin", label: "DC Multiplier Floor", unit: "x", step: 0.05, absMin: 0.8, absMax: 1.5 },
  { key: "dcMultiplierMax", label: "DC Multiplier Ceiling", unit: "x", step: 0.05, absMin: 1.0, absMax: 3.0 },
  { key: "fleetDiscountMax", label: "Max Fleet Discount", unit: "%", step: 1, absMin: 5, absMax: 50 },
];

export default function DiscomRates() {
  usePageEnter();
  const { toast } = useToast();

  const [sources, setSources] = useState<EnergySource[]>(INITIAL_SOURCES);
  const [editingSource, setEditingSource] = useState<EnergySource | null>(null);
  const [isAddOpen, setIsAddOpen] = useState(false);
  const [newSourceType, setNewSourceType] = useState("");
  const [isSaving, setIsSaving] = useState(false);
  const [guardrails, setGuardrails] = useState<Guardrails>(INITIAL_GUARDRAILS);
  const [isGuardrailsEditOpen, setIsGuardrailsEditOpen] = useState(false);
  const [editingGuardrails, setEditingGuardrails] = useState<Guardrails>(INITIAL_GUARDRAILS);

  const todayStr = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });

  const handleEditSubmit = (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!editingSource) return;
    const fd = new FormData(e.currentTarget);
    const updated: EnergySource = {
      ...editingSource,
      baseRate: parseFloat(fd.get("baseRate") as string) || 0,
      peakRate: parseFloat(fd.get("peakRate") as string) || 0,
      peakStart: fd.get("peakStart") as string,
      peakEnd: fd.get("peakEnd") as string,
    };
    setSources((prev) => prev.map((s) => (s.id === updated.id ? updated : s)));
    toast({ variant: "success", title: "Rate Updated", description: `${updated.name} tariff updated successfully.` });
    setEditingSource(null);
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

  const openGuardrailsEdit = () => {
    setEditingGuardrails({ ...guardrails });
    setIsGuardrailsEditOpen(true);
  };

  const handleGuardrailsSave = () => {
    const g = editingGuardrails;
    if (g.marginMin >= g.marginMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "Margin floor must be less than margin ceiling." });
      return;
    }
    if (g.acMultiplierMin >= g.acMultiplierMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "AC multiplier floor must be less than ceiling." });
      return;
    }
    if (g.dcMultiplierMin >= g.dcMultiplierMax) {
      toast({ variant: "destructive", title: "Validation Error", description: "DC multiplier floor must be less than ceiling." });
      return;
    }
    setGuardrails({ ...g });
    setIsGuardrailsEditOpen(false);
    toast({ variant: "success", title: "Guardrails Updated", description: "CPO pricing guardrails have been updated." });
  };

  const handleApplyAll = async () => {
    setIsSaving(true);
    await new Promise((r) => setTimeout(r, 1500));
    setIsSaving(false);
    toast({ variant: "success", title: "Rates Published", description: "All tariff rates have been published to CPOs." });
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

      <div className="max-w-4xl space-y-6">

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
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-3">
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
                        <div className="flex items-center gap-4 mt-1">
                          <span className="text-sm text-muted-foreground font-heading">
                            Peak: {source.peakStart} – {source.peakEnd}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4">
                      <div className="text-right">
                        <p className="text-xs text-muted-foreground font-heading uppercase tracking-wider">Base</p>
                        <p className="text-lg font-bold font-display tabular-nums text-foreground">₹{source.baseRate.toFixed(2)}<span className="text-xs text-muted-foreground/70 font-heading ml-0.5">/kWh</span></p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs text-amber-500 font-heading uppercase tracking-wider">Peak</p>
                        <p className="text-lg font-bold font-display tabular-nums text-amber-500">₹{source.peakRate.toFixed(2)}<span className="text-xs text-amber-500/70 font-heading ml-0.5">/kWh</span></p>
                      </div>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => setEditingSource(source)}
                        className="h-9 w-9 p-0 text-muted-foreground hover:text-foreground"
                        data-testid={`button-edit-${source.id}`}
                      >
                        <PencilSimple className="w-4 h-4" weight="duotone" />
                      </Button>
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
            <Button
              variant="outline"
              size="sm"
              onClick={openGuardrailsEdit}
              data-testid="button-edit-guardrails"
              className="gap-1.5"
            >
              <PencilSimple className="w-4 h-4" weight="duotone" />
              Edit Guardrails
            </Button>
          </div>
          <p className="text-sm text-muted-foreground mb-5 pl-7">
            Define the min/max bounds CPOs must stay within when setting their retail pricing.
          </p>

          <div className="space-y-3 pl-7">
            <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
              <div className="flex items-center gap-2 mb-4">
                <ArrowsOutSimple className="w-4 h-4 text-muted-foreground" weight="duotone" />
                <span className="text-sm font-semibold font-heading text-foreground">CPO Margin Range</span>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                  <span className="text-sm text-muted-foreground font-heading">Floor</span>
                  <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.marginMin}%</span>
                </div>
                <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                  <span className="text-sm text-muted-foreground font-heading">Ceiling</span>
                  <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.marginMax}%</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  <Lightning className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">AC Multiplier Range</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                    <span className="text-sm text-muted-foreground font-heading">Floor</span>
                    <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.acMultiplierMin.toFixed(2)}x</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                    <span className="text-sm text-muted-foreground font-heading">Ceiling</span>
                    <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.acMultiplierMax.toFixed(2)}x</span>
                  </div>
                </div>
              </div>

              <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                <div className="flex items-center gap-2 mb-4">
                  <Lightning className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">DC Multiplier Range</span>
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                    <span className="text-sm text-muted-foreground font-heading">Floor</span>
                    <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.dcMultiplierMin.toFixed(2)}x</span>
                  </div>
                  <div className="flex items-center justify-between p-3 rounded-md bg-[rgba(4,12,16,0.4)] border border-border/20">
                    <span className="text-sm text-muted-foreground font-heading">Ceiling</span>
                    <span className="text-sm font-bold font-display tabular-nums text-foreground">{guardrails.dcMultiplierMax.toFixed(2)}x</span>
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Leaf className="w-4 h-4 text-eco-green-500" weight="duotone" />
                  <span className="text-sm font-semibold font-heading text-foreground">Max Fleet Partner Discount</span>
                </div>
                <span className="text-lg font-bold font-display tabular-nums text-eco-green-500">{guardrails.fleetDiscountMax}%</span>
              </div>
            </div>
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

      <Dialog open={!!editingSource} onOpenChange={(open) => !open && setEditingSource(null)}>
        <DialogContent className="sm:max-w-[425px] p-8">
          <DialogHeader>
            <DialogTitle className="font-heading">Configure {editingSource?.name} Tariff</DialogTitle>
            <DialogDescription className="mt-2">
              Set the base and peak pricing with time window for {editingSource?.name}.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={handleEditSubmit} className="space-y-4 pt-4">
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="baseRate" className="text-right">Base Rate (₹)</Label>
              <Input id="baseRate" name="baseRate" type="number" step="0.01" min="0" defaultValue={editingSource?.baseRate || ""} className="col-span-3" placeholder="e.g. 5.50" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="peakRate" className="text-right">Peak Rate (₹)</Label>
              <Input id="peakRate" name="peakRate" type="number" step="0.01" min="0" defaultValue={editingSource?.peakRate || ""} className="col-span-3" placeholder="e.g. 8.50" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="peakStart" className="text-right">Start Time</Label>
              <Input id="peakStart" name="peakStart" type="time" defaultValue={editingSource?.peakStart || ""} className="col-span-3" required />
            </div>
            <div className="grid grid-cols-4 items-center gap-4">
              <Label htmlFor="peakEnd" className="text-right">End Time</Label>
              <Input id="peakEnd" name="peakEnd" type="time" defaultValue={editingSource?.peakEnd || ""} className="col-span-3" required />
            </div>
            <DialogFooter className="pt-4">
              <Button type="button" variant="outline" onClick={() => setEditingSource(null)}>Cancel</Button>
              <Button type="submit">Save Changes</Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      <Dialog open={isAddOpen} onOpenChange={setIsAddOpen}>
        <DialogContent className="sm:max-w-[380px] p-8">
          <DialogHeader>
            <DialogTitle className="font-heading">Add Energy Source</DialogTitle>
            <DialogDescription className="mt-2">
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
      <Dialog open={isGuardrailsEditOpen} onOpenChange={setIsGuardrailsEditOpen}>
        <DialogContent className="sm:max-w-[520px] p-8">
          <DialogHeader>
            <DialogTitle className="font-heading">Edit CPO Pricing Guardrails</DialogTitle>
            <DialogDescription className="mt-[8px]">
              Set the allowable ranges for CPO pricing configuration. CPOs cannot set values outside these bounds.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-4 pt-4">
            {GUARDRAIL_FIELDS.map((field) => {
              const val = editingGuardrails[field.key];
              const fmt = field.step < 1 ? val.toFixed(2) : String(val);
              return (
                <div key={field.key} className="grid grid-cols-4 items-center gap-4">
                  <Label htmlFor={`guardrail-${field.key}`} className="text-right text-sm">
                    {field.label}
                  </Label>
                  <div className="col-span-3 flex items-center gap-2">
                    <Input
                      id={`guardrail-${field.key}`}
                      type="number"
                      step={field.step}
                      min={field.absMin}
                      max={field.absMax}
                      value={fmt}
                      onChange={(e) => {
                        const parsed = parseFloat(e.target.value);
                        if (!isNaN(parsed)) {
                          setEditingGuardrails((prev) => ({ ...prev, [field.key]: parsed }));
                        }
                      }}
                      className="flex-1"
                      data-testid={`input-guardrail-${field.key}`}
                    />
                    <span className="text-sm text-muted-foreground font-display w-6 text-right">{field.unit}</span>
                  </div>
                </div>
              );
            })}
          </div>
          <DialogFooter className="pt-4">
            <Button type="button" variant="outline" onClick={() => setIsGuardrailsEditOpen(false)}>Cancel</Button>
            <Button onClick={handleGuardrailsSave} data-testid="button-save-guardrails">Save Guardrails</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
