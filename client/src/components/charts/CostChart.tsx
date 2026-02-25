import { useEffect, useRef } from "react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from "recharts";
import { Card } from "@/components/ui/card";
import { useTheme } from "@/providers/ThemeProvider";
import gsap from "gsap";
import type { CostDataPoint } from "@/shared/types";

interface CostChartProps {
  data: CostDataPoint[];
}

export function CostChart({ data }: CostChartProps) {
  const { actualTheme } = useTheme();
  const chartRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!chartRef.current) return;
    gsap.fromTo(
      chartRef.current,
      { opacity: 0, y: 20 },
      { opacity: 1, y: 0, duration: 0.8, ease: "power3.out" }
    );
  }, []);

  const isDark = actualTheme === "dark";
  const gridColor = isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)";
  const textColor = isDark ? "rgba(255,255,255,0.5)" : "rgba(0,0,0,0.4)";

  return (
    <Card ref={chartRef} className="p-6 rounded-lg" data-testid="chart-cost">
      <div className="mb-6">
        <h3 className="text-base font-semibold">Charging Cost Analysis</h3>
        <p className="text-xs text-muted-foreground mt-1">
          Weekly actual vs predicted cost comparison
        </p>
      </div>
      <div className="h-[240px]">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 5, right: 10, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id="actualGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#04eaaa" stopOpacity={0.2} />
                <stop offset="95%" stopColor="#04eaaa" stopOpacity={0} />
              </linearGradient>
              <linearGradient id="predictedGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="#6b7280" stopOpacity={0.1} />
                <stop offset="95%" stopColor="#6b7280" stopOpacity={0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke={gridColor} />
            <XAxis
              dataKey="date"
              tick={{ fill: textColor, fontSize: 11 }}
              axisLine={{ stroke: gridColor }}
              tickLine={false}
            />
            <YAxis
              tick={{ fill: textColor, fontSize: 11 }}
              axisLine={false}
              tickLine={false}
              tickFormatter={(v) => `Rs.${v}`}
            />
            <Tooltip
              contentStyle={{
                backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
                border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.08)"}`,
                borderRadius: "0.75rem",
                fontSize: "12px",
                color: isDark ? "#fff" : "#111",
                padding: "12px 16px",
              }}
              formatter={(value: number, name: string) => [
                `Rs.${value}`,
                name === "actual" ? "Actual Cost" : "Peak Cost",
              ]}
            />
            <Legend
              wrapperStyle={{ fontSize: "11px", paddingTop: "12px" }}
              formatter={(value) => (value === "actual" ? "Actual" : "Peak Rate")}
            />
            <Area
              type="monotone"
              dataKey="predicted"
              stroke="#6b7280"
              strokeWidth={1.5}
              strokeDasharray="4 4"
              fill="url(#predictedGradient)"
              animationDuration={1200}
            />
            <Area
              type="monotone"
              dataKey="actual"
              stroke="#04eaaa"
              strokeWidth={2}
              fill="url(#actualGradient)"
              animationDuration={1200}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </Card>
  );
}
