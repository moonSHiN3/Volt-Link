import { useState } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { AreaChart, LineChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { cn } from "@/lib/utils";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  Brain,
  Crosshair,
  Sun,
  Wind,
  CaretDown,
  DownloadSimple,
  CalendarBlank,
} from "@phosphor-icons/react";
import { Button } from "@/components/ui/button";

type ForecastTab = "load" | "generation" | "price";
type TimeHorizon = "24h" | "48h" | "7d";

const HOURS = Array.from({ length: 24 }, (_, i) => `${i}:00`);

function generateLoadForecast() {
  return HOURS.map((hour, i) => {
    const baseLoad = 4 + Math.sin((i - 6) * Math.PI / 12) * 3.5 + Math.sin((i - 14) * Math.PI / 8) * 2;
    const predicted = Math.max(3, baseLoad + (Math.random() - 0.5) * 0.4);
    const actual = i <= new Date().getHours()
      ? Math.max(3, predicted + (Math.random() - 0.5) * 0.6)
      : undefined;
    return {
      hour,
      "Predicted Load (MW)": parseFloat(predicted.toFixed(2)),
      ...(actual !== undefined ? { "Actual Load (MW)": parseFloat(actual.toFixed(2)) } : {}),
    };
  });
}

function generateGenForecast() {
  return HOURS.map((hour, i) => {
    const solarBase = Math.max(0, Math.sin((i - 6) * Math.PI / 12) * 8);
    const solar = parseFloat((solarBase + (Math.random() - 0.5) * 0.3).toFixed(2));
    const windBase = 3 + Math.sin(i * Math.PI / 8) * 1.5 + (Math.random() - 0.5) * 0.5;
    const wind = parseFloat(Math.max(0.5, windBase).toFixed(2));
    return {
      hour,
      "Solar Forecast (MW)": Math.max(0, solar),
      "Wind Forecast (MW)": wind,
    };
  });
}

function generatePriceForecast() {
  return HOURS.map((hour, i) => {
    const basePrice = 3.5 + Math.sin((i - 6) * Math.PI / 12) * 1.5 + Math.sin((i - 18) * Math.PI / 6) * 0.8;
    const predicted = parseFloat(Math.max(2, basePrice + (Math.random() - 0.5) * 0.3).toFixed(2));
    const spot = i <= new Date().getHours()
      ? parseFloat(Math.max(2, predicted + (Math.random() - 0.5) * 0.4).toFixed(2))
      : undefined;
    return {
      hour,
      "Predicted Price (₹/kWh)": predicted,
      ...(spot !== undefined ? { "Spot Price (₹/kWh)": spot } : {}),
    };
  });
}

const loadData = generateLoadForecast();
const genData = generateGenForecast();
const priceData = generatePriceForecast();

