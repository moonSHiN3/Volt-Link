import { useEffect, useRef, useMemo } from "react";
import { AreaChart } from "@tremor/react";
import { Card } from "@/components/ui/card";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import gsap from "gsap";
import type { CostDataPoint } from "@/shared/types";

interface CostChartProps {
  data: CostDataPoint[];
}

export function CostChart({ data }: CostChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
  const tooltip = useMemo(() => createChartTooltip((v) => `Rs.${v}`, ["emerald", "slate"]), []);

  useEffect(() => {
    if (!chartRef.current) return;
    gsap.fromTo(
      chartRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
    );
  }, []);

  return (
    <Card ref={chartRef} className="p-6 rounded-lg" data-testid="chart-cost">
      <div className="mb-6">
        <h3 className="text-base font-semibold">Charging Cost Analysis</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Weekly actual vs predicted cost comparison
        </p>
      </div>
      <div className="h-[240px]">
        <AreaChart
          className="h-full"
          data={data}
          index="date"
          categories={["actual", "predicted"]}
          colors={["emerald", "slate"]}
          curveType="natural"
          valueFormatter={(v) => `Rs.${v}`}
          showLegend={true}
          showAnimation={true}
          customTooltip={tooltip}
        />
      </div>
    </Card>
  );
}
