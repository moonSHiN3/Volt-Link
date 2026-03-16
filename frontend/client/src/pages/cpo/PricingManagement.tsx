import { useState, useMemo, useCallback } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import {
  TrendUp,
  TrendDown,
  CurrencyInr,
  WarningCircle,
  Check,
  UploadSimple,
  DownloadSimple,
  FloppyDisk,
  Lightning,
  Leaf,
  UsersThree,
  MapPin,
  Buildings,
  Minus,
  Plus,
  CalendarBlank,
  Info,
  ArrowRight,
  ArrowLeft,
  CheckCircle,
} from "@phosphor-icons/react";
import { useToast } from "@/hooks/use-toast";
import { useCpoBookingsAnalytics } from "@/hooks/useApi";
import { calculateNewPricing } from "@/shared/pricing-utils";
import {
  Select,
  SelectTrigger,
  SelectValue,
  SelectContent,
  SelectItem,
} from "@/components/ui/select";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

interface DiscomProfile {
  id: string;
  name: string;
  shortName: string;
  rates: { grid: number; renewable: number; peakSurcharge: number };
  peakHours: string;
  guardrails: {
    marginMin: number;
    marginMax: number;
    acMultiplierMin: number;
    acMultiplierMax: number;
    dcMultiplierMin: number;
    dcMultiplierMax: number;
    reDiscountMax: number;
    fleetDiscountMax: number;
  };
}

interface CityDiscomMap {
  [city: string]: DiscomProfile[];
}

