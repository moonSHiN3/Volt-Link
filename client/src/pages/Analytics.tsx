import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { MetricCard } from "@/components/data-display/MetricCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import {
  Battery,
  TrendingDown,
  Car,
  IndianRupee,
  BarChart3,
  Activity,
} from "lucide-react";
import {
  mockAnalytics,
  mockCostData,
  mockUsageData,
  mockVehicles,
} from "@/shared/mock-data";
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from "recharts";
import { useTheme } from "@/providers/ThemeProvider";

export default function Analytics() {
  useDocumentTitle("Analytics");
  const { actualTheme } = useTheme();
  const isDark = actualTheme === "dark";

  const statusData = [
    { name: "Active", value: mockVehicles.filter((v) => v.status === "active").length, color: isDark ? "#04eaaa" : "#028c66" },
    { name: "Charging", value: mockVehicles.filter((v) => v.status === "charging").length, color: isDark ? "#10a6de" : "#0a6486" },
    { name: "Idle", value: mockVehicles.filter((v) => v.status === "idle").length, color: "#4b5563" },
    { name: "Maintenance", value: mockVehicles.filter((v) => v.status === "maintenance").length, color: "#6b7280" },
  ].filter((d) => d.value > 0);

  const avgSoc = Math.round(
    mockVehicles.reduce((acc, v) => acc + v.currentSoc, 0) / mockVehicles.length
  );

  const totalWeeklyCost = mockCostData.reduce((acc, d) => acc + d.actual, 0);
  const totalWeeklySavings = mockCostData.reduce((acc, d) => acc + d.savings, 0);

  return (
    <ScrollArea className="h-full">
      <div className="p-8 space-y-8 max-w-[1600px] mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight" data-testid="text-analytics-title">
            Analytics
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Fleet performance metrics and cost analysis
          </p>
        </div>

        <div className="dashboard-grid">
          <div className="card-span-3">
            <MetricCard
              title="Weekly Cost"
              value={`Rs.${(totalWeeklyCost / 1000).toFixed(1)}K`}
              icon={IndianRupee}
              testId="metric-weekly-cost"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Weekly Savings"
              value={`Rs.${(totalWeeklySavings / 1000).toFixed(1)}K`}
              icon={TrendingDown}
              iconColor="text-eco-green-500"
              trend={{ value: 18, label: "vs peak" }}
              testId="metric-weekly-savings"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Avg Battery"
              value={`${avgSoc}%`}
              icon={Battery}
              testId="metric-avg-battery"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Active Vehicles"
              value={mockAnalytics.activeVehicles}
              icon={Car}
              trend={{ value: 5, label: "today" }}
              animateValue
              testId="metric-active-vehicles"
            />
          </div>

          <div className="card-span-8">
            <CostChart data={mockCostData} />
          </div>
          <div className="card-span-4">
            <UsageChart data={mockUsageData} />
          </div>

          <div className="card-span-6">
            <Card className="p-6 rounded-xl" data-testid="chart-fleet-status">
              <div className="flex items-center gap-2.5 mb-6">
                <Activity className="w-4 h-4 text-muted-foreground" />
                <h3 className="text-base font-semibold">Fleet Status Distribution</h3>
              </div>
              <div className="flex items-center gap-8">
                <div className="h-[200px] w-[200px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={statusData}
                        cx="50%"
                        cy="50%"
                        innerRadius={55}
                        outerRadius={85}
                        paddingAngle={3}
                        dataKey="value"
                        animationDuration={1200}
                      >
                        {statusData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
                          border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.08)"}`,
                          borderRadius: "12px",
                          fontSize: "12px",
                          color: isDark ? "#fff" : "#111",
                          padding: "12px 16px",
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
                <div className="space-y-4 flex-1">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className="w-2.5 h-2.5 rounded-full"
                          style={{ backgroundColor: item.color }}
                        />
                        <span className="text-xs text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="text-xs font-mono font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </Card>
          </div>

          <div className="card-span-6">
            <Card className="p-6 rounded-xl" data-testid="card-key-insights">
              <div className="flex items-center gap-2.5 mb-6">
                <BarChart3 className="w-4 h-4 text-muted-foreground" />
                <h3 className="text-base font-semibold">Key Insights</h3>
              </div>
              <div className="space-y-4">
                <div className="p-4 rounded-xl bg-eco-green-500/5 border border-eco-green-500/10">
                  <p className="text-xs font-semibold text-eco-green-700 dark:text-eco-green-500">Cost Optimization</p>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    Off-peak charging strategy saved Rs.{totalWeeklySavings.toLocaleString()} this week.
                    Projected monthly savings: Rs.{(totalWeeklySavings * 4.3).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  <p className="text-xs font-semibold">Peak Avoidance</p>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    78% of charging sessions shifted to off-peak hours this week,
                    up from 62% last week.
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-muted/30 border border-border/50">
                  <p className="text-xs font-semibold">Fleet Utilization</p>
                  <p className="text-xs text-muted-foreground mt-1.5 leading-relaxed">
                    Average fleet utilization at {Math.round((mockAnalytics.activeVehicles / mockAnalytics.totalVehicles) * 100)}%.
                    {mockVehicles.filter(v => v.status === 'maintenance').length} vehicle(s) in maintenance.
                  </p>
                </div>
              </div>
            </Card>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
