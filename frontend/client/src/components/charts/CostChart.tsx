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

const PERIOD_LABELS: Record<TimeRange, string> = {
  "7d": "Last 7 days",
  "30d": "Last 30 days",
  "90d": "Last 90 days",
};

interface CostChartProps {
  data: CostDataPoint[];
}

export function CostChart({ data }: CostChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const [timeRange, setTimeRange] = useState<TimeRange>("7d");
  const tooltip = useMemo(() => createChartTooltip((v) => `₹${v}`, ["emerald", "slate"]), []);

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
      <div className="corner-accents" />
      <div className="flex items-center justify-between mb-6">
        <div>
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Charging Cost Analysis</h3>
          <p className="text-sm text-muted-foreground mt-2 font-heading">
            Track spend against AI forecasts to spot billing anomalies · {PERIOD_LABELS[timeRange]}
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
          data={data}
          index="date"
          categories={["actual", "predicted"]}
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
