import { useEffect, useRef, useMemo } from "react";
import { BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { ChartBar } from "@phosphor-icons/react";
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
    <div ref={chartRef} className="card-with-corners p-6 chart-refined" data-testid="chart-usage">
      <div className="corner-accents" />
      <div className="flex items-center gap-2.5 mb-6">
        <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted/50">
          <ChartBar className="w-4 h-4 text-muted-foreground" weight="duotone" />
        </div>
        <div>
          <h3 className="text-base font-bold font-heading">Energy Usage Pattern</h3>
          <p className="text-sm text-muted-foreground mt-0.5 font-heading">
            Today's charging energy consumption by hour
          </p>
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
