import { useState, useMemo } from "react";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  ArrowsClockwise,
  ChartLineUp,
  Users as PhUsers,
  Lightning,
  Leaf,
  CalendarBlank,
  CaretDown,
} from "@phosphor-icons/react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { useTheme } from "@/providers/ThemeProvider";
import { mockCPOStations } from "@/shared/mock-data-stations";
import {
  mockPerformanceData,
  filterPerformanceData,
  calculatePerformanceStats,
} from "@/shared/mock-data-performance";

type DateRangeFilter = "today" | "last-7-days" | "last-30-days" | "last-90-days" | "all-time";
type BookingTypeFilter = "all" | "fleet" | "b2c";

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: "today", label: "Today" },
  { value: "last-7-days", label: "Last 7 days" },
  { value: "last-30-days", label: "Last 30 days" },
  { value: "last-90-days", label: "Last 90 days" },
  { value: "all-time", label: "All time" },
];

const BOOKING_OPTIONS: { value: BookingTypeFilter; label: string }[] = [
  { value: "all", label: "All Bookings" },
  { value: "fleet", label: "Fleet (B2B)" },
  { value: "b2c", label: "Consumer (B2C)" },
];

interface StatCardProps {
  icon: typeof Lightning;
  label: string;
  value: string;
  trend?: number;
  trendLabel?: string;
  subtitle?: string;
}

function StatCard({ icon: Icon, label, value, trend, trendLabel, subtitle }: StatCardProps) {
  return (
    <div className="card-with-corners p-6" data-testid={`stat-${label.toLowerCase().replace(/[\s.]+/g, "-")}`}>
      <div className="corner-accents" />
      <div className="flex items-start justify-between mb-4">
        <div className="text-xs text-muted-foreground uppercase tracking-wide">{label}</div>
        <div className="w-10 h-10 rounded-lg bg-muted/60 flex items-center justify-center">
          <Icon className="w-5 h-5 text-muted-foreground" weight="duotone" />
        </div>
      </div>
      <div className="text-3xl font-black font-display tabular-nums mb-2">{value}</div>
      {trend !== undefined && trendLabel && (
        <div
          className={cn(
            "flex items-center gap-1 text-sm font-semibold",
            trend > 0 ? "text-eco-green-500" : trend < 0 ? "text-volt-warning-red" : "text-muted-foreground"
          )}
        >
          {trend > 0 ? (
            <TrendingUp className="w-4 h-4" />
          ) : trend < 0 ? (
            <TrendingDown className="w-4 h-4" />
          ) : (
            <Minus className="w-4 h-4" />
          )}
          <span className="font-display tabular-nums">
            {trend > 0 ? "+" : ""}
            {trend}%
          </span>
          <span className="text-muted-foreground ml-1">{trendLabel}</span>
        </div>
      )}
      {subtitle && <div className="text-sm text-muted-foreground">{subtitle}</div>}
    </div>
  );
}

