import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { MetricCard } from "@/components/data-display/MetricCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import {
  Battery,
  Zap,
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
    { name: "Active", value: mockVehicles.filter((v) => v.status === "active").length, color: "#00ff88" },
    { name: "Charging", value: mockVehicles.filter((v) => v.status === "charging").length, color: "#00d4ff" },
    { name: "Idle", value: mockVehicles.filter((v) => v.status === "idle").length, color: "#6b7280" },
    { name: "Maintenance", value: mockVehicles.filter((v) => v.status === "maintenance").length, color: "#f97316" },
  ].filter((d) => d.value > 0);

  const avgSoc = Math.round(
    mockVehicles.reduce((acc, v) => acc + v.currentSoc, 0) / mockVehicles.length
  );

  const totalWeeklyCost = mockCostData.reduce((acc, d) => acc + d.actual, 0);
  const totalWeeklySavings = mockCostData.reduce((acc, d) => acc + d.savings, 0);

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-analytics-title">
            Analytics
          </h1>
          <p className="text-sm text-muted-foreground">
            Fleet performance metrics and cost analysis
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Weekly Cost"
            value={`Rs.${(totalWeeklyCost / 1000).toFixed(1)}K`}
            icon={IndianRupee}
            iconColor="text-volt-cyan-500"
            testId="metric-weekly-cost"
          />
          <MetricCard
            title="Weekly Savings"
            value={`Rs.${(totalWeeklySavings / 1000).toFixed(1)}K`}
            icon={TrendingDown}
            iconColor="text-volt-success"
            trend={{ value: 18, label: "vs peak" }}
            testId="metric-weekly-savings"
          />
          <MetricCard
            title="Avg Battery"
            value={`${avgSoc}%`}
            icon={Battery}
            iconColor="text-volt-cyan-400"
            testId="metric-avg-battery"
          />
          <MetricCard
            title="Active Vehicles"
            value={mockAnalytics.activeVehicles}
            icon={Car}
            iconColor="text-volt-success"
            trend={{ value: 5, label: "today" }}
            animateValue
            testId="metric-active-vehicles"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CostChart data={mockCostData} />
          <UsageChart data={mockUsageData} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <Card className="p-5" data-testid="chart-fleet-status">
            <div className="flex items-center gap-2 mb-4">
              <Activity className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Fleet Status Distribution</h3>
            </div>
            <div className="flex items-center gap-6">
              <div className="h-[180px] w-[180px]">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie
                      data={statusData}
                      cx="50%"
                      cy="50%"
                      innerRadius={50}
                      outerRadius={80}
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
                        border: `1px solid ${isDark ? "rgba(255,255,255,0.1)" : "rgba(0,0,0,0.1)"}`,
                        borderRadius: "6px",
                        fontSize: "12px",
                        color: isDark ? "#fff" : "#111",
                      }}
                    />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <div className="space-y-3 flex-1">
                {statusData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between gap-1">
                    <div className="flex items-center gap-2">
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

          <Card className="p-5" data-testid="card-key-insights">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-4 h-4 text-muted-foreground" />
              <h3 className="text-sm font-semibold">Key Insights</h3>
            </div>
            <div className="space-y-4">
              <div className="p-3 rounded-md bg-volt-success/5 dark:bg-volt-success/10 border border-volt-success/10">
                <p className="text-xs font-semibold text-volt-success-dark dark:text-volt-success">Cost Optimization</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Off-peak charging strategy saved Rs.{totalWeeklySavings.toLocaleString()} this week.
                  Projected monthly savings: Rs.{(totalWeeklySavings * 4.3).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                </p>
              </div>
              <div className="p-3 rounded-md bg-volt-cyan-500/5 dark:bg-volt-cyan-500/10 border border-volt-cyan-500/10">
                <p className="text-xs font-semibold text-volt-cyan-700 dark:text-volt-cyan-300">Peak Avoidance</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  78% of charging sessions shifted to off-peak hours this week,
                  up from 62% last week.
                </p>
              </div>
              <div className="p-3 rounded-md bg-volt-warning/5 dark:bg-volt-warning/10 border border-volt-warning/10">
                <p className="text-xs font-semibold text-volt-warning">Fleet Utilization</p>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Average fleet utilization at {Math.round((mockAnalytics.activeVehicles / mockAnalytics.totalVehicles) * 100)}%.
                  {mockVehicles.filter(v => v.status === 'maintenance').length} vehicle(s) in maintenance.
                </p>
              </div>
            </div>
          </Card>
        </div>
      </div>
    </ScrollArea>
  );
}