export default function DiscomDemand() {
  usePageEnter();
  const [activeTab, setActiveTab] = useState<ForecastTab>("load");
  const [horizon, setHorizon] = useState<TimeHorizon>("24h");
  const [showHorizonMenu, setShowHorizonMenu] = useState(false);
  const [showModelMenu, setShowModelMenu] = useState(false);
  const [model, setModel] = useState("Ensemble (LSTM + XGI)");

  const horizonLabels: Record<TimeHorizon, string> = {
    "24h": "Next 24 Hours",
    "48h": "Next 48 Hours",
    "7d": "Next 7 Days",
  };

  const models = ["Ensemble (LSTM + XGI)", "LSTM Only", "XGBoost", "Prophet"];

  const confidenceColor = (level: string) =>
    level === "High" ? "text-eco-green-500" :
    level === "Low" ? "text-red-500" :
    "text-amber-500";

  const tabs: { key: ForecastTab; label: string }[] = [
    { key: "load", label: "Load Forecasting" },
    { key: "generation", label: "Generation Forecasting" },
    { key: "price", label: "Price Prediction" },
  ];

  return (
    <div className="page-container space-y-6">
      <div className="mb-2">
        <h1 className="text-heading-2xl font-heading flex items-center gap-3">
          <Brain className="w-8 h-8 text-eco-green-500" weight="duotone" />
          AI Forecasting Engine
        </h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Predictive analytics for load, generation, and market prices.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-lg border border-border bg-muted/30" data-testid="badge-discom-context">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-eco-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-eco-green-500" />
          </span>
          <span className="text-sm font-heading text-foreground">Karnataka DISCOM (BESCOM)</span>
        </div>

        <div className="flex items-center gap-3">
          <Button variant="outline" data-testid="button-export-report">
            <DownloadSimple className="w-4 h-4" weight="bold" />
            Export
            <CaretDown className="w-3.5 h-3.5" weight="bold" />
          </Button>

          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setShowHorizonMenu(v => !v)}
              data-testid="button-horizon"
            >
              <CalendarBlank className="w-4 h-4" weight="duotone" />
              <span className="max-w-[200px] truncate">{horizonLabels[horizon]}</span>
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {showHorizonMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowHorizonMenu(false)} />
                <div className="absolute top-full right-0 mt-2 z-[1000] min-w-[180px]">
                  <div className="card-with-corners p-2">
                    <div className="corner-accents" />
                    {(["24h", "48h", "7d"] as const).map(h => (
                      <button
                        key={h}
                        className={cn("action-menu-item", horizon === h && "bg-white/10")}
                        onClick={() => { setHorizon(h); setShowHorizonMenu(false); }}
                        data-testid={`option-horizon-${h}`}
                      >
                        {horizonLabels[h]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4" data-testid="section-metric-cards">
        <SummaryStatCard
          label="Model Accuracy"
          value="98.4%"
          icon={<Brain className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 0.2, periodLabel: "vs last week" }}
          tooltip="Overall prediction accuracy of the active forecasting model"
          testId="card-model-accuracy"
        />
        <SummaryStatCard
          label="MAPE (Load)"
          value="1.2%"
          icon={<Crosshair className="w-5 h-5" weight="duotone" />}
          subtitle="Mean Absolute Percentage Error"
          tooltip="Average percentage deviation between predicted and actual load values"
          testId="card-mape-load"
        />
        <SummaryStatCard
          label="Solar Confidence"
          value="High"
          valueClassName={confidenceColor("High")}
          icon={<Sun className="w-5 h-5" weight="duotone" />}
          subtitle="Clear sky conditions predicted"
          tooltip="Confidence level for solar generation forecasts based on weather data"
          testId="card-solar-confidence"
        />
        <SummaryStatCard
          label="Wind Confidence"
          value="Medium"
          valueClassName={confidenceColor("Medium")}
          icon={<Wind className="w-5 h-5" weight="duotone" />}
          subtitle="Gust variability detected"
          tooltip="Confidence level for wind generation forecasts — variability may affect accuracy"
          testId="card-wind-confidence"
        />
      </div>

      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div className="tab-group" data-testid="tab-group-forecast">
          {tabs.map(tab => (
            <button
              key={tab.key}
              className={cn("tab-button", activeTab === tab.key && "active")}
              onClick={() => setActiveTab(tab.key)}
              data-testid={`tab-${tab.key}`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center gap-3">
          <span className="text-sm text-muted-foreground font-heading">MODEL:</span>
          <div className="relative">
            <Button
              variant="outline"
              className="rounded-md gap-2"
              onClick={() => setShowModelMenu(v => !v)}
              data-testid="button-model"
            >
              <span className="text-sm">{model}</span>
              <CaretDown className="w-4 h-4 text-muted-foreground" weight="bold" />
            </Button>
            {showModelMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowModelMenu(false)} />
                <div className="absolute top-full right-0 mt-2 z-[1000] min-w-[200px]">
                  <div className="card-with-corners p-2">
                    <div className="corner-accents" />
                    {models.map(m => (
                      <button
                        key={m}
                        className={cn("action-menu-item", model === m && "bg-white/10")}
                        onClick={() => { setModel(m); setShowModelMenu(false); }}
                        data-testid={`option-model-${m}`}
                      >
                        {m}
                        {model === m && <span className="ml-auto text-eco-green-500">✓</span>}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>

      {activeTab === "load" && (
        <div className="card-with-corners p-6" data-testid="chart-load-forecast">
          <div className="corner-accents" aria-hidden="true" />
          <div className="mb-4">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Day-Ahead Load Forecast</h3>
            <p className="text-sm text-muted-foreground mt-2">Predicted aggregate consumption vs. actuals.</p>
          </div>
          <div className="h-[380px]">
            <AreaChart
              data={loadData}
              index="hour"
              categories={["Predicted Load (MW)", "Actual Load (MW)"]}
              colors={["cyan", "amber"]}
              showLegend={true}
              className="h-full"
              curveType="monotone"
              customTooltip={createChartTooltip((v) => `${v.toFixed(2)} MW`, ["cyan", "amber"])}
            />
          </div>
        </div>
      )}

      {activeTab === "generation" && (
        <div className="card-with-corners p-6" data-testid="chart-gen-forecast">
          <div className="corner-accents" aria-hidden="true" />
          <div className="mb-4">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Renewable Generation Forecast</h3>
            <p className="text-sm text-muted-foreground mt-2">Solar and Wind output predictions.</p>
          </div>
          <div className="h-[380px]">
            <AreaChart
              data={genData}
              index="hour"
              categories={["Solar Forecast (MW)", "Wind Forecast (MW)"]}
              colors={["amber", "cyan"]}
              showLegend={true}
              className="h-full"
              curveType="monotone"
              customTooltip={createChartTooltip((v) => `${v.toFixed(2)} MW`, ["amber", "cyan"])}
            />
          </div>
        </div>
      )}

      {activeTab === "price" && (
        <div className="card-with-corners p-6" data-testid="chart-price-forecast">
          <div className="corner-accents" aria-hidden="true" />
          <div className="mb-4">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Market Price Prediction</h3>
            <p className="text-sm text-muted-foreground mt-2">Forecasted energy prices vs. spot market rates.</p>
          </div>
          <div className="h-[380px]">
            <LineChart
              data={priceData}
              index="hour"
              categories={["Predicted Price (₹/kWh)", "Spot Price (₹/kWh)"]}
              colors={["emerald", "amber"]}
              showLegend={true}
              className="h-full"
              curveType="monotone"
              customTooltip={createChartTooltip((v) => `₹${v.toFixed(2)}/kWh`, ["emerald", "amber"])}
            />
          </div>
        </div>
      )}
    </div>
  );
}