const CITY_DISCOMS: CityDiscomMap = {
  Bangalore: [
    {
      id: "BESCOM",
      name: "Bangalore Electricity Supply Company",
      shortName: "BESCOM",
      rates: { grid: 6.50, renewable: 5.20, peakSurcharge: 2.00 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
    {
      id: "HESCOM",
      name: "Hubli Electricity Supply Company",
      shortName: "HESCOM",
      rates: { grid: 5.80, renewable: 4.60, peakSurcharge: 1.80 },
      peakHours: "17:00 – 21:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, reDiscountMax: 18, fleetDiscountMax: 22 },
    },
  ],
  Delhi: [
    {
      id: "BSES-Y",
      name: "BSES Yamuna Power Limited",
      shortName: "BSES Yamuna",
      rates: { grid: 7.20, renewable: 5.80, peakSurcharge: 2.50 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 22, marginMax: 55, acMultiplierMin: 0.9, acMultiplierMax: 1.6, dcMultiplierMin: 1.3, dcMultiplierMax: 2.2, reDiscountMax: 22, fleetDiscountMax: 28 },
    },
    {
      id: "BSES-R",
      name: "BSES Rajdhani Power Limited",
      shortName: "BSES Rajdhani",
      rates: { grid: 7.00, renewable: 5.60, peakSurcharge: 2.30 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 20, marginMax: 52, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
    {
      id: "TPDDL",
      name: "Tata Power Delhi Distribution",
      shortName: "TPDDL",
      rates: { grid: 6.80, renewable: 5.40, peakSurcharge: 2.10 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
  ],
  Mumbai: [
    {
      id: "MSEDCL",
      name: "Maharashtra State Electricity Distribution",
      shortName: "MSEDCL",
      rates: { grid: 7.50, renewable: 6.00, peakSurcharge: 2.50 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 22, marginMax: 55, acMultiplierMin: 0.85, acMultiplierMax: 1.6, dcMultiplierMin: 1.3, dcMultiplierMax: 2.2, reDiscountMax: 22, fleetDiscountMax: 28 },
    },
    {
      id: "BEST",
      name: "Brihanmumbai Electric Supply",
      shortName: "BEST",
      rates: { grid: 7.10, renewable: 5.70, peakSurcharge: 2.20 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
  ],
  Chennai: [
    {
      id: "TANGEDCO",
      name: "Tamil Nadu Generation and Distribution",
      shortName: "TANGEDCO",
      rates: { grid: 6.00, renewable: 4.80, peakSurcharge: 1.80 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, reDiscountMax: 18, fleetDiscountMax: 22 },
    },
  ],
  Hyderabad: [
    {
      id: "TSSPDCL",
      name: "Telangana Southern Power Distribution",
      shortName: "TSSPDCL",
      rates: { grid: 6.20, renewable: 4.90, peakSurcharge: 1.90 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, reDiscountMax: 18, fleetDiscountMax: 22 },
    },
  ],
  Pune: [
    {
      id: "MSEDCL-P",
      name: "MSEDCL Pune Circle",
      shortName: "MSEDCL Pune",
      rates: { grid: 7.00, renewable: 5.60, peakSurcharge: 2.20 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
  ],
  Kolkata: [
    {
      id: "WBSEDCL",
      name: "West Bengal State Electricity Distribution",
      shortName: "WBSEDCL",
      rates: { grid: 6.40, renewable: 4.90, peakSurcharge: 1.90 },
      peakHours: "17:00 – 21:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, reDiscountMax: 16, fleetDiscountMax: 20 },
    },
  ],
  Noida: [
    {
      id: "PVVNL",
      name: "Purvanchal Vidyut Vitaran Nigam",
      shortName: "PVVNL",
      rates: { grid: 6.60, renewable: 5.10, peakSurcharge: 2.00 },
      peakHours: "17:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 48, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 18, fleetDiscountMax: 22 },
    },
  ],
  Gurgaon: [
    {
      id: "DHBVN",
      name: "Dakshin Haryana Bijli Vitran Nigam",
      shortName: "DHBVN",
      rates: { grid: 7.10, renewable: 5.50, peakSurcharge: 2.30 },
      peakHours: "14:00 – 17:00, 19:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25 },
    },
  ],
};

const CITIES = Object.keys(CITY_DISCOMS).sort();

const WIZARD_STEPS = [
  { id: 1, label: "Region", icon: MapPin },
  { id: 2, label: "Margins", icon: CurrencyInr },
  { id: 3, label: "Discounts", icon: UsersThree },
  { id: 4, label: "Review", icon: CheckCircle },
] as const;

function PricingCard({
  label,
  oldPrice,
  newPrice,
  isGreen = false,
}: {
  label: string;
  oldPrice: number;
  newPrice: number;
  isGreen?: boolean;
}) {
  const change = ((newPrice - oldPrice) / oldPrice) * 100;
  const isIncrease = change > 0;

  return (
    <div
      className={cn(
        "p-4 rounded-lg border",
        isGreen ? "bg-eco-green-500/5 border-eco-green-500/20" : "bg-muted/20 border-border/30"
      )}
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-sm text-muted-foreground">{label}</span>
        {isGreen && <Leaf className="w-4 h-4 text-eco-green-500" weight="duotone" />}
      </div>
      <div className="flex items-baseline gap-3 mb-2">
        <div className="text-2xl font-bold font-display tabular-nums">₹{newPrice.toFixed(2)}</div>
        <div className="text-sm text-muted-foreground line-through font-display tabular-nums">₹{oldPrice.toFixed(2)}</div>
      </div>
      <div className={cn("text-sm font-semibold", isIncrease ? "text-red-500" : "text-eco-green-500")}>
        {isIncrease ? <TrendUp className="w-3 h-3 inline mr-1" weight="duotone" /> : <TrendDown className="w-3 h-3 inline mr-1" weight="duotone" />}
        {isIncrease ? "+" : ""}
        {change.toFixed(1)}% change
      </div>
    </div>
  );
}

interface StepperFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  icon?: typeof Leaf;
  tooltip?: string;
}

function StepperField({ label, value, onChange, min, max, step = 1, unit = "%", icon: Icon, tooltip }: StepperFieldProps) {
  const pct = max > min ? ((value - min) / (max - min)) * 100 : 0;
  const fmt = (v: number) => (step < 1 ? v.toFixed(1) : String(v));

  const decrement = useCallback(() => {
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  }, [value, min, step, onChange]);

  const increment = useCallback(() => {
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  }, [value, max, step, onChange]);

  return (
    <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-muted-foreground" weight="duotone" />}
          <span className="text-sm font-semibold">{label}</span>
          {tooltip && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button type="button" className="inline-flex" aria-label={`Info about ${label}`}>
                  <Info className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="max-w-[220px] text-left">{tooltip}</TooltipContent>
            </Tooltip>
          )}
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={decrement}
            disabled={value <= min}
            aria-label={`Decrease ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-dec-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
          >
            <Minus className="w-3.5 h-3.5" weight="bold" />
          </button>
          <div className="min-w-[72px] h-8 rounded-md border border-border/50 bg-background flex items-center justify-center" aria-live="polite">
            <span className="text-base font-bold font-display tabular-nums">{fmt(value)}{unit}</span>
          </div>
          <button
            onClick={increment}
            disabled={value >= max}
            aria-label={`Increase ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-inc-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
          >
            <Plus className="w-3.5 h-3.5" weight="bold" />
          </button>
        </div>
      </div>
      <div className="relative h-2 bg-muted/40 rounded-full overflow-hidden">
        <div
          className="absolute inset-y-0 left-0 rounded-full bg-gradient-to-r from-eco-green-500 to-eco-blue-500 transition-all duration-300"
          style={{ width: `${pct}%` }}
        />
      </div>
      <div className="flex items-center justify-between text-xs text-muted-foreground mt-1.5">
        <span>{fmt(min)}{unit}</span>
        <span>DISCOM max: {fmt(max)}{unit}</span>
      </div>
    </div>
  );
}

function LivePricingSidebar({
  selectedDiscom,
  currentPricing,
  newPricing,
  baseMargin,
  acMultiplier,
  dcMultiplier,
  reDiscount,
  fleetDiscount,
  isValid,
  step,
}: {
  selectedDiscom: DiscomProfile | null;
  currentPricing: { acGrid: number; acRenewable: number; dcGrid: number; dcRenewable: number };
  newPricing: { acGrid: number; acRenewable: number; dcGrid: number; dcRenewable: number };
  baseMargin: number;
  acMultiplier: number;
  dcMultiplier: number;
  reDiscount: number;
  fleetDiscount: number;
  isValid: boolean;
  step: number;
}) {
  if (!selectedDiscom) {
    return (
      <div className="card-with-corners p-6">
        <div className="corner-accents" aria-hidden="true" />
        <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-4">Live Preview</h3>
        <div className="flex flex-col items-center justify-center py-8 text-center">
          <CurrencyInr className="w-10 h-10 text-muted-foreground opacity-40 mb-3" weight="duotone" />
          <p className="text-sm text-muted-foreground">Select a region and DISCOM to see live pricing</p>
        </div>
      </div>
    );
  }

  const fmtPrice = (v: number) => `₹${v.toFixed(2)}`;
  const pctChange = (newVal: number, oldVal: number) => {
    if (oldVal === 0) return 0;
    return ((newVal - oldVal) / oldVal) * 100;
  };

  return (
    <div className="card-with-corners p-6" data-testid="sidebar-live-preview">
      <div className="corner-accents" aria-hidden="true" />
      <div className="flex items-center justify-between mb-5">
        <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Live Preview</h3>
        <div className={cn(
          "px-2 py-1 rounded text-xs font-semibold",
          isValid ? "bg-eco-green-500/15 text-eco-green-500" : "bg-red-500/15 text-red-500"
        )}>
          {isValid ? "Valid" : "Out of bounds"}
        </div>
      </div>

      <div className="text-xs text-muted-foreground uppercase tracking-wide font-heading mb-2">
        {selectedDiscom.shortName} · {selectedDiscom.rates.grid.toFixed(2)}/kWh base
      </div>

      <div className="space-y-4">
        <div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide mb-2">
            <Lightning className="w-3.5 h-3.5" weight="duotone" />
            AC Charging
          </div>
          <div className="space-y-2">
            <SidebarPriceRow label="Grid" oldPrice={currentPricing.acGrid} newPrice={newPricing.acGrid} />
            <SidebarPriceRow label="Renewable" oldPrice={currentPricing.acRenewable} newPrice={newPricing.acRenewable} isGreen />
          </div>
        </div>

        <div className="border-t border-border/30" />

        <div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide mb-2">
            <Lightning className="w-3.5 h-3.5" weight="duotone" />
            DC Fast Charging
          </div>
          <div className="space-y-2">
            <SidebarPriceRow label="Grid" oldPrice={currentPricing.dcGrid} newPrice={newPricing.dcGrid} />
            <SidebarPriceRow label="Renewable" oldPrice={currentPricing.dcRenewable} newPrice={newPricing.dcRenewable} isGreen />
          </div>
        </div>

        <div className="border-t border-border/30" />

        <div>
          <div className="flex items-center gap-1.5 text-xs text-muted-foreground uppercase tracking-wide mb-2">
            <UsersThree className="w-3.5 h-3.5" weight="duotone" />
            Active Discounts
          </div>
          <div className="space-y-2">
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/20">
              <span className="text-xs text-muted-foreground">Fleet Partners</span>
              <span className="text-sm font-bold font-display tabular-nums text-eco-blue-500">{fleetDiscount}% off</span>
            </div>
            <div className="flex items-center justify-between p-2.5 rounded-md bg-muted/20">
              <span className="text-xs text-muted-foreground">RE Preference</span>
              <span className="text-sm font-bold font-display tabular-nums text-eco-green-500">{reDiscount}% off</span>
            </div>
          </div>
        </div>

        <div className="border-t border-border/30" />

        <div className="text-xs text-muted-foreground space-y-1.5">
          <div className="flex justify-between">
            <span>Base Margin</span>
            <span className="font-display tabular-nums font-semibold text-foreground">{baseMargin}%</span>
          </div>
          <div className="flex justify-between">
            <span>AC Multiplier</span>
            <span className="font-display tabular-nums font-semibold text-foreground">{acMultiplier.toFixed(1)}x</span>
          </div>
          <div className="flex justify-between">
            <span>DC Multiplier</span>
            <span className="font-display tabular-nums font-semibold text-foreground">{dcMultiplier.toFixed(1)}x</span>
          </div>
        </div>
      </div>
    </div>
  );
}

function SidebarPriceRow({
  label,
  oldPrice,
  newPrice,
  isGreen = false,
}: {
  label: string;
  oldPrice: number;
  newPrice: number;
  isGreen?: boolean;
}) {
  const change = oldPrice > 0 ? ((newPrice - oldPrice) / oldPrice) * 100 : 0;
  const isIncrease = change > 0;

  return (
    <div className={cn(
      "flex items-center justify-between p-2.5 rounded-md",
      isGreen ? "bg-eco-green-500/5" : "bg-muted/20"
    )}>
      <div className="flex items-center gap-2">
        {isGreen && <Leaf className="w-3 h-3 text-eco-green-500" weight="duotone" />}
        <span className="text-xs text-muted-foreground">{label}</span>
      </div>
      <div className="flex items-center gap-2">
        <span className="text-xs text-muted-foreground line-through font-display tabular-nums">₹{oldPrice.toFixed(2)}</span>
        <span className="text-sm font-bold font-display tabular-nums">₹{newPrice.toFixed(2)}</span>
        <span className={cn(
          "text-xs font-semibold",
          isIncrease ? "text-red-500" : "text-eco-green-500"
        )}>
          {isIncrease ? <TrendUp className="w-3 h-3 inline" weight="duotone" /> : <TrendDown className="w-3 h-3 inline" weight="duotone" />}
        </span>
      </div>
    </div>
  );
}

export default function PricingManagement() {
  usePageEnter();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { data: bookingsAnalytics } = useCpoBookingsAnalytics();
  const demandForecast = bookingsAnalytics?.demandForecast ?? [];

  const [currentStep, setCurrentStep] = useState(1);
  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedDiscomId, setSelectedDiscomId] = useState<string>("");
  const [isSaving, setIsSaving] = useState(false);

  const [baseMargin, setBaseMargin] = useState(35);
  const [acMultiplier, setAcMultiplier] = useState(1.0);
  const [dcMultiplier, setDcMultiplier] = useState(1.5);
  const [reDiscount, setReDiscount] = useState(10);
  const [fleetDiscount, setFleetDiscount] = useState(15);

  const availableDiscoms = useMemo(() => (selectedCity ? CITY_DISCOMS[selectedCity] ?? [] : []), [selectedCity]);
  const selectedDiscom = useMemo(() => availableDiscoms.find((d) => d.id === selectedDiscomId) ?? null, [availableDiscoms, selectedDiscomId]);

  const handleCityChange = useCallback((city: string) => {
    setSelectedCity(city);
    setSelectedDiscomId("");
  }, []);

  const handleDiscomChange = useCallback((discomId: string) => {
    setSelectedDiscomId(discomId);
    const discom = (CITY_DISCOMS[selectedCity] ?? []).find((d) => d.id === discomId);
    if (discom) {
      const g = discom.guardrails;
      setBaseMargin(Math.round((g.marginMin + g.marginMax) / 2));
      setAcMultiplier(Number(((g.acMultiplierMin + g.acMultiplierMax) / 2).toFixed(1)));
      setDcMultiplier(Number(((g.dcMultiplierMin + g.dcMultiplierMax) / 2).toFixed(1)));
      setReDiscount(Math.round(g.reDiscountMax / 2));
      setFleetDiscount(Math.round(g.fleetDiscountMax / 2));
    }
  }, [selectedCity]);

  const discomRates = selectedDiscom?.rates ?? { grid: 0, renewable: 0, peakSurcharge: 0 };
  const guardrails = selectedDiscom?.guardrails ?? {
    marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5,
    dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, reDiscountMax: 20, fleetDiscountMax: 25,
  };

  const currentPricing = useMemo(() => {
    if (!selectedDiscom) return { acGrid: 0, acRenewable: 0, dcGrid: 0, dcRenewable: 0 };
    const r = selectedDiscom.rates;
    return {
      acGrid: Number((r.grid * 1.35 * 1.0).toFixed(2)),
      acRenewable: Number((r.renewable * 1.35 * 0.9).toFixed(2)),
      dcGrid: Number((r.grid * 1.35 * 1.5).toFixed(2)),
      dcRenewable: Number((r.renewable * 1.35 * 1.5 * 0.9).toFixed(2)),
    };
  }, [selectedDiscom]);

  const newPricing = useMemo(() => {
    return calculateNewPricing({ discomRates, baseMargin, acMultiplier, dcMultiplier, reDiscount, fleetDiscount });
  }, [discomRates, baseMargin, acMultiplier, dcMultiplier, reDiscount, fleetDiscount]);

  const validationErrors = useMemo(() => {
    if (!selectedDiscom) return [];
    const g = guardrails;
    const errors: string[] = [];
    if (baseMargin < g.marginMin) errors.push(`Base margin must be at least ${g.marginMin}%`);
    if (baseMargin > g.marginMax) errors.push(`Base margin cannot exceed ${g.marginMax}%`);
    if (acMultiplier < g.acMultiplierMin) errors.push(`AC multiplier must be at least ${g.acMultiplierMin}x`);
    if (acMultiplier > g.acMultiplierMax) errors.push(`AC multiplier cannot exceed ${g.acMultiplierMax}x`);
    if (dcMultiplier < g.dcMultiplierMin) errors.push(`DC multiplier must be at least ${g.dcMultiplierMin}x`);
    if (dcMultiplier > g.dcMultiplierMax) errors.push(`DC multiplier cannot exceed ${g.dcMultiplierMax}x`);
    if (reDiscount > g.reDiscountMax) errors.push(`RE discount cannot exceed ${g.reDiscountMax}%`);
    if (fleetDiscount > g.fleetDiscountMax) errors.push(`Fleet discount cannot exceed ${g.fleetDiscountMax}%`);
    return errors;
  }, [selectedDiscom, guardrails, baseMargin, acMultiplier, dcMultiplier, reDiscount, fleetDiscount]);

  const isValid = validationErrors.length === 0;

  const canProceed = useMemo(() => {
    if (currentStep === 1) return !!selectedDiscom;
    if (currentStep === 2) return isValid;
    if (currentStep === 3) return isValid;
    return isValid;
  }, [currentStep, selectedDiscom, isValid]);

  const goNext = useCallback(() => {
    if (canProceed && currentStep < 4) setCurrentStep((s) => s + 1);
  }, [canProceed, currentStep]);

  const goBack = useCallback(() => {
    if (currentStep > 1) setCurrentStep((s) => s - 1);
  }, [currentStep]);

  const goToStep = useCallback((step: number) => {
    if (step < currentStep) {
      setCurrentStep(step);
    }
  }, [currentStep]);

  const handleSave = async (applyNow: boolean) => {
    if (!isValid || !selectedDiscom) return;
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSaving(false);

    if (applyNow) {
      toast({ title: "Pricing Applied", description: `New pricing applied to all ${selectedCity} stations under ${selectedDiscom.shortName}.` });
    } else {
      toast({ title: "Draft Saved", description: "Pricing configuration saved as draft." });
    }
  };

  const stepComplete = (step: number) => {
    if (step === 1) return !!selectedDiscom;
    if (step === 2) return !!selectedDiscom && currentStep > 2;
    if (step === 3) return !!selectedDiscom && currentStep > 3;
    return false;
  };

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
          Pricing Management
        </h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Configure charging rates step by step with live pricing preview
        </p>
      </div>

      <div className="flex items-center gap-1 mb-8" data-testid="wizard-stepper" role="navigation" aria-label="Pricing configuration steps">
        {WIZARD_STEPS.map((ws, idx) => {
          const StepIcon = ws.icon;
          const isActive = currentStep === ws.id;
          const isComplete = stepComplete(ws.id);
          const isClickable = ws.id < currentStep;
          const isFuture = ws.id > currentStep;

          return (
            <div key={ws.id} className="flex items-center gap-1 flex-1">
              <button
                onClick={() => goToStep(ws.id)}
                disabled={!isClickable && !isActive}
                aria-label={`Step ${ws.id}: ${ws.label}`}
                aria-current={isActive ? "step" : undefined}
                className={cn(
                  "flex items-center gap-2.5 px-4 py-3 rounded-lg border transition-all w-full",
                  isActive
                    ? "border-eco-green-500/50 bg-neutral-teal-900/80 text-foreground"
                    : isComplete
                      ? "border-eco-green-500/25 bg-eco-green-500/5 text-foreground cursor-pointer hover:bg-eco-green-500/10"
                      : "border-border/20 bg-muted/10 text-muted-foreground opacity-50 cursor-not-allowed"
                )}
                data-testid={`step-${ws.id}`}
              >
                <div className={cn(
                  "w-7 h-7 rounded-full flex items-center justify-center flex-shrink-0",
                  isActive
                    ? "bg-gradient-to-r from-eco-green-500 to-eco-blue-500 text-neutral-teal-950"
                    : isComplete
                      ? "bg-eco-green-500/20 text-eco-green-500"
                      : "bg-muted/30 text-muted-foreground"
                )}>
                  {isComplete
                    ? <Check className="w-3.5 h-3.5" weight="bold" />
                    : <StepIcon className="w-3.5 h-3.5" weight="duotone" />
                  }
                </div>
                <div className="text-left min-w-0 hidden md:block">
                  <div className={cn(
                    "text-xs font-semibold truncate",
                    isActive ? "text-foreground" : isComplete ? "text-eco-green-400" : "text-muted-foreground"
                  )}>
                    {ws.label}
                  </div>
                </div>
              </button>
              {idx < WIZARD_STEPS.length - 1 && (
                <div className={cn(
                  "hidden md:block w-6 h-px flex-shrink-0",
                  isComplete ? "bg-eco-green-500/40" : "bg-border/20"
                )} />
              )}
            </div>
          );
        })}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6">
        <div className="min-w-0">
          {currentStep === 1 && (
            <div className="space-y-6">
              <div className="card-with-corners p-6" data-testid="section-city-discom">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Select Region & DISCOM</h3>
                <p className="text-sm text-muted-foreground mb-6">Choose a city and its distribution company to configure pricing within their rate parameters</p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div>
                    <label className="text-xs text-muted-foreground uppercase tracking-wide font-heading mb-2 flex items-center gap-2">
                      <MapPin className="w-3.5 h-3.5" weight="duotone" />
                      City
                    </label>
                    <Select value={selectedCity} onValueChange={handleCityChange}>
                      <SelectTrigger className="h-11" data-testid="select-city">
                        <SelectValue placeholder="Select a city" />
                      </SelectTrigger>
                      <SelectContent>
                        {CITIES.map((city) => (
                          <SelectItem key={city} value={city} data-testid={`option-city-${city.toLowerCase()}`}>
                            {city}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div>
                    <label className="text-xs text-muted-foreground uppercase tracking-wide font-heading mb-2 flex items-center gap-2">
                      <Buildings className="w-3.5 h-3.5" weight="duotone" />
                      Distribution Company
                    </label>
                    <Select value={selectedDiscomId} onValueChange={handleDiscomChange} disabled={!selectedCity}>
                      <SelectTrigger className={cn("h-11", !selectedCity && "opacity-50")} data-testid="select-discom">
                        <SelectValue placeholder={selectedCity ? "Select DISCOM" : "Select a city first"} />
                      </SelectTrigger>
                      <SelectContent>
                        {availableDiscoms.map((d) => (
                          <SelectItem key={d.id} value={d.id} data-testid={`option-discom-${d.id.toLowerCase()}`}>
                            <div className="flex flex-col">
                              <span>{d.shortName}</span>
                              <span className="text-xs text-muted-foreground">{d.name}</span>
                            </div>
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>

                {selectedDiscom && (
                  <div className="mt-6 pt-6 border-t border-border/30">
                    <div className="text-xs text-muted-foreground uppercase tracking-wide font-heading mb-3">
                      {selectedDiscom.shortName} Base Rates
                    </div>
                    <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                      <div className="p-3 rounded-lg bg-muted/30">
                        <div className="text-xs text-muted-foreground mb-1">Grid Power</div>
                        <div className="text-lg font-bold font-display tabular-nums">₹{discomRates.grid.toFixed(2)}<span className="text-xs text-muted-foreground font-normal">/kWh</span></div>
                      </div>
                      <div className="p-3 rounded-lg bg-eco-green-500/10 border border-eco-green-500/20">
                        <div className="text-xs text-muted-foreground mb-1">Renewable</div>
                        <div className="text-lg font-bold font-display tabular-nums text-eco-green-500">₹{discomRates.renewable.toFixed(2)}<span className="text-xs text-muted-foreground font-normal">/kWh</span></div>
                      </div>
                      <div className="p-3 rounded-lg bg-amber-500/10 border border-amber-500/20">
                        <div className="text-xs text-muted-foreground mb-1">Peak Surcharge</div>
                        <div className="text-lg font-bold font-display tabular-nums text-amber-500">+₹{discomRates.peakSurcharge.toFixed(2)}<span className="text-xs text-muted-foreground font-normal">/kWh</span></div>
                      </div>
                      <div className="p-3 rounded-lg bg-muted/30">
                        <div className="text-xs text-muted-foreground mb-1">Peak Hours</div>
                        <div className="text-sm font-semibold font-display tabular-nums mt-1">{selectedDiscom.peakHours}</div>
                      </div>
                    </div>
                  </div>
                )}
              </div>

              <div className="card-with-corners" data-testid="section-demand-forecast">
                <div className="corner-accents" aria-hidden="true" />
                <div className="p-6 border-b border-border/30">
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Demand Forecast</h3>
                  <p className="text-sm text-muted-foreground mt-2">Predicted booking demand for the next 7 days — use to time pricing changes</p>
                </div>
                {demandForecast.length > 0 ? (
                  <div className="p-6">
                    <div className="space-y-2">
                      {demandForecast.map((forecast, index) => (
                        <div
                          key={index}
                          className="flex items-center justify-between p-3 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
                          data-testid={`row-forecast-${index}`}
                        >
                          <div className="flex items-center gap-3">
                            <CalendarBlank className="w-4 h-4 text-muted-foreground" weight="duotone" />
                            <div className="text-sm font-semibold font-display tabular-nums min-w-[56px]">{forecast.date}</div>
                            <div className="text-xs text-muted-foreground">{forecast.day}</div>
                          </div>
                          <div className="flex items-center gap-4">
                            <div className="text-right">
                              <div className="text-sm font-semibold font-display tabular-nums">{forecast.sessions}</div>
                              <div className="text-xs text-muted-foreground">sessions</div>
                            </div>
                            <div
                              className={cn(
                                "px-2 py-1 rounded text-xs font-semibold min-w-[56px] text-center",
                                forecast.demand === "High"
                                  ? "bg-red-500/15 text-red-500"
                                  : forecast.demand === "Medium"
                                    ? "bg-yellow-500/15 text-yellow-500"
                                    : "bg-eco-green-500/15 text-eco-green-500"
                              )}
                            >
                              {forecast.demand}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                    <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center mb-4">
                      <CalendarBlank className="w-6 h-6 text-muted-foreground" weight="duotone" />
                    </div>
                    <p className="text-sm text-muted-foreground">No forecast data available</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {currentStep === 2 && (
            <div className="space-y-6">
              <div className="card-with-corners p-6" data-testid="section-base-margin">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Base Margin</h3>
                <p className="text-sm text-muted-foreground mb-5">
                  Margin applied on top of {selectedDiscom!.shortName} base rates — your final rate = DISCOM rate + margin
                </p>
                <StepperField
                  label="Margin Percentage"
                  value={baseMargin}
                  onChange={setBaseMargin}
                  min={guardrails.marginMin}
                  max={guardrails.marginMax}
                  tooltip={`${selectedDiscom!.shortName} allows ${guardrails.marginMin}%–${guardrails.marginMax}% margin`}
                />
              </div>

              <div className="card-with-corners p-6" data-testid="section-multipliers">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Connector Type Multipliers</h3>
                <p className="text-sm text-muted-foreground mb-5">
                  Differentiate pricing between AC (slow) and DC (fast) charging connectors
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <StepperField
                    label="AC Charging"
                    value={acMultiplier}
                    onChange={setAcMultiplier}
                    min={guardrails.acMultiplierMin}
                    max={guardrails.acMultiplierMax}
                    step={0.1}
                    unit="x"
                    icon={Lightning}
                    tooltip="Multiplier for AC (Type 2) connectors"
                  />
                  <StepperField
                    label="DC Fast Charging"
                    value={dcMultiplier}
                    onChange={setDcMultiplier}
                    min={guardrails.dcMultiplierMin}
                    max={guardrails.dcMultiplierMax}
                    step={0.1}
                    unit="x"
                    icon={Lightning}
                    tooltip="Multiplier for DC (CCS/CHAdeMO) connectors"
                  />
                </div>
              </div>
            </div>
          )}

          {currentStep === 3 && (
            <div className="space-y-6">
              <div className="card-with-corners p-6" data-testid="section-discounts">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Customer Segment Discounts</h3>
                <p className="text-sm text-muted-foreground mb-5">
                  Incentivise green energy adoption and fleet partnerships with targeted discounts
                </p>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <StepperField
                    label="RE Preference Discount"
                    value={reDiscount}
                    onChange={setReDiscount}
                    min={0}
                    max={guardrails.reDiscountMax}
                    icon={Leaf}
                    tooltip="Discount for customers choosing renewable energy"
                  />
                  <StepperField
                    label="Fleet Partner Discount"
                    value={fleetDiscount}
                    onChange={setFleetDiscount}
                    min={0}
                    max={guardrails.fleetDiscountMax}
                    icon={UsersThree}
                    tooltip="Discount for fleet/B2B customers"
                  />
                </div>
              </div>

              <div className="card-with-corners p-6" data-testid="section-csv">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Bulk Update via CSV</h3>
                <p className="text-sm text-muted-foreground mb-4">
                  Upload a CSV file to set custom pricing for multiple stations at once
                </p>
                <div className="flex items-center gap-3">
                  <Button variant="outline" data-testid="button-download-template">
                    <DownloadSimple className="w-4 h-4" weight="bold" />
                    Download Template
                  </Button>
                  <Button variant="outline" data-testid="button-upload-csv">
                    <UploadSimple className="w-4 h-4" weight="bold" />
                    Upload CSV
                  </Button>
                </div>
              </div>
            </div>
          )}

          {currentStep === 4 && (
            <div className="space-y-6">
              <div className="card-with-corners p-6" data-testid="section-review">
                <div className="corner-accents" aria-hidden="true" />
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2">Review & Apply</h3>
                <p className="text-sm text-muted-foreground mb-6">
                  Review your pricing configuration for {selectedCity} stations under {selectedDiscom?.shortName}
                </p>

                <div className="space-y-6">
                  <div>
                    <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                      <Lightning className="w-4 h-4" weight="duotone" />
                      AC Charging (Type 2)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <PricingCard label="Grid Power" oldPrice={currentPricing.acGrid} newPrice={newPricing.acGrid} />
                      <PricingCard label="Renewable Energy" oldPrice={currentPricing.acRenewable} newPrice={newPricing.acRenewable} isGreen />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                      <Lightning className="w-4 h-4" weight="duotone" />
                      DC Fast Charging (CCS/CHAdeMO)
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <PricingCard label="Grid Power" oldPrice={currentPricing.dcGrid} newPrice={newPricing.dcGrid} />
                      <PricingCard label="Renewable Energy" oldPrice={currentPricing.dcRenewable} newPrice={newPricing.dcRenewable} isGreen />
                    </div>
                  </div>
                  <div>
                    <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                      <UsersThree className="w-4 h-4" weight="duotone" />
                      Customer Discounts
                    </h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">Fleet Partners</span>
                          <span className="text-lg font-bold font-display tabular-nums text-eco-blue-500">{fleetDiscount}% off</span>
                        </div>
                      </div>
                      <div className="p-4 rounded-lg bg-muted/20 border border-border/30">
                        <div className="flex items-center justify-between">
                          <span className="text-sm text-muted-foreground">RE Preference</span>
                          <span className="text-lg font-bold font-display tabular-nums text-eco-green-500">{reDiscount}% off</span>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {!isValid && (
                <div className="card-with-corners p-4 bg-red-500/10 border border-red-500/20" data-testid="validation-errors">
                  <div className="corner-accents" aria-hidden="true" />
                  <div className="flex items-start gap-3">
                    <WarningCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" weight="fill" />
                    <div>
                      <h4 className="text-sm font-semibold text-red-500 mb-1">Invalid Pricing Configuration</h4>
                      <ul className="text-sm text-muted-foreground space-y-1">
                        {validationErrors.map((err, i) => (
                          <li key={i}>• {err}</li>
                        ))}
                      </ul>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex items-center gap-3">
                <Button variant="outline" className="flex-1" onClick={() => handleSave(false)} disabled={!isValid || isSaving} data-testid="button-save-draft">
                  <FloppyDisk className="w-4 h-4" weight="bold" />
                  Save Draft
                </Button>
                <Button className="flex-1" onClick={() => handleSave(true)} disabled={!isValid || isSaving} data-testid="button-apply">
                  {isSaving ? (
                    <>
                      <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                      Applying...
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4" weight="bold" />
                      Apply Pricing
                    </>
                  )}
                </Button>
              </div>
            </div>
          )}

          <div className="flex items-center justify-between mt-6">
            <Button
              variant="outline"
              onClick={goBack}
              disabled={currentStep === 1}
              data-testid="button-prev-step"
            >
              <ArrowLeft className="w-4 h-4" weight="bold" />
              Back
            </Button>
            {currentStep < 4 && (
              <Button
                onClick={goNext}
                disabled={!canProceed}
                data-testid="button-next-step"
              >
                {currentStep === 1 && !selectedDiscom ? "Select DISCOM to continue" : "Continue"}
                <ArrowRight className="w-4 h-4" weight="bold" />
              </Button>
            )}
          </div>
        </div>

        <div className="hidden lg:block">
          <div className="sticky top-6">
            <LivePricingSidebar
              selectedDiscom={selectedDiscom}
              currentPricing={currentPricing}
              newPricing={newPricing}
              baseMargin={baseMargin}
              acMultiplier={acMultiplier}
              dcMultiplier={dcMultiplier}
              reDiscount={reDiscount}
              fleetDiscount={fleetDiscount}
              isValid={isValid}
              step={currentStep}
            />
          </div>
        </div>
      </div>

      <div className="lg:hidden mt-6">
        <details className="card-with-corners" data-testid="mobile-preview-toggle">
          <div className="corner-accents" aria-hidden="true" />
          <summary className="p-4 cursor-pointer text-sm font-semibold flex items-center gap-2">
            <CurrencyInr className="w-4 h-4 text-muted-foreground" weight="duotone" />
            View Live Pricing Preview
          </summary>
          <div className="px-4 pb-4">
            <LivePricingSidebar
              selectedDiscom={selectedDiscom}
              currentPricing={currentPricing}
              newPricing={newPricing}
              baseMargin={baseMargin}
              acMultiplier={acMultiplier}
              dcMultiplier={dcMultiplier}
              reDiscount={reDiscount}
              fleetDiscount={fleetDiscount}
              isValid={isValid}
              step={currentStep}
            />
          </div>
        </details>
      </div>
    </div>
  );
}
