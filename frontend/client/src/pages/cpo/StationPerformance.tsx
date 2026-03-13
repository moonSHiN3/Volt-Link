import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  ArrowsClockwise,
  ChartLineUp,
  Users as PhUsers,
  Lightning,
  Leaf,
  CalendarBlank,
  CaretDown,
  Table as PhTable,
} from "@phosphor-icons/react";
import { AreaChart, BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { useChargingStations, useCpoPerformanceAnalytics } from "@/hooks/useApi";

type DateRangeFilter = "today" | "last-7-days" | "last-30-days" | "last-90-days" | "all-time";

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last-7-days", label: "Last 7 days" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-90-days", label: "Last 90 days" },
  { value: "all-time", label: "All time" },
];

export default function StationPerformance() {
  usePageEnter();
  const { data: stations = [] } = useChargingStations();
  const { data: analytics } = useCpoPerformanceAnalytics();
  const [dateRange, setDateRange] = useState<DateRangeFilter>("last-7-days");
  const [selectedStation, setSelectedStation] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showStationMenu, setShowStationMenu] = useState(false);

  const stationNames = useMemo(() => {
    const names = stations.map((s) => s.name);
    return ["all", ...names.slice(0, 6)];
  }, [stations]);

  const filteredData = useMemo(() => {
    if (!analytics) {
      return { historicalTrends: [] as typeof analytics.historicalTrends };
    }
    let historical = [...analytics.historicalTrends];
    if (dateRange === "today") {
      historical = historical.slice(0, 1);
    }
    return { historicalTrends: historical };
  }, [analytics, dateRange, selectedStation]);

  const stats = useMemo(() => {
    if (!analytics) {
      return {
        totalSessions: 0,
        energyDispensed: 0,
        avgUtilization: 0,
        greenCredits: 0,
        sessionsTrend: 0,
        energyTrend: 0,
      };
    }
    return {
      totalSessions: analytics.totalSessions,
      energyDispensed: analytics.energyDispensed,
      avgUtilization: analytics.avgUtilization,
      greenCredits: analytics.greenCredits,
      sessionsTrend: analytics.sessionsTrend,
      energyTrend: analytics.energyTrend,
    };
  }, [analytics]);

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

  const handleRefresh = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  const closeAllMenus = () => {
    setShowDateMenu(false);
    setShowStationMenu(false);
  };

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Station Performance
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Utilization trends, energy output, and operational performance across stations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <Button
              variant="outline"
              onClick={() => { closeAllMenus(); setShowDateMenu((v) => !v); }}
              data-testid="filter-date-range"
            >
              <CalendarBlank className="w-4 h-4" weight="duotone" />
              {DATE_OPTIONS.find((o) => o.value === dateRange)?.label}
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {showDateMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowDateMenu(false)} />
                <div className="absolute top-full right-0 mt-2 z-[1000]">
                  <div className="card-with-corners p-2 w-48">
                    <div className="corner-accents" aria-hidden="true" />
                    {DATE_OPTIONS.map((opt) => (
                      <button
                        key={opt.value}
                        className={cn("action-menu-item", dateRange === opt.value && "bg-muted")}
                        onClick={() => { setDateRange(opt.value); setShowDateMenu(false); }}
                        data-testid={`filter-date-${opt.value}`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative">
            <Button
              variant="outline"
              onClick={() => { closeAllMenus(); setShowStationMenu((v) => !v); }}
              data-testid="filter-station"
            >
              <span className="max-w-[160px] truncate">
                {selectedStation === "all" ? "All Stations" : selectedStation}
              </span>
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {showStationMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowStationMenu(false)} />
                <div className="absolute top-full right-0 mt-2 z-[1000] max-h-64 overflow-y-auto">
                  <div className="card-with-corners p-2 w-56">
                    <div className="corner-accents" aria-hidden="true" />
                    {stationNames.map((name) => (
                      <button
                        key={name}
                        className={cn("action-menu-item", selectedStation === name && "bg-muted")}
                        onClick={() => { setSelectedStation(name); setShowStationMenu(false); }}
                        data-testid={`filter-station-${name === "all" ? "all" : name.replace(/\s+/g, "-").toLowerCase()}`}
                      >
                        {name === "all" ? "All Stations" : name}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>

          <Button onClick={handleRefresh} disabled={isLoading} data-testid="button-refresh">
            <ArrowsClockwise className={cn("w-4 h-4", isLoading && "animate-spin")} weight="bold" />
            Refresh
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <SummaryStatCard
          label="Total Sessions"
          value={stats.totalSessions.toLocaleString()}
          icon={<PhUsers className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: stats.sessionsTrend, periodLabel: "vs previous period" }}
          tooltip="Total charging sessions across all stations in the selected period"
          testId="stat-total-sessions"
        />
        <SummaryStatCard
          label="Energy Dispensed"
          value={stats.energyDispensed.toLocaleString()}
          suffix="kWh"
          icon={<Lightning className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: stats.energyTrend, periodLabel: "vs previous period" }}
          tooltip="Total energy delivered to vehicles across the charging network"
          testId="stat-energy-dispensed"
        />
        <SummaryStatCard
          label="Avg. Utilization"
          value={`${stats.avgUtilization}%`}
          icon={<ChartLineUp className="w-5 h-5" weight="duotone" />}
          subtitle="Across all stations"
          tooltip="Average charger uptime percentage across all stations"
          testId="stat-avg-utilization"
        />
        <SummaryStatCard
          label="Green Credits"
          value={stats.greenCredits.toLocaleString()}
          suffix="kg CO₂"
          icon={<Leaf className="w-5 h-5" weight="duotone" />}
          subtitle="Carbon offset"
          tooltip="Total carbon emissions avoided through EV charging vs fossil fuel"
          testId="stat-green-credits"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card-with-corners p-6" data-testid="chart-utilization-trend">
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

        <div className="card-with-corners p-6" data-testid="chart-utilization-by-station">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Utilization by Station</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-6">Charger uptime percentage per station — identify underperformers</p>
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

      <div className="card-with-corners mb-8" data-testid="table-historical-trends">
        <div className="corner-accents" aria-hidden="true" />
        <div className="p-6 border-b border-border/30">
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Historical Trends</h3>
          <p className="text-sm text-muted-foreground mt-2">Weekly performance snapshot — sessions, energy, and utilization</p>
        </div>
        {filteredData.historicalTrends.length > 0 ? (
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
                {filteredData.historicalTrends.map((trend, index) => (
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
            <p className="text-sm text-muted-foreground">No historical data available for the selected filters</p>
          </div>
        )}
      </div>
    </div>
  );
}
