import { useEffect, useRef } from "react";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/providers/ThemeProvider";
import gsap from "gsap";
import type { UsageDataPoint } from "@/shared/types";

interface UsageChartProps {
  data: UsageDataPoint[];
}

export function UsageChart({ data }: UsageChartProps) {
  const { actualTheme } = useTheme();
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    gsap.fromTo(
      chartRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, delay: 0.15, ease: "power3.out" }
    );
  }, []);

  const isDark = actualTheme === "dark";
  const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const textColor = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.5)";

  return (
    <Card ref={chartRef} className="p-5" data-testid="chart-usage">
      <div className="flex items-center justify-between gap-1 mb-4">
        <div>
          <h3 className="text-sm font-semibold">Energy Usage Pattern</h3>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Today's charging energy consumption by hour
          </p>
        </div>
      </div>
      <div className="h-[220px]">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="#00d4ff" stopOpacity={0.9} />
                <stop offset="100%" stopColor="#00d4ff" stopOpacity={0.3} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} vertical={false} />
            <XAxis
              dataKey="hour"
              tick={{ fill: textColor, fontSize: 10 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: textColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `${v} kWh`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                borderRadius: "6px",
                fontSize: "12px",
                color: isDark ? "#fff" : "#111",
              }}
              formatter={(value: number, name: string) => [
                name === "kwh" ? `${value} kWh` : `${value} vehicles`,
                name === "kwh" ? "Energy" : "Vehicles",
              ]}
            />
            <Bar
              dataKey="kwh"
              fill="url(#barGradient)"
              radius={[4, 4, 0, 0]}
              animationDuration={1200}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
