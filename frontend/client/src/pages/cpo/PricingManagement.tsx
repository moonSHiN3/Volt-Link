import { useState, useMemo, useCallback, useEffect } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import {
  CurrencyInr,
  WarningCircle,
  UploadSimple,
  DownloadSimple,
  Lightning,
  Leaf,
  UsersThree,
  MapPin,
  Minus,
  Plus,
  CalendarBlank,
  Info,
  Sliders,
  Tag,
  FileArrowUp,
  Fire,
  Clock,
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
  rates: { coal: number; solar: number; wind: number; hydro: number; peakSurcharge: number };
  peakHours: string;
  guardrails: {
    marginMin: number;
    marginMax: number;
    acMultiplierMin: number;
    acMultiplierMax: number;
    dcMultiplierMin: number;
    dcMultiplierMax: number;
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
      rates: { coal: 6.50, solar: 4.80, wind: 4.60, hydro: 5.20, peakSurcharge: 2.00 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
    {
      id: "HESCOM",
      name: "Hubli Electricity Supply Company",
      shortName: "HESCOM",
      rates: { coal: 5.80, solar: 4.20, wind: 4.00, hydro: 4.60, peakSurcharge: 1.80 },
      peakHours: "17:00 – 21:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, fleetDiscountMax: 22 },
    },
  ],
  Delhi: [
    {
      id: "BSES-Y",
      name: "BSES Yamuna Power Limited",
      shortName: "BSES Yamuna",
      rates: { coal: 7.20, solar: 5.40, wind: 5.20, hydro: 5.80, peakSurcharge: 2.50 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 22, marginMax: 55, acMultiplierMin: 0.9, acMultiplierMax: 1.6, dcMultiplierMin: 1.3, dcMultiplierMax: 2.2, fleetDiscountMax: 28 },
    },
    {
      id: "BSES-R",
      name: "BSES Rajdhani Power Limited",
      shortName: "BSES Rajdhani",
      rates: { coal: 7.00, solar: 5.20, wind: 5.00, hydro: 5.60, peakSurcharge: 2.30 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 20, marginMax: 52, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
    {
      id: "TPDDL",
      name: "Tata Power Delhi Distribution",
      shortName: "TPDDL",
      rates: { coal: 6.80, solar: 5.00, wind: 4.80, hydro: 5.40, peakSurcharge: 2.10 },
      peakHours: "14:00 – 17:00, 22:00 – 01:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
  ],
  Mumbai: [
    {
      id: "MSEDCL",
      name: "Maharashtra State Electricity Distribution",
      shortName: "MSEDCL",
      rates: { coal: 7.50, solar: 5.60, wind: 5.40, hydro: 6.00, peakSurcharge: 2.50 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 22, marginMax: 55, acMultiplierMin: 0.85, acMultiplierMax: 1.6, dcMultiplierMin: 1.3, dcMultiplierMax: 2.2, fleetDiscountMax: 28 },
    },
    {
      id: "BEST",
      name: "Brihanmumbai Electric Supply",
      shortName: "BEST",
      rates: { coal: 7.10, solar: 5.30, wind: 5.10, hydro: 5.70, peakSurcharge: 2.20 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
  ],
  Chennai: [
    {
      id: "TANGEDCO",
      name: "Tamil Nadu Generation and Distribution",
      shortName: "TANGEDCO",
      rates: { coal: 6.00, solar: 4.40, wind: 4.20, hydro: 4.80, peakSurcharge: 1.80 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, fleetDiscountMax: 22 },
    },
  ],
  Hyderabad: [
    {
      id: "TSSPDCL",
      name: "Telangana Southern Power Distribution",
      shortName: "TSSPDCL",
      rates: { coal: 6.20, solar: 4.50, wind: 4.30, hydro: 4.90, peakSurcharge: 1.90 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, fleetDiscountMax: 22 },
    },
  ],
  Pune: [
    {
      id: "MSEDCL-P",
      name: "MSEDCL Pune Circle",
      shortName: "MSEDCL Pune",
      rates: { coal: 7.00, solar: 5.20, wind: 5.00, hydro: 5.60, peakSurcharge: 2.20 },
      peakHours: "18:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
  ],
  Kolkata: [
    {
      id: "WBSEDCL",
      name: "West Bengal State Electricity Distribution",
      shortName: "WBSEDCL",
      rates: { coal: 6.40, solar: 4.50, wind: 4.30, hydro: 4.90, peakSurcharge: 1.90 },
      peakHours: "17:00 – 21:00",
      guardrails: { marginMin: 18, marginMax: 45, acMultiplierMin: 0.8, acMultiplierMax: 1.4, dcMultiplierMin: 1.1, dcMultiplierMax: 1.8, fleetDiscountMax: 20 },
    },
  ],
  Noida: [
    {
      id: "PVVNL",
      name: "Purvanchal Vidyut Vitaran Nigam",
      shortName: "PVVNL",
      rates: { coal: 6.60, solar: 4.70, wind: 4.50, hydro: 5.10, peakSurcharge: 2.00 },
      peakHours: "17:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 48, acMultiplierMin: 0.8, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 22 },
    },
  ],
  Gurgaon: [
    {
      id: "DHBVN",
      name: "Dakshin Haryana Bijli Vitran Nigam",
      shortName: "DHBVN",
      rates: { coal: 7.10, solar: 5.10, wind: 4.90, hydro: 5.50, peakSurcharge: 2.30 },
      peakHours: "14:00 – 17:00, 19:00 – 22:00",
      guardrails: { marginMin: 20, marginMax: 50, acMultiplierMin: 0.85, acMultiplierMax: 1.5, dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25 },
    },
  ],
};

const CITIES = Object.keys(CITY_DISCOMS).sort();

const FLEET_PARTNERS = [
  { id: "tata-motors", name: "Tata Motors Fleet" },
  { id: "mahindra-ev", name: "Mahindra EV" },
  { id: "ola-electric", name: "Ola Electric" },
  { id: "blu-smart", name: "BluSmart Mobility" },
  { id: "lithium-urban", name: "Lithium Urban" },
];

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
  disabled?: boolean;
}

function StepperField({ label, value, onChange, min, max, step = 1, unit = "%", icon: Icon, tooltip, disabled }: StepperFieldProps) {
  const fmt = (v: number) => (step < 1 ? v.toFixed(1) : String(v));
  const [inputValue, setInputValue] = useState(fmt(value));
  const [isFocused, setIsFocused] = useState(false);

  const handleInputChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    setInputValue(e.target.value);
  }, []);

  const handleInputBlur = useCallback(() => {
    setIsFocused(false);
    const parsed = parseFloat(inputValue);
    if (!isNaN(parsed)) {
      const clamped = Math.min(max, Math.max(min, Number(parsed.toFixed(2))));
      onChange(clamped);
      setInputValue(fmt(clamped));
    } else {
      setInputValue(fmt(value));
    }
  }, [inputValue, min, max, value, onChange, fmt]);

  const handleInputKeyDown = useCallback((e: React.KeyboardEvent) => {
    if (e.key === "Enter") (e.target as HTMLInputElement).blur();
  }, []);

  useEffect(() => {
    if (!isFocused) setInputValue(fmt(value));
  }, [value, isFocused]);

  const decrement = useCallback(() => {
    const next = Math.max(min, Number((value - step).toFixed(2)));
    onChange(next);
  }, [value, min, step, onChange]);

  const increment = useCallback(() => {
    const next = Math.min(max, Number((value + step).toFixed(2)));
    onChange(next);
  }, [value, max, step, onChange]);

  const handleSliderChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const v = Number(parseFloat(e.target.value).toFixed(2));
    onChange(v);
  }, [onChange]);

  return (
    <div className={cn("p-4 rounded-lg bg-muted/20 border border-border/30", disabled && "opacity-50 pointer-events-none")}>
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em]">{label}</span>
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
            disabled={disabled || value <= min}
            aria-label={`Decrease ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-dec-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
          >
            <Minus className="w-3.5 h-3.5" weight="bold" />
          </button>
          <div className="min-w-[72px] h-8 rounded-md border border-border/50 bg-background flex items-center justify-center px-2 stepper-input-wrap" aria-live="polite">
            <input
              type="text"
              value={isFocused ? inputValue : `${fmt(value)}${unit}`}
              onChange={handleInputChange}
              onFocus={(e) => { setIsFocused(true); setInputValue(fmt(value)); e.target.select(); }}
              onBlur={handleInputBlur}
              onKeyDown={handleInputKeyDown}
              className="stepper-value-input w-full bg-transparent text-center text-base font-bold font-display tabular-nums outline-none border-none"
              data-testid={`input-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
            />
          </div>
          <button
            onClick={increment}
            disabled={disabled || value >= max}
            aria-label={`Increase ${label}`}
            className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
            data-testid={`btn-inc-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
          >
            <Plus className="w-3.5 h-3.5" weight="bold" />
          </button>
        </div>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={handleSliderChange}
        className="stepper-range-slider w-full"
        style={{ "--slider-fill": `${((value - min) / (max - min)) * 100}%` } as React.CSSProperties}
        disabled={disabled}
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground mt-[12px]">
        <span className="text-[14px] font-medium">{fmt(min)}{unit}</span>
        <span className="text-[14px] font-medium">DISCOM max: {fmt(max)}{unit}</span>
      </div>
    </div>
  );
}

type SourceColor = "slate" | "eco-green" | "cyan" | "teal";

const SOURCE_COLOR_MAP: Record<SourceColor, { bg: string; text: string; icon: typeof Fire | typeof Leaf }> = {
  slate: { bg: "bg-slate-500/10", text: "text-slate-400", icon: Fire },
  "eco-green": { bg: "bg-eco-green-500/10", text: "text-eco-green-500", icon: Leaf },
  cyan: { bg: "bg-cyan-500/10", text: "text-cyan-500", icon: Leaf },
  teal: { bg: "bg-teal-500/10", text: "text-teal-500", icon: Leaf },
};

function InlinePriceRow({
  label,
  newPrice,
  color = "slate",
}: {
  label: string;
  newPrice: number;
  color?: SourceColor;
}) {
  const scheme = SOURCE_COLOR_MAP[color];
  const Icon = scheme.icon;
  return (
    <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
      <div className="flex items-center gap-2">
        <div className={cn("w-6 h-6 rounded-md flex items-center justify-center flex-shrink-0", scheme.bg)}>
          <Icon className={cn("w-3.5 h-3.5", scheme.text)} weight="duotone" />
        </div>
        <span className="text-sm font-heading text-[#a8b8c2]">{label}</span>
      </div>
      <span className="text-sm font-bold font-display tabular-nums text-foreground">₹{newPrice.toFixed(2)}/kWh</span>
    </div>
  );
}

function DemandBar({ sessions, maxSessions, demand, compact }: { sessions: number; maxSessions: number; demand: string; compact?: boolean }) {
  const pct = maxSessions > 0 ? (sessions / maxSessions) * 100 : 0;
  const barColor = demand === "High" ? "bg-red-500/70" : demand === "Medium" ? "bg-amber-500/60" : "bg-eco-green-500/50";
  return (
    <div className="flex flex-col items-center gap-1 flex-1">
      <span className="font-heading tabular-nums text-[14px] font-medium" style={{ color: "#A8B8C2" }}>{sessions}</span>
      <div className="w-full h-16 rounded-sm bg-muted/30 overflow-hidden" style={{ position: "relative" }}>
        <div
          className={cn("absolute bottom-0 left-0 right-0 rounded-sm transition-all duration-300", barColor)}
          style={{ height: `${pct}%` }}
        />
      </div>
    </div>
  );
}

export default function PricingManagement() {
  usePageEnter();
  const { toast } = useToast();
  const { data: bookingsAnalytics } = useCpoBookingsAnalytics();
  const demandForecast = bookingsAnalytics?.demandForecast ?? [];

  const [selectedCity, setSelectedCity] = useState<string>("");
  const [selectedDiscomId, setSelectedDiscomId] = useState<string>("");
  const [forecastRange, setForecastRange] = useState<"7d" | "30d">("7d");
  const [isSaving, setIsSaving] = useState(false);

  const [sourceMargins, setSourceMargins] = useState({ coal: 40, solar: 28, wind: 26, hydro: 30 });
  const [acMultiplier, setAcMultiplier] = useState(1.0);
  const [dcMultiplier, setDcMultiplier] = useState(1.5);
  const [fleetPartnerDiscounts, setFleetPartnerDiscounts] = useState<Record<string, number>>(
    () => Object.fromEntries(FLEET_PARTNERS.map((p) => [p.id, 13]))
  );
  const fleetDiscount = useMemo(
    () => Math.max(...Object.values(fleetPartnerDiscounts), 0),
    [fleetPartnerDiscounts]
  );
  const updatePartnerDiscount = useCallback((partnerId: string, val: number) => {
    setFleetPartnerDiscounts((prev) => ({ ...prev, [partnerId]: val }));
  }, []);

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
      const midMargin = Math.round((g.marginMin + g.marginMax) / 2);
      setSourceMargins({
        coal: Math.min(g.marginMax, midMargin + 5),
        solar: Math.max(g.marginMin, midMargin - 7),
        wind: Math.max(g.marginMin, midMargin - 9),
        hydro: Math.max(g.marginMin, midMargin - 5),
      });
      setAcMultiplier(Number(((g.acMultiplierMin + g.acMultiplierMax) / 2).toFixed(1)));
      setDcMultiplier(Number(((g.dcMultiplierMin + g.dcMultiplierMax) / 2).toFixed(1)));
      const baseFleet = Math.round(g.fleetDiscountMax / 2);
      setFleetPartnerDiscounts(
        Object.fromEntries(FLEET_PARTNERS.map((p, i) => [p.id, Math.max(5, baseFleet - i * 2)]))
      );
    }
  }, [selectedCity]);

  const discomRates = selectedDiscom?.rates ?? { coal: 0, solar: 0, wind: 0, hydro: 0, peakSurcharge: 0 };
  const guardrails = selectedDiscom?.guardrails ?? {
    marginMin: 20, marginMax: 50, acMultiplierMin: 0.8, acMultiplierMax: 1.5,
    dcMultiplierMin: 1.2, dcMultiplierMax: 2.0, fleetDiscountMax: 25,
  };

  const currentPricing = useMemo(() => {
    if (!selectedDiscom) return { acCoal: 0, acSolar: 0, acWind: 0, acHydro: 0, dcCoal: 0, dcSolar: 0, dcWind: 0, dcHydro: 0 };
    const r = selectedDiscom.rates;
    return {
      acCoal: Number((r.coal * 1.35 * 1.0).toFixed(2)),
      acSolar: Number((r.solar * 1.35 * 0.9).toFixed(2)),
      acWind: Number((r.wind * 1.35 * 0.9).toFixed(2)),
      acHydro: Number((r.hydro * 1.35 * 0.9).toFixed(2)),
      dcCoal: Number((r.coal * 1.35 * 1.5).toFixed(2)),
      dcSolar: Number((r.solar * 1.35 * 1.5 * 0.9).toFixed(2)),
      dcWind: Number((r.wind * 1.35 * 1.5 * 0.9).toFixed(2)),
      dcHydro: Number((r.hydro * 1.35 * 1.5 * 0.9).toFixed(2)),
    };
  }, [selectedDiscom]);

  const newPricing = useMemo(() => {
    return calculateNewPricing({ discomRates, sourceMargins, acMultiplier, dcMultiplier, fleetDiscount });
  }, [discomRates, sourceMargins, acMultiplier, dcMultiplier, fleetDiscount]);

  const validationErrors = useMemo(() => {
    if (!selectedDiscom) return [];
    const g = guardrails;
    const errors: string[] = [];
    const marginSources = [
      { name: "Coal", value: sourceMargins.coal },
      { name: "Solar", value: sourceMargins.solar },
      { name: "Wind", value: sourceMargins.wind },
      { name: "Hydro", value: sourceMargins.hydro },
    ];
    marginSources.forEach(({ name, value }) => {
      if (value < g.marginMin) errors.push(`${name} margin must be at least ${g.marginMin}%`);
      if (value > g.marginMax) errors.push(`${name} margin cannot exceed ${g.marginMax}%`);
    });
    if (acMultiplier < g.acMultiplierMin) errors.push(`AC multiplier must be at least ${g.acMultiplierMin}x`);
    if (acMultiplier > g.acMultiplierMax) errors.push(`AC multiplier cannot exceed ${g.acMultiplierMax}x`);
    if (dcMultiplier < g.dcMultiplierMin) errors.push(`DC multiplier must be at least ${g.dcMultiplierMin}x`);
    if (dcMultiplier > g.dcMultiplierMax) errors.push(`DC multiplier cannot exceed ${g.dcMultiplierMax}x`);
    const overLimitPartners = FLEET_PARTNERS.filter((p) => (fleetPartnerDiscounts[p.id] ?? 0) > g.fleetDiscountMax);
    if (overLimitPartners.length > 0) errors.push(`Fleet partner discount cannot exceed ${g.fleetDiscountMax}%`);
    return errors;
  }, [selectedDiscom, guardrails, sourceMargins, acMultiplier, dcMultiplier, fleetPartnerDiscounts]);

  const isValid = validationErrors.length === 0;

  const handleSave = async (applyNow: boolean) => {
    if (!isValid || !selectedDiscom) return;
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSaving(false);

    if (applyNow) {
      toast({ variant: "success", title: "Pricing Applied", description: `New pricing applied to all ${selectedCity} stations under ${selectedDiscom.shortName}.` });
    } else {
      toast({ variant: "success", title: "Draft Saved", description: "Pricing configuration saved as draft." });
    }
  };

  const forecast30d = useMemo(() => {
    if (demandForecast.length === 0) return [];
    const days = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
    const result = [];
    for (let i = 0; i < 30; i++) {
      const base = demandForecast[i % demandForecast.length];
      const variance = 0.8 + Math.random() * 0.4;
      const sessions = Math.round(base.sessions * variance);
      const demand = sessions > 170 ? "High" : sessions > 140 ? "Medium" : "Low";
      const date = new Date();
      date.setDate(date.getDate() + i);
      result.push({
        date: date.toISOString().split("T")[0],
        day: days[date.getDay()],
        sessions,
        demand,
      });
    }
    return result;
  }, [demandForecast]);

  const activeForecast = forecastRange === "7d" ? demandForecast : forecast30d;
  const maxSessions = useMemo(() => Math.max(...activeForecast.map((f: any) => f.sessions), 1), [activeForecast]);

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
          Pricing Management
        </h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Configure charging rates with real-time pricing feedback
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[1fr_340px] gap-6 lg:items-start">
        <div className="min-w-0 space-y-6">

        <div className="card-with-corners p-5" data-testid="section-region">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2 flex items-center gap-2">
            <MapPin className="w-5 h-5 text-muted-foreground" weight="duotone" />
            Region & DISCOM
          </h3>
          <p className="text-sm text-muted-foreground mb-5 pl-7">Choose a city and distribution company to configure pricing</p>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pl-7">
            <div>
              <label className="text-sm font-semibold text-muted-foreground tracking-[0.02em] mb-2 block">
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
              <label className="text-sm font-semibold text-muted-foreground tracking-[0.02em] mb-2 block">
                Distribution Company
              </label>
              <Select value={selectedDiscomId} onValueChange={handleDiscomChange} disabled={!selectedCity}>
                <SelectTrigger className={cn("h-11", !selectedCity && "opacity-50")} data-testid="select-discom">
                  <SelectValue placeholder={selectedCity ? "Select DISCOM" : "Select a city first"}>
                    {selectedDiscom ? selectedDiscom.shortName : undefined}
                  </SelectValue>
                </SelectTrigger>
                <SelectContent>
                  {availableDiscoms.map((d) => (
                    <SelectItem key={d.id} value={d.id} data-testid={`option-discom-${d.id.toLowerCase()}`}>
                      <div className="flex flex-col">
                        <span className="font-semibold">{d.shortName}</span>
                        <span className="text-xs text-muted-foreground">{d.name}</span>
                      </div>
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          {selectedDiscom && (
            <div className="mt-5 pt-5 border-t border-border/30 pl-7">
              <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-slate-500/10 flex items-center justify-center">
                    <Fire weight="duotone" className="w-4 h-4 text-slate-400" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-400 font-heading">Coal (Non-RE)</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">₹{discomRates.coal.toFixed(2)}</span><span className="text-xs font-heading text-muted-foreground/70 ml-0.5">/kWh</span></p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-eco-green-500/10 flex items-center justify-center">
                    <Leaf weight="duotone" className="w-4 h-4 text-eco-green-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-eco-green-500 font-heading">Solar (RE)</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">₹{discomRates.solar.toFixed(2)}</span><span className="text-xs font-heading text-muted-foreground/70 ml-0.5">/kWh</span></p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-cyan-500/10 flex items-center justify-center">
                    <Leaf weight="duotone" className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-500 font-heading">Wind (RE)</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">₹{discomRates.wind.toFixed(2)}</span><span className="text-xs font-heading text-muted-foreground/70 ml-0.5">/kWh</span></p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-teal-500/10 flex items-center justify-center">
                    <Leaf weight="duotone" className="w-4 h-4 text-teal-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-teal-500 font-heading">Hydro (RE)</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">₹{discomRates.hydro.toFixed(2)}</span><span className="text-xs font-heading text-muted-foreground/70 ml-0.5">/kWh</span></p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-amber-500/10 flex items-center justify-center">
                    <Lightning weight="duotone" className="w-4 h-4 text-amber-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-amber-500 font-heading">Peak Surcharge</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">+₹{discomRates.peakSurcharge.toFixed(2)}</span><span className="text-xs font-heading text-muted-foreground/70 ml-0.5">/kWh</span></p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-cyan-500/10 flex items-center justify-center">
                    <Clock weight="duotone" className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-500 font-heading">Peak Hours</p>
                    <p className="text-muted-foreground mt-0.5"><span className="text-base font-bold font-display tabular-nums">{selectedDiscom.peakHours}</span></p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeForecast.length > 0 && selectedDiscom && (
            <div className="mt-5 pt-5 border-t border-border/30 pl-7">
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <CalendarBlank className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span className="text-sm font-semibold text-muted-foreground font-heading tracking-[0.02em]">
                    Demand Forecast for {selectedDiscom.shortName}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <div className="flex items-center gap-4 mr-3">
                    <div className="flex items-center gap-1.5 text-sm font-heading" style={{ color: "#A8B8C2" }}><span className="w-2.5 h-2.5 rounded-full bg-eco-green-500" />Low</div>
                    <div className="flex items-center gap-1.5 text-sm font-heading" style={{ color: "#A8B8C2" }}><span className="w-2.5 h-2.5 rounded-full bg-amber-500" />Med</div>
                    <div className="flex items-center gap-1.5 text-sm font-heading" style={{ color: "#A8B8C2" }}><span className="w-2.5 h-2.5 rounded-full bg-red-500" />High</div>
                  </div>
                  <div className="flex items-center gap-1" data-testid="filter-forecast-range">
                    <button
                      onClick={() => setForecastRange("7d")}
                      className={cn("tab-button", forecastRange === "7d" && "active")}
                      data-testid="button-forecast-7d"
                    >
                      7D
                    </button>
                    <button
                      onClick={() => setForecastRange("30d")}
                      className={cn("tab-button", forecastRange === "30d" && "active")}
                      data-testid="button-forecast-30d"
                    >
                      30D
                    </button>
                  </div>
                </div>
              </div>
              <div className={cn(
                "h-[120px]",
                forecastRange === "30d" && "overflow-x-auto pb-2 -mx-1 px-1"
              )} style={forecastRange === "30d" ? { scrollbarWidth: "thin", scrollbarColor: "hsl(var(--border) / 0.3) transparent" } : undefined}>
                <div className={cn(
                  "flex h-full",
                  forecastRange === "7d" ? "gap-2" : "gap-1.5"
                )} style={forecastRange === "30d" ? { minWidth: `${30 * 44}px` } : undefined}>
                  {activeForecast.map((f: any, i: number) => (
                    <div key={i} className={cn("flex flex-col items-center gap-1", forecastRange === "7d" ? "flex-1" : "w-10 flex-shrink-0")} data-testid={`forecast-bar-${i}`}>
                      <DemandBar sessions={f.sessions} maxSessions={maxSessions} demand={f.demand} compact={forecastRange === "30d"} />
                      <span className={cn("font-heading tabular-nums", forecastRange === "7d" ? "text-sm" : "text-xs")} style={{ color: "#A8B8C2" }}>
                        {forecastRange === "7d" ? f.day.slice(0, 3) : f.date.slice(8)}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
              <p className="text-sm text-muted-foreground mt-3 font-heading">Predicted sessions/day based on historical booking patterns</p>
            </div>
          )}
        </div>

        <div className="card-with-corners p-5" data-testid="section-margins">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2 flex items-center gap-2">
            <Sliders className="w-5 h-5 text-muted-foreground" weight="duotone" />
            Margins & Multipliers
          </h3>
          <p className="text-sm text-muted-foreground mb-5 pl-7">
            {selectedDiscom
              ? `Set your margin on top of ${selectedDiscom.shortName} base rates and differentiate AC vs DC pricing`
              : "Select a DISCOM above to configure margins and multipliers"}
          </p>

          <div className="space-y-4 pl-7">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <StepperField
                label="Coal Margin"
                value={sourceMargins.coal}
                onChange={(v) => setSourceMargins((p) => ({ ...p, coal: v }))}
                min={guardrails.marginMin}
                max={guardrails.marginMax}
                tooltip="Margin on coal (Non-RE) base rate"
                disabled={!selectedDiscom}
              />
              <StepperField
                label="Solar Margin"
                value={sourceMargins.solar}
                onChange={(v) => setSourceMargins((p) => ({ ...p, solar: v }))}
                min={guardrails.marginMin}
                max={guardrails.marginMax}
                tooltip="Margin on solar (RE) base rate"
                disabled={!selectedDiscom}
              />
              <StepperField
                label="Wind Margin"
                value={sourceMargins.wind}
                onChange={(v) => setSourceMargins((p) => ({ ...p, wind: v }))}
                min={guardrails.marginMin}
                max={guardrails.marginMax}
                tooltip="Margin on wind (RE) base rate"
                disabled={!selectedDiscom}
              />
              <StepperField
                label="Hydro Margin"
                value={sourceMargins.hydro}
                onChange={(v) => setSourceMargins((p) => ({ ...p, hydro: v }))}
                min={guardrails.marginMin}
                max={guardrails.marginMax}
                tooltip="Margin on hydro (RE) base rate"
                disabled={!selectedDiscom}
              />
            </div>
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
                disabled={!selectedDiscom}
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
                disabled={!selectedDiscom}
              />
            </div>
          </div>

        </div>

        <div className="card-with-corners p-5" data-testid="section-discounts">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2 flex items-center gap-2">
            <Tag className="w-5 h-5 text-muted-foreground" weight="duotone" />
            Customer Discounts
          </h3>
          <p className="text-sm text-muted-foreground mb-5 pl-7">
            {selectedDiscom
              ? "Configure targeted discounts for fleet partners"
              : "Select a DISCOM above to configure fleet discounts"}
          </p>

          <div className="pl-7">
            <div className={cn("p-4 rounded-lg bg-muted/20 border border-border/30", !selectedDiscom && "opacity-50 pointer-events-none")}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em]">Fleet Partner Discounts</span>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <button type="button" className="inline-flex" aria-label="Info about Fleet Partner Discounts">
                        <Info className="w-3.5 h-3.5 text-muted-foreground" weight="duotone" />
                      </button>
                    </TooltipTrigger>
                    <TooltipContent side="top" className="max-w-[220px] text-left">Individual discount rates for each fleet partner</TooltipContent>
                  </Tooltip>
                </div>
                <span className="text-muted-foreground font-heading text-[14px] font-medium">Max: {guardrails.fleetDiscountMax}%</span>
              </div>
              <div className="space-y-2">
                {FLEET_PARTNERS.map((partner) => {
                  const disc = fleetPartnerDiscounts[partner.id] ?? 0;
                  return (
                    <div key={partner.id} className="flex items-center justify-between gap-3 p-2.5 rounded-md bg-[rgba(4,12,16,0.5)] border border-border/20" data-testid={`partner-discount-${partner.id}`}>
                      <span className="text-sm text-foreground truncate min-w-0">{partner.name}</span>
                      <div className="flex items-center gap-2 flex-shrink-0">
                        <button
                          onClick={() => updatePartnerDiscount(partner.id, Math.max(0, disc - 1))}
                          disabled={disc <= 0}
                          className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={`Decrease ${partner.name} discount`}
                        >
                          <Minus className="w-3.5 h-3.5" weight="bold" />
                        </button>
                        <div className="stepper-input-wrap min-w-[72px] h-8 rounded-md border border-border/50 bg-background flex items-center justify-center px-2">
                          <input
                            type="text"
                            value={`${disc}%`}
                            onChange={(e) => {
                              const v = parseInt(e.target.value.replace(/[^0-9]/g, ""));
                              if (!isNaN(v)) updatePartnerDiscount(partner.id, Math.min(guardrails.fleetDiscountMax, Math.max(0, v)));
                            }}
                            onFocus={(e) => { e.target.value = String(disc); e.target.select(); }}
                            onBlur={(e) => { e.target.value = `${fleetPartnerDiscounts[partner.id] ?? 0}%`; }}
                            className="stepper-value-input w-full bg-transparent text-center text-base font-bold font-display tabular-nums outline-none border-none"
                            data-testid={`input-partner-${partner.id}`}
                          />
                        </div>
                        <button
                          onClick={() => updatePartnerDiscount(partner.id, Math.min(guardrails.fleetDiscountMax, disc + 1))}
                          disabled={disc >= guardrails.fleetDiscountMax}
                          className="w-8 h-8 rounded-md border border-border/50 bg-muted/30 flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/60 transition-colors disabled:opacity-30 disabled:cursor-not-allowed"
                          aria-label={`Increase ${partner.name} discount`}
                        >
                          <Plus className="w-3.5 h-3.5" weight="bold" />
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

        </div>

        {/* Bulk Update section - hidden for now, may be re-enabled later
        <div className="card-with-corners p-5" data-testid="section-csv">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading mb-2 flex items-center gap-2">
            <FileArrowUp className="w-5 h-5 text-muted-foreground" weight="duotone" />
            Bulk Update
          </h3>
          <p className="text-sm text-muted-foreground mb-4 pl-7">
            Upload a CSV file to set custom pricing for multiple stations at once
          </p>
          <div className="flex items-center gap-3 pl-7">
            <Button variant="outline" disabled={!selectedDiscom} data-testid="button-download-template">
              <DownloadSimple className="w-4 h-4" weight="bold" />
              Download Template
            </Button>
            <Button variant="outline" disabled={!selectedDiscom} data-testid="button-upload-csv">
              <UploadSimple className="w-4 h-4" weight="bold" />
              Upload CSV
            </Button>
          </div>
        </div>
        */}

        {selectedDiscom && !isValid && (
          <div className="card-with-corners p-4 bg-red-500/10 border border-red-500/20" data-testid="validation-errors">
            <div className="corner-accents" aria-hidden="true" />
            <div className="flex items-start gap-3">
              <WarningCircle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" weight="fill" />
              <div>
                <h4 className="text-sm font-semibold text-red-500 mb-1">Invalid Configuration</h4>
                <ul className="text-sm text-muted-foreground space-y-1">
                  {validationErrors.map((err, i) => (
                    <li key={i}>• {err}</li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        )}

        </div>

        <div className="hidden lg:block self-start" style={{ position: 'sticky', top: '0.5rem', maxHeight: 'calc(100vh - 1rem)', overflowY: 'auto' }}>
          <div>
            <div className="card-with-corners p-5 flex flex-col" data-testid="sidebar-live-preview">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-5">
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Live Preview</h3>
                {selectedDiscom && !isValid && (
                  <div className="px-2.5 py-1 rounded-md text-xs font-semibold font-heading tracking-[0.02em] bg-red-500/10 text-red-500 border border-red-500/25">
                    Out of bounds
                  </div>
                )}
              </div>

              {!selectedDiscom ? (
                <div className="flex flex-col items-center justify-center text-center min-h-[380px]">
                  <CurrencyInr className="w-10 h-10 text-muted-foreground opacity-30 mb-3" weight="duotone" />
                  <p className="text-sm font-heading font-semibold text-[#a8b8c2]">No DISCOM selected</p>
                  <p className="mt-1 text-[14px] text-[#a8b8c2]">Pick a region and DISCOM to preview rates</p>
                </div>
              ) : (
                <>
                <div className="space-y-4 overflow-y-auto max-h-[calc(100vh-400px)] pr-1">
                  <div className="text-muted-foreground uppercase tracking-wide font-heading text-[14px] font-medium">
                    {selectedDiscom.shortName} · Source-level rates
                  </div>

                  <div>
                    <div className="text-sm text-muted-foreground font-heading font-medium tracking-[0.02em] mb-2">
                      AC Charging
                    </div>
                    <div className="space-y-2">
                      <InlinePriceRow label="Coal" newPrice={newPricing.acCoal} color="slate" />
                      <InlinePriceRow label="Solar" newPrice={newPricing.acSolar} color="eco-green" />
                      <InlinePriceRow label="Wind" newPrice={newPricing.acWind} color="cyan" />
                      <InlinePriceRow label="Hydro" newPrice={newPricing.acHydro} color="teal" />
                    </div>
                  </div>

                  <div className="border-t border-[#243038]" />

                  <div>
                    <div className="text-sm text-muted-foreground font-heading font-medium tracking-[0.02em] mb-2">
                      DC Fast Charging
                    </div>
                    <div className="space-y-2">
                      <InlinePriceRow label="Coal" newPrice={newPricing.dcCoal} color="slate" />
                      <InlinePriceRow label="Solar" newPrice={newPricing.dcSolar} color="eco-green" />
                      <InlinePriceRow label="Wind" newPrice={newPricing.dcWind} color="cyan" />
                      <InlinePriceRow label="Hydro" newPrice={newPricing.dcHydro} color="teal" />
                    </div>
                  </div>

                  <div className="border-t border-[#243038]" />

                  <div>
                    <div className="text-sm text-muted-foreground font-heading font-medium tracking-[0.02em] mb-2">
                      Your Configuration
                    </div>
                    <div className="space-y-2">
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">Coal Margin</span>
                        <span className="text-sm font-bold font-display tabular-nums text-foreground">{sourceMargins.coal}%</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">Solar Margin</span>
                        <span className="text-sm font-bold font-display tabular-nums text-eco-green-500">{sourceMargins.solar}%</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">Wind Margin</span>
                        <span className="text-sm font-bold font-display tabular-nums text-cyan-500">{sourceMargins.wind}%</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">Hydro Margin</span>
                        <span className="text-sm font-bold font-display tabular-nums text-teal-500">{sourceMargins.hydro}%</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">AC Multiplier</span>
                        <span className="text-sm font-bold font-display tabular-nums text-foreground">{acMultiplier.toFixed(1)}x</span>
                      </div>
                      <div className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                        <span className="text-sm text-muted-foreground font-heading">DC Multiplier</span>
                        <span className="text-sm font-bold font-display tabular-nums text-foreground">{dcMultiplier.toFixed(1)}x</span>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-[#243038]" />

                  <div>
                    <div className="text-sm text-muted-foreground font-heading font-medium tracking-[0.02em] mb-2">
                      Fleet Partner Discounts
                    </div>
                    <div className="space-y-2">
                      {FLEET_PARTNERS.map((p) => (
                        <div key={p.id} className="flex items-center justify-between p-2.5 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/20">
                          <span className="text-sm truncate mr-2 font-heading text-[#a8b8c2]">{p.name}</span>
                          <span className="text-sm font-bold font-display tabular-nums text-eco-green-500">{fleetPartnerDiscounts[p.id] ?? 0}% off</span>
                        </div>
                      ))}
                    </div>
                  </div>

                </div>

                <div className="mt-4 -mx-5 -mb-5 px-5 py-4 border-t border-[#243038] bg-[rgba(10,20,25,0.75)] backdrop-blur-[12px]">
                  <Button className="w-full" onClick={() => handleSave(true)} disabled={!isValid || isSaving} data-testid="button-apply">
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                        Applying...
                      </>
                    ) : (
                      "Apply Price"
                    )}
                  </Button>
                </div>
                </>
              )}
            </div>
          </div>
        </div>

        <div className="lg:hidden mt-6">
          {selectedDiscom && (
            <details className="card-with-corners" data-testid="mobile-preview-toggle">
              <div className="corner-accents" aria-hidden="true" />
              <summary className="p-4 cursor-pointer text-sm font-semibold flex items-center gap-2">
                <CurrencyInr className="w-4 h-4 text-muted-foreground" weight="duotone" />
                View Live Preview & Apply
              </summary>
              <div className="px-4 pb-4 space-y-4">
                <div className="space-y-2">
                  <InlinePriceRow label="AC Coal" newPrice={newPricing.acCoal} color="slate" />
                  <InlinePriceRow label="AC Solar" newPrice={newPricing.acSolar} color="eco-green" />
                  <InlinePriceRow label="AC Wind" newPrice={newPricing.acWind} color="cyan" />
                  <InlinePriceRow label="AC Hydro" newPrice={newPricing.acHydro} color="teal" />
                  <InlinePriceRow label="DC Coal" newPrice={newPricing.dcCoal} color="slate" />
                  <InlinePriceRow label="DC Solar" newPrice={newPricing.dcSolar} color="eco-green" />
                  <InlinePriceRow label="DC Wind" newPrice={newPricing.dcWind} color="cyan" />
                  <InlinePriceRow label="DC Hydro" newPrice={newPricing.dcHydro} color="teal" />
                </div>
                <div className="space-y-2">
                  <Button className="w-full" onClick={() => handleSave(true)} disabled={!isValid || isSaving} data-testid="button-apply-mobile">
                    {isSaving ? (
                      <>
                        <div className="w-4 h-4 border-2 border-current/30 border-t-current rounded-full animate-spin" />
                        Applying...
                      </>
                    ) : (
                      "Apply Price"
                    )}
                  </Button>
                </div>
              </div>
            </details>
          )}
        </div>
      </div>
    </div>
  );
}
