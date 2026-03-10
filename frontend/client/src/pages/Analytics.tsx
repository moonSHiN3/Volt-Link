import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import {
  CurrencyInr,
  TrendDown,
  BatteryHigh,
  Car as PhCar,
  ChartPieSlice,
  Lightbulb,
  SpinnerGap,
} from "@phosphor-icons/react";
import { useVehicles, useFleetAnalytics, useCosts, useUsage } from "@/hooks/useApi";
import { DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";

const statusColorMap: Record<string, string> = {
  Active: "bg-emerald-500",
  Charging: "bg-cyan-500",
  Idle: "bg-amber-500",
  Maintenance: "bg-slate-500",
};

const tremorColors = ["emerald", "cyan", "amber", "slate"];

export default function Analytics() {
  useDocumentTitle("Analytics");
  usePageEnter();

  const { data: response, isLoading: vehiclesLoading } = useVehicles(1, 1000);
  const vehicles = response?.data || [];
  const { data: analytics, isLoading: analyticsLoading } = useFleetAnalytics();
  const { data: mockCostData = [] } = useCosts();
  const { data: mockUsageData = [] } = useUsage();

  const allStatusData = [
    { name: "Active", value: vehicles.filter((v) => v.status === "active").length },
    { name: "Charging", value: vehicles.filter((v) => v.status === "charging").length },
    { name: "Idle", value: vehicles.filter((v) => v.status === "idle").length },
    { name: "Maintenance", value: vehicles.filter((v) => v.status === "maintenance").length },
  ];
  const statusData = allStatusData.filter((d) => d.value > 0);
  const activeColors = tremorColors.filter((_, i) => allStatusData[i].value > 0);

  const avgSoc = vehicles.length > 0
    ? Math.round(vehicles.reduce((acc, v) => acc + v.currentSoc, 0) / vehicles.length)
    : 0;

  const totalWeeklyCost = mockCostData.reduce((acc, d) => acc + d.actual, 0);
  const totalWeeklySavings = mockCostData.reduce((acc, d) => acc + d.savings, 0);

  const activeVehicleCount = analytics?.activeVehicles ?? vehicles.filter(v => v.status === 'active').length;
  const totalVehicleCount = analytics?.totalVehicles ?? vehicles.length;

  if (vehiclesLoading || analyticsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <SpinnerGap weight="duotone" className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-analytics-title">
            Analytics
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Fleet performance metrics and cost analysis
          </p>
        </div>

        <div className="dashboard-grid">
          <div className="card-span-3">
            <SummaryStatCard
              label="Weekly Cost"
              value={`₹${(totalWeeklyCost / 1000).toFixed(1)}K`}
              icon={<CurrencyInr weight="duotone" className="w-5 h-5" />}
              testId="metric-weekly-cost"
            />
          </div>
          <div className="card-span-3">
            <SummaryStatCard
              label="Weekly Savings"
              value={`₹${(totalWeeklySavings / 1000).toFixed(1)}K`}
              icon={<TrendDown weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: 18, periodLabel: "vs peak" }}
              testId="metric-weekly-savings"
            />
          </div>
          <div className="card-span-3">
            <SummaryStatCard
              label="Avg Battery"
              value={`${avgSoc}%`}
              icon={<BatteryHigh weight="duotone" className="w-5 h-5" />}
              testId="metric-avg-battery"
            />
          </div>
          <div className="card-span-3">
            <SummaryStatCard
              label="Active Vehicles"
              value={String(activeVehicleCount)}
              icon={<PhCar weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: 5, periodLabel: "today" }}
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
            <div className="card-with-corners p-6 chart-refined" data-testid="chart-fleet-status">
              <div className="corner-accents" />
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted/50">
                  <ChartPieSlice className="w-4 h-4 text-muted-foreground" weight="duotone" />
                </div>
                <h3 className="text-base font-bold font-heading">Fleet Status Distribution</h3>
              </div>
              <div className="flex items-center gap-8">
                <div className="h-[200px] w-[200px]">
                  <DonutChart
                    data={statusData}
                    category="value"
                    index="name"
                    colors={activeColors}
                    showAnimation={true}
                    animationDuration={1200}
                    showTooltip={true}
                    showLabel={false}
                    className="h-[200px] w-[200px]"
                    customTooltip={createChartTooltip((v) => `${v} vehicles`, activeColors)}
                  />
                </div>
                <div className="space-y-4 flex-1">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-2.5 h-2.5 rounded-full ${statusColorMap[item.name] ?? "bg-gray-500"}`}
                        />
                        <span className="text-sm text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="text-sm font-display tabular-nums font-semibold">{item.value}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6" data-testid="card-key-insights">
              <div className="corner-accents" />
              <div className="flex items-center gap-2.5 mb-6">
                <div className="w-8 h-8 rounded-lg flex items-center justify-center bg-muted/50">
                  <Lightbulb className="w-4 h-4 text-muted-foreground" weight="duotone" />
                </div>
                <h3 className="text-base font-bold font-heading">Key Insights</h3>
              </div>
              <div className="space-y-4">
                <div className="p-4 rounded-lg bg-eco-green-500/5 border border-eco-green-500/10">
                  <p className="text-sm font-semibold text-eco-green-700 dark:text-eco-green-500">Cost Optimization</p>
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Off-peak charging strategy saved ₹{totalWeeklySavings.toLocaleString()} this week.
                    Projected monthly savings: ₹{(totalWeeklySavings * 4.3).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <p className="text-sm font-semibold font-heading">Peak Avoidance</p>
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    78% of charging sessions shifted to off-peak hours this week,
                    up from 62% last week.
                  </p>
                </div>
                <div className="p-4 rounded-lg bg-muted/30 border border-border/50">
                  <p className="text-sm font-semibold font-heading">Fleet Utilization</p>
                  <p className="text-sm text-muted-foreground mt-1.5 leading-relaxed">
                    Average fleet utilization at {totalVehicleCount > 0 ? Math.round((activeVehicleCount / totalVehicleCount) * 100) : 0}%.
                    {vehicles.filter(v => v.status === 'maintenance').length} vehicle(s) in maintenance.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
