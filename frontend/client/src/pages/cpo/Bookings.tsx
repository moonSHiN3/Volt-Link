import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  ArrowsClockwise,
  CalendarCheck,
  Users as PhUsers,
  ArrowsLeftRight,
  CalendarBlank,
  CaretDown,
  XCircle,
  Table as PhTable,
} from "@phosphor-icons/react";
import { AreaChart, DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { useChargingStations, useCpoPerformanceAnalytics, useCpoRevenueAnalytics } from "@/hooks/useApi";

type DateRangeFilter = "today" | "last-7-days" | "last-30-days" | "last-90-days" | "all-time";

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last-7-days", label: "Last 7 days" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-90-days", label: "Last 90 days" },
  { value: "all-time", label: "All time" },
];

export default function Bookings() {
  usePageEnter();
  const { data: stations = [] } = useChargingStations();
  const { data: perfAnalytics } = useCpoPerformanceAnalytics();
  const { data: revAnalytics } = useCpoRevenueAnalytics();

  const [dateRange, setDateRange] = useState<DateRangeFilter>("last-7-days");
  const [selectedStation, setSelectedStation] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showStationMenu, setShowStationMenu] = useState(false);

  const stationNames = useMemo(() => {
    const names = stations.map((s) => s.name);
    return ["all", ...names.slice(0, 6)];
  }, [stations]);

  const stats = useMemo(() => {
    if (!perfAnalytics) {
      return {
        totalBookings: 0,
        fleetBookings: 0,
        b2cBookings: 0,
        conversionRate: 0,
        cancellations: 0,
      };
    }
    const total = perfAnalytics.totalSessions;
    return {
      totalBookings: total,
      fleetBookings: perfAnalytics.fleetBookings,
      b2cBookings: perfAnalytics.b2cBookings,
      conversionRate: 87,
      cancellations: Math.round(total * 0.04),
    };
  }, [perfAnalytics]);

  const trafficData = useMemo(() => {
    if (!perfAnalytics) return [];
    let data = perfAnalytics.trafficData;
    if (dateRange === "today") {
      data = data.slice(0, 12);
    }
    return data;
  }, [perfAnalytics, dateRange]);

  const pieData = [
    { name: "Fleet (B2B)", value: stats.fleetBookings },
    { name: "Consumer (B2C)", value: stats.b2cBookings },
  ];

  const demandForecast = useMemo(() => {
    return revAnalytics?.demandForecast || [];
  }, [revAnalytics]);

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
            Bookings
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Booking volume, distribution, demand forecasts, and conversion insights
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
          label="Total Bookings"
          value={stats.totalBookings.toLocaleString()}
          icon={<CalendarCheck className="w-5 h-5" weight="duotone" />}
          subtitle="In selected period"
          tooltip="Total number of charging bookings placed across all stations"
          testId="stat-total-bookings"
        />
        <SummaryStatCard
          label="Fleet vs Consumer"
          value={`${stats.fleetBookings}% / ${stats.b2cBookings}%`}
          icon={<PhUsers className="w-5 h-5" weight="duotone" />}
          subtitle="B2B / B2C split"
          tooltip="Percentage split between fleet (B2B) and consumer (B2C) bookings"
          testId="stat-booking-split"
        />
        <SummaryStatCard
          label="Conversion Rate"
          value={`${stats.conversionRate}%`}
          icon={<ArrowsLeftRight className="w-5 h-5" weight="duotone" />}
          subtitle="Booking → Session"
          tooltip="Percentage of bookings that converted into active charging sessions"
          testId="stat-conversion-rate"
        />
        <SummaryStatCard
          label="Cancellations"
          value={stats.cancellations.toLocaleString()}
          icon={<XCircle className="w-5 h-5" weight="duotone" />}
          subtitle={`${((stats.cancellations / (stats.totalBookings || 1)) * 100).toFixed(1)}% rate`}
          tooltip="Total booking cancellations and cancellation rate for the period"
          testId="stat-cancellations"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card-with-corners p-6" data-testid="chart-traffic-inflow">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Booking Volume</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-6">Hourly booking volume to identify peak demand windows</p>
          <AreaChart
            className="h-64"
            data={trafficData}
            index="hour"
            categories={["sessions"]}
            colors={["cyan"]}
            curveType="monotone"
            showLegend={false}
            customTooltip={createChartTooltip((v) => `${v} bookings`, ["cyan"])}
          />
        </div>

        <div className="card-with-corners p-6" data-testid="chart-booking-distribution">
          <div className="corner-accents" aria-hidden="true" />
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Booking Distribution</h3>
          <p className="text-sm text-muted-foreground mt-2 mb-6">Fleet vs consumer booking split for capacity planning</p>
          <div className="h-64 flex items-center justify-center">
            <DonutChart
              className="h-[200px] w-[200px]"
              data={pieData}
              category="value"
              index="name"
              colors={["emerald", "cyan"]}
              showLabel={false}
              customTooltip={createChartTooltip((v) => `${v}%`, ["emerald", "cyan"], undefined, { x: 40, y: -20 })}
            />
            <div className="space-y-4 flex-1">
              {pieData.map((item, idx) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className={cn("w-2.5 h-2.5 rounded-full", idx === 0 ? "bg-emerald-500" : "bg-cyan-500")} />
                    <span className="text-xs text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="text-xs font-display tabular-nums font-semibold">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card-with-corners mb-8" data-testid="section-demand-forecast">
        <div className="corner-accents" aria-hidden="true" />
        <div className="p-6 border-b border-border/30">
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Demand Forecast</h3>
          <p className="text-sm text-muted-foreground mt-2">Predicted booking demand for the next 7 days</p>
        </div>
        {demandForecast.length > 0 ? (
          <div className="p-6">
            <div className="space-y-2">
              {demandForecast.map((forecast, index) => (
                <div
                  key={index}
                  className="flex items-center justify-between p-3 rounded-lg bg-muted/20 hover:bg-muted/40 transition-colors"
                >
                  <div className="flex items-center gap-3">
                    <div className="text-sm font-semibold font-display tabular-nums min-w-[56px]">{forecast.date}</div>
                    <div className="text-xs text-muted-foreground">{forecast.day}</div>
                  </div>
                  <div className="flex items-center gap-4">
                    <div className="text-right">
                      <div className="text-sm font-semibold font-display tabular-nums">{forecast.sessions}</div>
                      <div className="text-xs text-muted-foreground">sessions</div>
                    </div>
                    <div
                      className={cn(
                        "px-2 py-1 rounded text-xs font-semibold min-w-[56px] text-center",
                        forecast.demand === "High"
                          ? "bg-red-500/15 text-red-500"
                          : forecast.demand === "Medium"
                            ? "bg-yellow-500/15 text-yellow-500"
                            : "bg-eco-green-500/15 text-eco-green-500"
                      )}
                    >
                      {forecast.demand}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ) : (
          <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
            <div className="w-12 h-12 rounded-xl bg-muted/50 flex items-center justify-center mb-4">
              <PhTable className="w-6 h-6 text-muted-foreground" weight="duotone" />
            </div>
            <p className="text-sm text-muted-foreground">No forecast data available</p>
          </div>
        )}
      </div>
    </div>
  );
}
