import { useEffect, useRef, useMemo, useState } from "react";
import { BarChart } from "@tremor/react";
import gsap from "gsap";
import type { UsageDataPoint } from "@/shared/types";
import { cn } from "@/lib/utils";
import { Sun, Wind } from "@phosphor-icons/react";

const TIME_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
] as const;

type TimeRange = (typeof TIME_OPTIONS)[number]["value"];

const RANGE_MULTIPLIERS: Record<TimeRange, number> = { "7d": 1, "30d": 3.8, "90d": 11.5 };

interface EnergySourceData {
  hour: string;
  Renewable: number;
  "Non-Renewable": number;
  _solar: number;
  _wind: number;
}

function generateEnergySourceData(baseData: UsageDataPoint[], range: TimeRange): EnergySourceData[] {
  if (baseData.length === 0) return [];
  const multiplier = RANGE_MULTIPLIERS[range];
  const seed = range === "7d" ? 0 : range === "30d" ? 17 : 41;

  return baseData.map((point, i) => {
    const variance = 0.85 + ((i * 13 + seed) % 30) / 100;
    const totalKwh = Math.round(point.kwh * multiplier * variance);

    const hourNum = parseInt(point.hour) || i;
    const isSunny = hourNum >= 6 && hourNum <= 18;
    const solarPct = isSunny ? 0.25 + ((i * 11 + seed) % 15) / 100 : 0.05 + ((i * 3 + seed) % 5) / 100;
    const windPct = 0.12 + ((i * 7 + seed) % 12) / 100;

    const solar = Math.round(totalKwh * solarPct);
    const wind = Math.round(totalKwh * windPct);
    const renewable = solar + wind;
    const nonRenewable = Math.max(totalKwh - renewable, 0);

    return {
      hour: point.hour,
      Renewable: renewable,
      "Non-Renewable": nonRenewable,
      _solar: solar,
      _wind: wind,
    };
  });
}

function EnergyTooltip({ payload, active, label }: any) {
  if (!active || !payload || payload.length === 0) return null;

  const dataPoint = payload[0]?.payload;
  const renewable = payload.find((p: any) => p.dataKey === "Renewable");
  const nonRenewable = payload.find((p: any) => p.dataKey === "Non-Renewable");
  const solar = dataPoint?._solar ?? 0;
  const wind = dataPoint?._wind ?? 0;

  return (
    <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
      <div className="px-3 py-2 border-b vdt-divider">
        <p className="text-sm font-semibold vdt-emphasis font-heading">{label}</p>
      </div>
      <div className="px-3 py-2 space-y-2">
        {renewable && (
          <div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-eco-green-500 shrink-0" />
                <span className="text-sm vdt-muted font-heading">Renewable</span>
              </div>
              <span className="text-sm font-semibold vdt-value font-heading tabular-nums">{renewable.value} kWh</span>
            </div>
            <div className="ml-[18px] mt-1.5 space-y-1">
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <Sun weight="duotone" className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-sm vdt-muted font-heading">Solar</span>
                </div>
                <span className="text-sm vdt-value font-heading tabular-nums">{solar} kWh</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <Wind weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-sm vdt-muted font-heading">Wind</span>
                </div>
                <span className="text-sm vdt-value font-heading tabular-nums">{wind} kWh</span>
              </div>
            </div>
          </div>
        )}
        {nonRenewable && (
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 shrink-0" />
              <span className="text-sm vdt-muted font-heading">Non-Renewable</span>
            </div>
            <span className="text-sm font-semibold vdt-value font-heading tabular-nums">{nonRenewable.value} kWh</span>
          </div>
        )}
      </div>
    </div>
  );
}

interface UsageChartProps {
  data: UsageDataPoint[];
}

export function UsageChart({ data }: UsageChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");

  const chartData = useMemo(
    () => generateEnergySourceData(data, timeRange),
    [data, timeRange]
  );

  useEffect(() => {
    if (!chartRef.current) return;
    gsap.fromTo(
      chartRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: "power3.out" }
    );
  }, []);

  return (
    <div ref={chartRef} className="card-with-corners p-6" data-testid="chart-usage">
      <div className="corner-accents" aria-hidden="true" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Energy Usage Pattern</h3>
          <p className="text-sm text-muted-foreground mt-2 font-heading">
            Renewable vs non-renewable energy consumption by hour
          </p>
        </div>
        <div className="flex items-center gap-1" data-testid="filter-usage-timerange">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={cn("tab-button", timeRange === opt.value && "active")}
              onClick={() => setTimeRange(opt.value)}
              data-testid={`filter-usage-${opt.value}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[300px]">
        <BarChart
          className="h-full"
          data={chartData}
          index="hour"
          categories={["Renewable", "Non-Renewable"]}
          colors={["emerald", "cyan"]}
          valueFormatter={(v) => `${v} kWh`}
          showAnimation={true}
          customTooltip={EnergyTooltip}
        />
      </div>
    </div>
  );
}
