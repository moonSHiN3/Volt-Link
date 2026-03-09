import { useEffect, useRef, useMemo } from "react";
import { AreaChart } from "@tremor/react";
import { Card } from "@/components/ui/card";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { ChartLine } from "@phosphor-icons/react";
import gsap from "gsap";
import type { CostDataPoint } from "@/shared/types";

interface CostChartProps {
  data: CostDataPoint[];
}

export function CostChart({ data }: CostChartProps) {
  const chartRef = useRef<HTMLDivElement>(null);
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
    <Card ref={chartRef} className="p-6 rounded-lg gradient-border-card" data-testid="chart-cost">
      <div className="flex items-center gap-2.5 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted">
          <ChartLine className="w-4 h-4 text-muted-foreground" weight="duotone" />
        </div>
        <div>
          <h3 className="text-base font-bold font-heading">Charging Cost Analysis</h3>
          <p className="text-sm text-muted-foreground mt-0.5">
            Weekly actual vs predicted cost comparison
          </p>
        </div>
      </div>
      <div className="h-[240px]">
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
    </Card>
  );
}
