import { useEffect, useRef, useMemo, useState } from "react";
import { AreaChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import gsap from "gsap";
import type { CostDataPoint } from "@/shared/types";
import { cn } from "@/lib/utils";

const TIME_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
] as const;

type TimeRange = (typeof TIME_OPTIONS)[number]["value"];

const DAY_COUNTS: Record<TimeRange, number> = { "7d": 7, "30d": 30, "90d": 90 };

function generateCostSeries(baseData: CostDataPoint[], days: number): CostDataPoint[] {
  if (baseData.length === 0) return [];
  const avgActual = baseData.reduce((s, d) => s + d.actual, 0) / baseData.length;
  const avgPredicted = baseData.reduce((s, d) => s + d.predicted, 0) / baseData.length;
  const avgSavings = baseData.reduce((s, d) => s + d.savings, 0) / baseData.length;

  const result: CostDataPoint[] = [];
  const today = new Date();
  for (let i = days - 1; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    const seed = d.getDate() * 31 + d.getMonth() * 37 + days;
    const variance = 0.7 + ((seed * 13) % 60) / 100;
    const variance2 = 0.75 + ((seed * 17) % 50) / 100;
    result.push({
      date: d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" }),
      actual: Math.round(avgActual * variance),
      predicted: Math.round(avgPredicted * variance2),
      savings: Math.round(avgSavings * (0.8 + ((seed * 7) % 40) / 100)),
    });
  }
  return result;
}

interface CostChartProps {
  data: CostDataPoint[];
}

export function CostChart({ data }: CostChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const tooltip = useMemo(() => createChartTooltip((v) => `₹${v}`, ["emerald", "slate"]), []);

  const chartData = useMemo(
    () => generateCostSeries(data, DAY_COUNTS[timeRange]).map((d) => ({
      date: d.date,
      Actual: d.actual,
      predicted: d.predicted,
      savings: d.savings,
    })),
    [data, timeRange]
  );

  useEffect(() => {
    if (!chartRef.current) return;
    gsap.fromTo(
      chartRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
    );
  }, []);

  return (
    <div ref={chartRef} className="card-with-corners p-6" data-testid="chart-cost">
      <div className="corner-accents" aria-hidden="true" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Charging Cost Analysis</h3>
          <p className="text-sm text-muted-foreground mt-2 font-heading">
            Track spend against AI forecasts to spot billing anomalies
          </p>
        </div>
        <div className="flex items-center gap-1" data-testid="filter-cost-timerange">
          {TIME_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              className={cn("tab-button", timeRange === opt.value && "active")}
              onClick={() => setTimeRange(opt.value)}
              data-testid={`filter-cost-${opt.value}`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>
      <div className="h-[300px]">
        <AreaChart
          className="h-full"
          data={chartData}
          index="date"
          categories={["Actual", "predicted"]}
          colors={["emerald", "slate"]}
          curveType="natural"
          valueFormatter={(v) => `₹${v}`}
          showLegend={true}
          showAnimation={true}
          customTooltip={tooltip}
        />
      </div>
    </div>
  );
}
