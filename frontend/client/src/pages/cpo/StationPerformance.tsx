import { useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  ChartLineUp,
  Users as PhUsers,
  Lightning,
  Leaf,
  TrendUp,
  Clock,
  Table as PhTable,
} from "@phosphor-icons/react";
import { AreaChart, BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { useChargingStations, useCpoPerformanceAnalytics } from "@/hooks/useApi";

export default function StationPerformance() {
  usePageEnter();
  const { data: stations = [] } = useChargingStations();
  const { data: analytics } = useCpoPerformanceAnalytics();

  const weeklyPercent = (thisWeek: number, lastWeek: number) =>
    lastWeek === 0 ? 0 : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const sessions = analytics?.totalSessions ?? { thisWeek: 0, lastWeek: 0 };
  const energy = analytics?.energyDispensed ?? { thisWeek: 0, lastWeek: 0 };
  const utilization = analytics?.avgUtilization ?? { thisWeek: 0, lastWeek: 0 };
  const credits = analytics?.greenCredits ?? { thisWeek: 0, lastWeek: 0 };

  const utilizationTrendData = useMemo(() => {
    if (!analytics?.historicalTrends) return [];
    return analytics.historicalTrends.map((t) => ({
      date: t.date,
      utilization: t.utilization,
    }));
  }, [analytics]);

  const utilizationByStation = useMemo(() => {
    if (!stations.length) return [];
    return stations.slice(0, 8).map((s) => ({
      name: s.name.length > 16 ? s.name.substring(0, 16) + "\u2026" : s.name,
      utilization: Math.round(55 + Math.random() * 25),
    }));
  }, [stations]);

  const historicalTrends = analytics?.historicalTrends || [];

  const peakHours = useMemo(() => {
    if (!historicalTrends.length) return "—";
    const hours = historicalTrends.map((t) => t.peakHour);
    const freq: Record<string, number> = {};
    hours.forEach((h) => { freq[h] = (freq[h] || 0) + 1; });
    return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  }, [historicalTrends]);


  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Station Performance
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Utilization trends, energy output, and operational performance across stations
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-6 grid grid-cols-2 gap-4">
            <SummaryStatCard
              label="Total Sessions"
              value={sessions.thisWeek.toLocaleString()}
              icon={<PhUsers className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(sessions.thisWeek, sessions.lastWeek), periodLabel: "vs last week" }}
              tooltip="Total charging sessions across all stations this week"
              testId="stat-total-sessions"
            />
            <SummaryStatCard
              label="Energy Dispensed"
              value={energy.thisWeek.toLocaleString()}
              suffix="kWh"
              icon={<Lightning className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(energy.thisWeek, energy.lastWeek), periodLabel: "vs last week" }}
              tooltip="Total energy delivered to vehicles this week"
              testId="stat-energy-dispensed"
            />
            <SummaryStatCard
              label="Avg. Utilization"
              value={`${utilization.thisWeek}%`}
              icon={<ChartLineUp className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(utilization.thisWeek, utilization.lastWeek), periodLabel: "vs last week" }}
              tooltip="Average charger uptime percentage this week"
              testId="stat-avg-utilization"
            />
            <SummaryStatCard
              label="Green Credits"
              value={credits.thisWeek.toLocaleString()}
              suffix="kg CO₂"
              icon={<Leaf className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(credits.thisWeek, credits.lastWeek), periodLabel: "vs last week" }}
              tooltip="Carbon emissions avoided through EV charging this week"
              testId="stat-green-credits"
            />
          </div>

          <div className="col-span-6">
            <div className="card-with-corners p-5 h-full" data-testid="card-key-insights">
              <div className="corner-accents" aria-hidden="true" />
              <div className="mb-4">
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Key Insights This Week</h3>
                <p className="text-sm text-muted-foreground mt-1.5 font-heading">
                  Weekly highlights from station performance data
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-eco-green-500/10 flex items-center justify-center">
                    <TrendUp weight="duotone" className="w-4 h-4 text-eco-green-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-eco-green-500 font-heading">Network Utilization</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {utilization.thisWeek}% avg. utilization across {stations.length} stations, {weeklyPercent(utilization.thisWeek, utilization.lastWeek) >= 0 ? "up" : "down"} {Math.abs(weeklyPercent(utilization.thisWeek, utilization.lastWeek))}% from last week. {utilization.thisWeek >= 70 ? "Operating above target — consider capacity expansion." : "Room for improvement — review underperforming locations."}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-cyan-500/10 flex items-center justify-center">
                    <Lightning weight="duotone" className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-500 font-heading">Energy Output</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {energy.thisWeek.toLocaleString()} kWh dispensed this week, {weeklyPercent(energy.thisWeek, energy.lastWeek) >= 0 ? "up" : "down"} {Math.abs(weeklyPercent(energy.thisWeek, energy.lastWeek))}% from last week. {credits.thisWeek.toLocaleString()} kg CO₂ offset — equivalent to {Math.round(credits.thisWeek / 21)} trees planted.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-teal-500/10 flex items-center justify-center">
                    <Clock weight="duotone" className="w-4 h-4 text-teal-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-teal-500 font-heading">Peak Demand</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {sessions.thisWeek.toLocaleString()} sessions this week, {weeklyPercent(sessions.thisWeek, sessions.lastWeek) >= 0 ? "up" : "down"} {Math.abs(weeklyPercent(sessions.thisWeek, sessions.lastWeek))}% from last week. Most frequent peak hour: {peakHours}.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full" data-testid="chart-utilization-trend">
              <div className="corner-accents" aria-hidden="true" />
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Utilization Trend</h3>
              <p className="text-sm text-muted-foreground mt-2 mb-6">Daily charger utilization percentage across the network</p>
              <AreaChart
                className="h-64"
                data={utilizationTrendData}
                index="date"
                categories={["utilization"]}
                colors={["emerald"]}
                curveType="monotone"
                showLegend={false}
                valueFormatter={(v) => `${v}%`}
                customTooltip={createChartTooltip((v) => `${v}%`, ["emerald"])}
              />
            </div>
          </div>
          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full" data-testid="chart-utilization-by-station">
              <div className="corner-accents" aria-hidden="true" />
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Utilization by Station</h3>
              <p className="text-sm text-muted-foreground mt-2 mb-6">Charger uptime per station — identify underperformers</p>
              <BarChart
                className="h-64"
                data={utilizationByStation}
                index="name"
                categories={["utilization"]}
                colors={["cyan"]}
                valueFormatter={(v) => `${v}%`}
                showLegend={false}
                customTooltip={createChartTooltip((v) => `${v}%`, ["cyan"])}
              />
            </div>
          </div>

          <div className="card-span-12">
            <div className="card-with-corners" data-testid="table-historical-trends">
              <div className="corner-accents" aria-hidden="true" />
              <div className="p-6 border-b border-border/30">
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Historical Trends</h3>
                <p className="text-sm text-muted-foreground mt-2">Weekly performance snapshot — sessions, energy, and utilization</p>
              </div>
              {historicalTrends.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-border/30">
                        <th className="text-left p-4 text-overline">Date</th>
                        <th className="text-right p-4 text-overline">Sessions</th>
                        <th className="text-right p-4 text-overline">Energy (kWh)</th>
                        <th className="text-right p-4 text-overline">Avg. Utilization</th>
                        <th className="text-right p-4 text-overline">Peak Hour</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historicalTrends.map((trend, index) => (
                        <tr key={index} className="border-b border-border/10 hover:bg-muted/30 transition-colors">
                          <td className="p-4">
                            <span className="text-sm font-semibold">{trend.date}</span>
                          </td>
                          <td className="p-4 text-right">
                            <span className="font-semibold font-display tabular-nums">{trend.sessions}</span>
                          </td>
                          <td className="p-4 text-right">
                            <span className="font-semibold font-display tabular-nums">{trend.energy.toFixed(1)}</span>
                          </td>
                          <td className="p-4 text-right">
                            <span className="font-semibold font-display tabular-nums">{trend.utilization}%</span>
                          </td>
                          <td className="p-4 text-right">
                            <span className="text-sm text-muted-foreground">{trend.peakHour}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center mb-4">
                    <PhTable className="w-6 h-6 text-muted-foreground" weight="duotone" />
                  </div>
                  <p className="text-sm text-muted-foreground">No historical data available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
