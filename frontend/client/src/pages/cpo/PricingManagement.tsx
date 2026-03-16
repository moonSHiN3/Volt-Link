import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown } from "lucide-react";
import {
  CurrencyInr,
  WarningCircle,
  Check,
  UploadSimple,
  DownloadSimple,
  Eye,
  EyeSlash,
  FloppyDisk,
  Lightning,
  Leaf,
  UsersThree,
} from "@phosphor-icons/react";
import { useToast } from "@/hooks/use-toast";
import { useCpoPricingBase, useCpoBookingsAnalytics } from "@/hooks/useApi";
import { calculateNewPricing } from "@/shared/pricing-utils";
import { CalendarBlank } from "@phosphor-icons/react";

type PricingMode = "bulk" | "per-station";

const GUARDRAILS = {
  marginMin: 20,
  marginMax: 50,
  acMultiplierMin: 0.8,
  acMultiplierMax: 1.5,
  dcMultiplierMin: 1.2,
  dcMultiplierMax: 2.0,
  reDiscountMax: 20,
  fleetDiscountMax: 25,
};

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
        {isIncrease ? <TrendingUp className="w-3 h-3 inline mr-1" /> : <TrendingDown className="w-3 h-3 inline mr-1" />}
        {isIncrease ? "+" : ""}
        {change.toFixed(1)}% change
      </div>
    </div>
  );
}

interface SliderFieldProps {
  label: string;
  value: number;
  onChange: (v: number) => void;
  min: number;
  max: number;
  step?: number;
  unit?: string;
  color?: string;
  icon?: typeof Leaf;
}

function SliderField({ label, value, onChange, min, max, step = 1, unit = "%", color = "accent-eco-green-500", icon: Icon }: SliderFieldProps) {
  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <label className="text-sm font-semibold flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4" weight="duotone" />}
          {label}
        </label>
        <span className="text-xl font-bold font-display tabular-nums">
          {step < 1 ? value.toFixed(1) : value}
          {unit}
        </span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
        className={cn("w-full h-2 bg-muted/40 rounded-lg appearance-none cursor-pointer", color)}
        data-testid={`slider-${label.toLowerCase().replace(/[\s/]+/g, "-")}`}
      />
      <div className="flex items-center justify-between text-xs text-muted-foreground mt-1">
        <span>{step < 1 ? min.toFixed(1) : min}{unit}</span>
        <span>Max: {step < 1 ? max.toFixed(1) : max}{unit}</span>
      </div>
    </div>
  );
}

