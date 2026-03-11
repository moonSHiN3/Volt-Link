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

const PERIOD_LABELS: Record<TimeRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};

interface UsageChartProps {
  data: UsageDataPoint[];
}

export function UsageChart({ data }: UsageChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const tooltip = useMemo(() => createChartTooltip((v) => `${v} kWh`, ["emerald"]), []);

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
      <div className="corner-accents" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Energy Usage Pattern</h3>
          <p className="text-sm text-muted-foreground mt-2 font-heading">
            Hourly consumption profile for off-peak shift planning · {PERIOD_LABELS[timeRange]}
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
          data={data}
          index="hour"
          categories={["kwh"]}
          colors={["emerald"]}
          valueFormatter={(v) => `${v} kWh`}
          showAnimation={true}
          customTooltip={tooltip}
        />
      </div>
    </div>
  );
}