export default function StationPerformance() {
  const { actualTheme } = useTheme();
  const isDark = actualTheme === "dark";

  const [dateRange, setDateRange] = useState<DateRangeFilter>("last-7-days");
  const [selectedStation, setSelectedStation] = useState("all");
  const [bookingType, setBookingType] = useState<BookingTypeFilter>("all");
  const [isLoading, setIsLoading] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showStationMenu, setShowStationMenu] = useState(false);
  const [showBookingMenu, setShowBookingMenu] = useState(false);

  const stationNames = useMemo(() => {
    const names = mockCPOStations.map((s) => s.name);
    return ["all", ...names.slice(0, 6)];
  }, []);

  const filteredData = useMemo(() => {
    return filterPerformanceData(mockPerformanceData, {
      dateRange,
      station: selectedStation,
      bookingType,
    });
  }, [dateRange, selectedStation, bookingType]);

  const stats = useMemo(() => {
    return calculatePerformanceStats(filteredData);
  }, [filteredData]);

  const handleRefresh = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  const pieData = [
    { name: "Fleet (B2B)", value: stats.fleetBookings, color: isDark ? "#10a6de" : "#0a6486" },
    { name: "Consumer (B2C)", value: stats.b2cBookings, color: isDark ? "#04eaaa" : "#028c66" },
  ];

  const chartTooltipStyle = {
    backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
    border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.08)"}`,
    borderRadius: "0.75rem",
    fontSize: "12px",
    color: isDark ? "#fff" : "#111",
    padding: "12px 16px",
  };

  const closeAllMenus = () => {
    setShowDateMenu(false);
    setShowStationMenu(false);
    setShowBookingMenu(false);
  };

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Station Performance
          </h1>
          <p className="text-sm text-muted-foreground mt-1 tracking-[0.02em]">
            Real-time traffic, booking analytics, and performance insights
          </p>
        </div>
        <Button onClick={handleRefresh} disabled={isLoading} data-testid="button-refresh">
          <ArrowsClockwise className={cn("w-4 h-4", isLoading && "animate-spin")} weight="bold" />
          Refresh
        </Button>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="relative">
          <button
            className="w-full search-input h-10 text-left flex items-center justify-between cursor-pointer"
            onClick={() => {
              closeAllMenus();
              setShowDateMenu((v) => !v);
            }}
            data-testid="filter-date-range"
          >
            <span className="text-sm flex items-center gap-2">
              <CalendarBlank className="w-4 h-4 text-muted-foreground" weight="duotone" />
              {DATE_OPTIONS.find((o) => o.value === dateRange)?.label}
            </span>
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
          </button>
          {showDateMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowDateMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                <div className="card-with-corners p-2">
                  <div className="corner-accents" />
                  {DATE_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={cn("action-menu-item", dateRange === opt.value && "bg-muted")}
                      onClick={() => {
                        setDateRange(opt.value);
                        setShowDateMenu(false);
                      }}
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
          <button
            className="w-full search-input h-10 text-left flex items-center justify-between cursor-pointer"
            onClick={() => {
              closeAllMenus();
              setShowStationMenu((v) => !v);
            }}
            data-testid="filter-station"
          >
            <span className="text-sm truncate">
              {selectedStation === "all" ? "All Stations" : selectedStation}
            </span>
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
          </button>
          {showStationMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowStationMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000] max-h-64 overflow-y-auto">
                <div className="card-with-corners p-2">
                  <div className="corner-accents" />
                  {stationNames.map((name) => (
                    <button
                      key={name}
                      className={cn("action-menu-item", selectedStation === name && "bg-muted")}
                      onClick={() => {
                        setSelectedStation(name);
                        setShowStationMenu(false);
                      }}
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

        <div className="relative">
          <button
            className="w-full search-input h-10 text-left flex items-center justify-between cursor-pointer"
            onClick={() => {
              closeAllMenus();
              setShowBookingMenu((v) => !v);
            }}
            data-testid="filter-booking-type"
          >
            <span className="text-sm">
              {BOOKING_OPTIONS.find((o) => o.value === bookingType)?.label}
            </span>
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
          </button>
          {showBookingMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowBookingMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                <div className="card-with-corners p-2">
                  <div className="corner-accents" />
                  {BOOKING_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={cn("action-menu-item", bookingType === opt.value && "bg-muted")}
                      onClick={() => {
                        setBookingType(opt.value);
                        setShowBookingMenu(false);
                      }}
                      data-testid={`filter-booking-${opt.value}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={PhUsers}
          label="Total Sessions"
          value={stats.totalSessions.toLocaleString()}
          trend={stats.sessionsTrend}
          trendLabel="vs previous period"
        />
        <StatCard
          icon={Lightning}
          label="Energy Dispensed"
          value={`${stats.energyDispensed.toLocaleString()} kWh`}
          trend={stats.energyTrend}
          trendLabel="vs previous period"
        />
        <StatCard
          icon={ChartLineUp}
          label="Avg. Utilization"
          value={`${stats.avgUtilization}%`}
          subtitle="Across all stations"
        />
        <StatCard
          icon={Leaf}
          label="Green Credits"
          value={stats.greenCredits.toLocaleString()}
          subtitle={`Carbon offset (kg CO₂)`}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card-with-corners p-6" data-testid="chart-traffic-inflow">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Real-Time Traffic Inflow</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredData.trafficData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="trafficGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? "#04eaaa" : "#028c66"} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={isDark ? "#04eaaa" : "#028c66"} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} />
                <XAxis
                  dataKey="hour"
                  tick={{ fontSize: 11, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                  interval={2}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                />
                <Tooltip contentStyle={chartTooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="sessions"
                  stroke={isDark ? "#04eaaa" : "#028c66"}
                  strokeWidth={2}
                  fill="url(#trafficGradient)"
                  animationDuration={1200}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-with-corners p-6" data-testid="chart-booking-distribution">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Booking Distribution</h3>
          <div className="h-64 flex items-center">
            <div className="h-[200px] w-[200px] mx-auto">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={pieData}
                    cx="50%"
                    cy="50%"
                    innerRadius={55}
                    outerRadius={85}
                    paddingAngle={3}
                    dataKey="value"
                    animationDuration={1200}
                  >
                    {pieData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip contentStyle={chartTooltipStyle} />
                </PieChart>
              </ResponsiveContainer>
            </div>
            <div className="space-y-4 flex-1">
              {pieData.map((item) => (
                <div key={item.name} className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: item.color }} />
                    <span className="text-xs text-muted-foreground">{item.name}</span>
                  </div>
                  <span className="text-xs font-display tabular-nums font-semibold">{item.value}%</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      <div className="card-with-corners mb-8" data-testid="table-historical-trends">
        <div className="corner-accents" />
        <div className="p-6 border-b border-border/30">
          <h3 className="text-base font-bold">Historical Trends</h3>
        </div>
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
      </div>

      <div className="card-with-corners p-6" data-testid="section-green-credits">
        <div className="corner-accents" />
        <div className="flex items-center justify-between mb-6 gap-4">
          <div>
            <h3 className="text-base font-bold mb-1">Green Credits Tracker</h3>
            <p className="text-sm text-muted-foreground">
              Environmental impact from renewable energy charging
            </p>
          </div>
          <div className="w-14 h-14 rounded-full bg-eco-green-500/15 flex items-center justify-center flex-shrink-0">
            <Leaf className="w-7 h-7 text-eco-green-500" weight="duotone" />
          </div>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Total Credits Earned</div>
            <div className="text-3xl font-black font-display tabular-nums mb-1">
              {stats.greenCredits.toLocaleString()}
            </div>
            <div className="text-sm text-muted-foreground">kg CO₂ offset</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Renewable Energy %</div>
            <div className="text-3xl font-black font-display tabular-nums mb-1">{stats.renewablePercent}%</div>
            <div className="text-sm text-muted-foreground">of total energy</div>
          </div>
          <div>
            <div className="text-xs text-muted-foreground uppercase tracking-wide mb-2">Trees Equivalent</div>
            <div className="text-3xl font-black font-display tabular-nums mb-1">
              {Math.round(stats.greenCredits / 21)}
            </div>
            <div className="text-sm text-muted-foreground">trees planted</div>
          </div>
        </div>
      </div>
    </div>
  );
}