export default function PricingManagement() {
  usePageEnter();
  const [, navigate] = useLocation();
  const { toast } = useToast();
  const { data: pricingBase } = useCpoPricingBase();
  const { data: bookingsAnalytics } = useCpoBookingsAnalytics();
  const demandForecast = bookingsAnalytics?.demandForecast ?? [];

  const [pricingMode, setPricingMode] = useState<PricingMode>("bulk");
  const [showPreview, setShowPreview] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  const [baseMargin, setBaseMargin] = useState(35);
  const [acMultiplier, setAcMultiplier] = useState(1.0);
  const [dcMultiplier, setDcMultiplier] = useState(1.5);
  const [reDiscount, setReDiscount] = useState(10);
  const [fleetDiscount, setFleetDiscount] = useState(15);

  const discomRates = useMemo(
    () =>
      pricingBase?.discomRates ?? {
        grid: 6.5,
        renewable: 5.2,
        peakSurcharge: 2.0,
      },
    [pricingBase?.discomRates],
  );

  const currentPricing = useMemo(
    () =>
      pricingBase?.current ?? {
        acGrid: 9.5,
        acRenewable: 8.2,
        dcGrid: 14.0,
        dcRenewable: 12.5,
      },
    [pricingBase?.current],
  );

  const newPricing = useMemo(() => {
    return calculateNewPricing({
      discomRates,
      baseMargin,
      acMultiplier,
      dcMultiplier,
      reDiscount,
      fleetDiscount,
    });
  }, [discomRates, baseMargin, acMultiplier, dcMultiplier, reDiscount, fleetDiscount]);

  const validationErrors = useMemo(() => {
    const errors: string[] = [];
    if (baseMargin < GUARDRAILS.marginMin) errors.push(`Base margin must be at least ${GUARDRAILS.marginMin}%`);
    if (baseMargin > GUARDRAILS.marginMax) errors.push(`Base margin cannot exceed ${GUARDRAILS.marginMax}%`);
    if (acMultiplier < GUARDRAILS.acMultiplierMin) errors.push(`AC multiplier must be at least ${GUARDRAILS.acMultiplierMin}x`);
    if (acMultiplier > GUARDRAILS.acMultiplierMax) errors.push(`AC multiplier cannot exceed ${GUARDRAILS.acMultiplierMax}x`);
    if (dcMultiplier < GUARDRAILS.dcMultiplierMin) errors.push(`DC multiplier must be at least ${GUARDRAILS.dcMultiplierMin}x`);
    if (dcMultiplier > GUARDRAILS.dcMultiplierMax) errors.push(`DC multiplier cannot exceed ${GUARDRAILS.dcMultiplierMax}x`);
    if (reDiscount > GUARDRAILS.reDiscountMax) errors.push(`RE discount cannot exceed ${GUARDRAILS.reDiscountMax}%`);
    if (fleetDiscount > GUARDRAILS.fleetDiscountMax) errors.push(`Fleet discount cannot exceed ${GUARDRAILS.fleetDiscountMax}%`);
    return errors;
  }, [baseMargin, acMultiplier, dcMultiplier, reDiscount, fleetDiscount]);

  const isValid = validationErrors.length === 0;

  const handleSave = async (applyNow: boolean) => {
    if (!isValid) return;
    setIsSaving(true);
    await new Promise((resolve) => setTimeout(resolve, 1500));
    setIsSaving(false);

    if (applyNow) {
      toast({ title: "Pricing Applied", description: "New pricing has been applied to all stations." });
      navigate("/revenue");
    } else {
      toast({ title: "Draft Saved", description: "Pricing configuration saved as draft." });
    }
  };

  return (
    <div className="page-container">
      <div className="mb-8">
        <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
          Pricing Management
        </h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Set and update charging rates based on DISCOM pricing, connector types, and customer segments
        </p>
      </div>

      <div className="tab-group mb-8" data-testid="tabs-pricing-mode">
        <button
          className={cn("tab-button", pricingMode === "bulk" && "active")}
          onClick={() => setPricingMode("bulk")}
          data-testid="tab-bulk"
        >
          Bulk Update (All Stations)
        </button>
        <button
          className={cn("tab-button", pricingMode === "per-station" && "active")}
          onClick={() => setPricingMode("per-station")}
          data-testid="tab-per-station"
        >
          Per Station
        </button>
      </div>

      {pricingMode === "bulk" ? (
        <>
          <div className="space-y-6 mb-8">
            <div className="card-with-corners p-6" data-testid="section-discom-rates">
              <div className="corner-accents" />
              <h3 className="text-base font-bold mb-4">DISCOM Base Rates (Reference)</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 rounded-lg bg-muted/30">
                  <div className="text-xs text-muted-foreground mb-1">Grid Power</div>
                  <div className="text-2xl font-bold font-display tabular-nums">₹{discomRates.grid.toFixed(2)}/kWh</div>
                </div>
                <div className="p-4 rounded-lg bg-eco-green-500/10 border border-eco-green-500/20">
                  <div className="text-xs text-muted-foreground mb-1">Renewable Energy</div>
                  <div className="text-2xl font-bold font-display tabular-nums text-eco-green-700 dark:text-eco-green-500">
                    ₹{discomRates.renewable.toFixed(2)}/kWh
                  </div>
                </div>
                <div className="p-4 rounded-lg bg-orange-500/10 border border-orange-500/20">
                  <div className="text-xs text-muted-foreground mb-1">Peak Surcharge</div>
                  <div className="text-2xl font-bold font-display tabular-nums text-orange-600 dark:text-orange-500">
                    +₹{discomRates.peakSurcharge.toFixed(2)}/kWh
                  </div>
                </div>
              </div>
            </div>

            <div className="card-with-corners p-6" data-testid="section-base-margin">
              <div className="corner-accents" />
              <h3 className="text-base font-bold mb-4">Base Margin on DISCOM Rates</h3>
              <SliderField
                label="Margin Percentage"
                value={baseMargin}
                onChange={setBaseMargin}
                min={GUARDRAILS.marginMin}
                max={GUARDRAILS.marginMax}
              />
              <p className="text-sm text-muted-foreground mt-3">
                Your pricing will be DISCOM rate + {baseMargin}% margin
              </p>
            </div>

            <div className="card-with-corners p-6" data-testid="section-multipliers">
              <div className="corner-accents" />
              <h3 className="text-base font-bold mb-4">Connector Type Multipliers</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SliderField
                  label="AC Charging Multiplier"
                  value={acMultiplier}
                  onChange={setAcMultiplier}
                  min={GUARDRAILS.acMultiplierMin}
                  max={GUARDRAILS.acMultiplierMax}
                  step={0.1}
                  unit="x"
                  color="accent-eco-blue-500"
                />
                <SliderField
                  label="DC Fast Charging Multiplier"
                  value={dcMultiplier}
                  onChange={setDcMultiplier}
                  min={GUARDRAILS.dcMultiplierMin}
                  max={GUARDRAILS.dcMultiplierMax}
                  step={0.1}
                  unit="x"
                  color="accent-violet-500"
                />
              </div>
            </div>

            <div className="card-with-corners p-6" data-testid="section-discounts">
              <div className="corner-accents" />
              <h3 className="text-base font-bold mb-4">Customer Segment Discounts</h3>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <SliderField
                  label="Renewable Energy Preference"
                  value={reDiscount}
                  onChange={setReDiscount}
                  min={0}
                  max={GUARDRAILS.reDiscountMax}
                  icon={Leaf}
                />
                <SliderField
                  label="Fleet Partner Discount"
                  value={fleetDiscount}
                  onChange={setFleetDiscount}
                  min={0}
                  max={GUARDRAILS.fleetDiscountMax}
                  color="accent-eco-blue-500"
                  icon={UsersThree}
                />
              </div>
            </div>

            <div className="card-with-corners p-6" data-testid="section-csv">
              <div className="corner-accents" />
              <div className="flex-1">
                <h3 className="text-base font-bold mb-2">Bulk Update via CSV</h3>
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
          </div>

          <div className="card-with-corners p-6 mb-8" data-testid="section-preview">
            <div className="corner-accents" />
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-base font-bold">Pricing Preview</h3>
              <Button variant="outline" size="sm" onClick={() => setShowPreview((v) => !v)} data-testid="button-toggle-preview">
                {showPreview ? <EyeSlash className="w-4 h-4" weight="bold" /> : <Eye className="w-4 h-4" weight="bold" />}
                {showPreview ? "Hide Preview" : "Show Preview"}
              </Button>
            </div>

            {showPreview && (
              <div className="space-y-6">
                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Lightning className="w-4 h-4" weight="duotone" />
                    AC Charging (Type 2)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <PricingCard label="Grid Power" oldPrice={mockPricingData.current.acGrid} newPrice={newPricing.acGrid} />
                    <PricingCard label="Renewable Energy" oldPrice={mockPricingData.current.acRenewable} newPrice={newPricing.acRenewable} isGreen />
                  </div>
                </div>

                <div>
                  <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-3 flex items-center gap-2">
                    <Lightning className="w-4 h-4" weight="duotone" />
                    DC Fast Charging (CCS/CHAdeMO)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <PricingCard label="Grid Power" oldPrice={mockPricingData.current.dcGrid} newPrice={newPricing.dcGrid} />
                    <PricingCard label="Renewable Energy" oldPrice={mockPricingData.current.dcRenewable} newPrice={newPricing.dcRenewable} isGreen />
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
            )}
          </div>

          {!isValid && (
            <div className="card-with-corners p-4 mb-8 bg-red-500/10 border border-red-500/20" data-testid="validation-errors">
              <div className="corner-accents" />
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
            <Button variant="outline" className="flex-1" onClick={() => navigate("/revenue")} data-testid="button-cancel">
              Cancel
            </Button>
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
        </>
      ) : (
        <div className="card-with-corners p-16 text-center" data-testid="per-station-placeholder">
          <div className="corner-accents" />
          <div className="max-w-md mx-auto">
            <CurrencyInr className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-50" weight="duotone" />
            <h3 className="text-xl font-bold mb-2">Per-Station Pricing</h3>
            <p className="text-muted-foreground mb-6">
              Configure custom pricing for individual stations with editable rate tables.
            </p>
            <p className="text-sm text-muted-foreground">Coming Soon</p>
          </div>
        </div>
      )}

      <div className="card-with-corners mt-8" data-testid="section-demand-forecast">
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
  );
}
