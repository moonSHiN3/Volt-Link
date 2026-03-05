import { useEffect, useRef, useMemo } from "react";
import { BarChart } from "@tremor/react";
import { Card } from "@/components/ui/card";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import gsap from "gsap";
import type { UsageDataPoint } from "@/shared/types";

interface UsageChartProps {
  data: UsageDataPoint[];
}

export function UsageChart({ data }: UsageChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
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
    <Card ref={chartRef} className="p-6 rounded-lg" data-testid="chart-usage">
      <div className="mb-6">
        <h3 className="text-base font-semibold">Energy Usage Pattern</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Today's charging energy consumption by hour
        </p>
      </div>
      <div className="h-[240px]">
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
    </Card>
  );
}
