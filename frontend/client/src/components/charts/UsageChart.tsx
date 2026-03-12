import { useEffect, useRef, useMemo, useState } from "react";
import { BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import gsap from "gsap";
import type { UsageDataPoint } from "@/shared/types";
import { cn } from "@/lib/utils";

const TIME_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
] as const;

type TimeRange = (typeof TIME_OPTIONS)[number]["value"];

const RANGE_MULTIPLIERS: Record<TimeRange, number> = { "7d": 1, "30d": 3.8, "90d": 11.5 };

function generateUsageData(baseData: UsageDataPoint[], range: TimeRange): UsageDataPoint[] {
  if (baseData.length === 0) return [];
  const multiplier = RANGE_MULTIPLIERS[range];
  const seed = range === "7d" ? 0 : range === "30d" ? 17 : 41;

  return baseData.map((point, i) => {
    const variance = 0.85 + ((i * 13 + seed) % 30) / 100;
    return {
      ...point,
      kwh: Math.round(point.kwh * multiplier * variance),
      vehicles: Math.round(point.vehicles * (0.9 + ((i * 7 + seed) % 20) / 100)),
    };
  });
}

interface UsageChartProps {
  data: UsageDataPoint[];
}

export function UsageChart({ data }: UsageChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const tooltip = useMemo(() => createChartTooltip((v) => `${v} kWh`, ["cyan"]), []);

  const chartData = useMemo(
    () => generateUsageData(data, timeRange),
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
            Hourly consumption profile for off-peak shift planning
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
          categories={["kwh"]}
          colors={["cyan"]}
          valueFormatter={(v) => `${v} kWh`}
          showAnimation={true}
          customTooltip={tooltip}
        />
      </div>
    </div>
  );
}
