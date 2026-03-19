import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import {
  CurrencyInr,
  SpinnerGap,
  Lightning,
  Pulse,
  Leaf,
  TrendUp,
} from "@phosphor-icons/react";
import { useVehicles, useFleetAnalytics, useCosts, useUsage, useSessions } from "@/hooks/useApi";
import { DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";

const statusColorMap: Record<string, string> = {
  Active: "bg-emerald-500",
  Charging: "bg-cyan-500",
  Idle: "bg-slate-500",
  Maintenance: "bg-red-500",
};

const tremorColors = ["emerald", "cyan", "slate", "red"];

export default function Analytics() {
  useDocumentTitle("Analytics");
  usePageEnter();

  const { data: response, isLoading: vehiclesLoading } = useVehicles('FLEET001', 1, 1000);
  const vehicles = response?.data || [];
  const { data: analytics, isLoading: analyticsLoading } = useFleetAnalytics();
  const { data: mockCostData = [] } = useCosts();
  const { data: mockUsageData = [] } = useUsage();
  const { data: sessions = [] } = useSessions();

  const allStatusData = [
    { name: "Active", value: vehicles.filter((v) => v.status === "active").length },
    { name: "Charging", value: vehicles.filter((v) => v.status === "charging").length },
    { name: "Idle", value: vehicles.filter((v) => v.status === "idle").length },
    { name: "Maintenance", value: vehicles.filter((v) => v.status === "maintenance").length },
  ];
  const statusData = allStatusData.filter((d) => d.value > 0);
  const activeColors = tremorColors.filter((_, i) => allStatusData[i].value > 0);
  const statusColorIndexMap = Object.fromEntries(
    statusData.map((d, i) => [d.name, i])
  );

  const totalWeeklyCost = mockCostData.reduce((acc, d) => acc + d.actual, 0);
  const totalWeeklySavings = mockCostData.reduce((acc, d) => acc + d.savings, 0);

  const activeVehicleCount = analytics?.activeVehicles ?? vehicles.filter(v => v.status === 'active').length;
  const totalVehicleCount = analytics?.totalVehicles ?? vehicles.length;

  const completedSessions = sessions.filter((s: any) => s.status === 'completed');
  const offPeakSessions = completedSessions.filter((s: any) => s.gridWindow === 'off-peak');
  const offPeakPercent = completedSessions.length > 0
    ? Math.round((offPeakSessions.length / completedSessions.length) * 100)
    : 0;

  const maintenanceCount = vehicles.filter(v => v.status === 'maintenance' || v.status === 'offline').length;
  const fleetUptime = totalVehicleCount > 0
    ? Math.round(((totalVehicleCount - maintenanceCount) / totalVehicleCount) * 100)
    : 0;

  const totalEnergyKwh = completedSessions.reduce((acc: number, s: any) => acc + (s.energyDeliveredKwh || 0), 0);
  const co2PerKwhIce = 0.82;
  const carbonOffset = Math.round(totalEnergyKwh * co2PerKwhIce);

  const gridSavings = Math.round(totalWeeklySavings * (offPeakPercent / 100));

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

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-6 grid grid-cols-2 gap-4">
            <SummaryStatCard
              label="Fleet Uptime"
              value={`${fleetUptime}%`}
              icon={<Pulse weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: 2, periodLabel: "vs last week" }}
              tooltip="Percentage of fleet vehicles currently operational and not in maintenance"
              testId="metric-fleet-uptime"
            />
            <SummaryStatCard
              label="Carbon Offset"
              value={carbonOffset >= 1000 ? `${(carbonOffset / 1000).toFixed(1)}t` : `${carbonOffset}`}
              suffix={carbonOffset >= 1000 ? "CO₂" : "kg CO₂"}
              icon={<Leaf weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: 8, periodLabel: "vs last week" }}
              tooltip="CO₂ emissions avoided by using EVs instead of internal combustion vehicles"
              testId="metric-carbon-offset"
            />
            <SummaryStatCard
              label="Charging Cost"
              value={`₹${(totalWeeklyCost / 1000).toFixed(1)}K`}
              icon={<CurrencyInr weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: -5, periodLabel: "vs last week" }}
              invertColor
              tooltip="Total fleet charging expenditure for the current week"
              testId="metric-weekly-cost"
            />
            <SummaryStatCard
              label="Grid Savings"
              value={`₹${(gridSavings / 1000).toFixed(1)}K`}
              icon={<TrendUp weight="duotone" className="w-5 h-5" />}
              comparison={{ percent: 6, periodLabel: "vs last week" }}
              tooltip="Money saved by scheduling charging sessions during off-peak grid hours"
              testId="metric-grid-savings"
            />
          </div>

          <div className="col-span-6">
            <div className="card-with-corners p-5 h-full" data-testid="card-key-insights">
              <div className="corner-accents" aria-hidden="true" />
              <div className="mb-4">
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Key Insights This Week</h3>
                <p className="text-sm text-muted-foreground mt-1.5 font-heading">
                  Weekly highlights from fleet charging data
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-eco-green-500/10 flex items-center justify-center">
                    <Lightning weight="duotone" className="w-4 h-4 text-eco-green-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-eco-green-500 font-heading">Grid-Smart Savings</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      ₹{gridSavings.toLocaleString()} saved via {offPeakPercent}% off-peak sessions — up 6% from last week. Projected monthly: ₹{(gridSavings * 4.3).toFixed(0).replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-cyan-500/10 flex items-center justify-center">
                    <Leaf weight="duotone" className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-500 font-heading">Sustainability Impact</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {carbonOffset >= 1000 ? `${(carbonOffset / 1000).toFixed(1)}t` : `${carbonOffset} kg`} CO₂ offset this week, up 8% from last week. Equivalent to {Math.round(carbonOffset / 21)} trees planted.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-teal-500/10 flex items-center justify-center">
                    <Pulse weight="duotone" className="w-4 h-4 text-teal-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-teal-500 font-heading">Fleet Health</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {fleetUptime}% uptime this week, up 2% from last week — {maintenanceCount} vehicle{maintenanceCount !== 1 ? 's' : ''} in maintenance, {activeVehicleCount} operational.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="card-span-6">
            <CostChart data={mockCostData} />
          </div>
          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-fleet-status">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Fleet Status Distribution</h3>
                  <p className="text-sm text-muted-foreground mt-2 font-heading">
                    Live operational readiness across all vehicles
                  </p>
                </div>
                <div className="flex items-center gap-2 text-sm text-muted-foreground">
                  <div className="w-2 h-2 rounded-full bg-eco-green-500 animate-pulse" />
                  Live
                </div>
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative">
                    <DonutChart
                      data={statusData}
                      category="value"
                      index="name"
                      colors={activeColors}
                      showAnimation={true}
                      animationDuration={1200}
                      showTooltip={true}
                      showLabel={false}
                      className="h-[260px] w-[260px]"
                      customTooltip={createChartTooltip((v) => `${v} vehicles`, activeColors, statusColorIndexMap, { x: 40, y: -20 }, { hideLabel: true })}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{statusData.reduce((s, d) => s + d.value, 0)}</span>
                      <span className="text-sm text-muted-foreground font-heading">Vehicles</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 pb-2 w-[180px] ml-auto">
                  {statusData.map((item) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div
                          className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${statusColorMap[item.name] ?? "bg-gray-500"}`}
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

          <div className="card-span-12">
            <UsageChart data={mockUsageData} />
          </div>
        </div>
      </div>
    </div>
  );
}
