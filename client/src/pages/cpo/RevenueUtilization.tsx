import { useState, useMemo } from "react";
import { useLocation } from "wouter";
import { cn } from "@/lib/utils";
import { Button } from "@/components/ui/button";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import {
  ArrowsClockwise,
  ChartLineUp,
  CurrencyInr,
  Lightning,
  CalendarBlank,
  CaretDown,
  CaretRight,
  Sun,
  Moon,
  Pulse,
} from "@phosphor-icons/react";
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useTheme } from "@/providers/ThemeProvider";
import { mockCPOStations } from "@/shared/mock-data-stations";
import {
  mockRevenueData,
  filterRevenueData,
  calculateRevenueStats,
} from "@/shared/mock-data-revenue";

type DateRangeFilter = "this-month" | "last-month" | "last-3-months" | "last-6-months" | "this-year";

const DATE_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: "this-month", label: "This Month" },
  { value: "last-month", label: "Last Month" },
  { value: "last-3-months", label: "Last 3 Months" },
  { value: "last-6-months", label: "Last 6 Months" },
  { value: "this-year", label: "This Year" },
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

export default function RevenueUtilization() {
  const [, navigate] = useLocation();
  const { actualTheme } = useTheme();
  const isDark = actualTheme === "dark";

  const [dateRange, setDateRange] = useState<DateRangeFilter>("this-month");
  const [selectedStation, setSelectedStation] = useState("all");
  const [isLoading, setIsLoading] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showStationMenu, setShowStationMenu] = useState(false);

  const stationNames = useMemo(() => {
    const names = mockCPOStations.map((s) => s.name);
    return ["all", ...names.slice(0, 6)];
  }, []);

  const filteredData = useMemo(() => {
    return filterRevenueData(mockRevenueData, { dateRange, station: selectedStation });
  }, [dateRange, selectedStation]);

  const stats = useMemo(() => {
    return calculateRevenueStats(filteredData);
  }, [filteredData]);

  const handleRefresh = async () => {
    setIsLoading(true);
    await new Promise((resolve) => setTimeout(resolve, 1000));
    setIsLoading(false);
  };

  const closeAllMenus = () => {
    setShowDateMenu(false);
    setShowStationMenu(false);
  };

  const maxStationRevenue = Math.max(...filteredData.topStations.map((s) => s.revenue));

  const chartTooltipStyle = {
    backgroundColor: isDark ? "#1a1a1a" : "#ffffff",
    border: `1px solid ${isDark ? "rgba(255,255,255,0.15)" : "rgba(0,0,0,0.08)"}`,
    borderRadius: "0.75rem",
    fontSize: "12px",
    color: isDark ? "#fff" : "#111",
    padding: "12px 16px",
  };

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Revenue & Utilization
          </h1>
          <p className="text-sm text-muted-foreground mt-1 tracking-[0.02em]">
            Financial analytics, grid pricing intelligence, and demand forecasts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={handleRefresh} disabled={isLoading} data-testid="button-refresh">
            <ArrowsClockwise className={cn("w-4 h-4", isLoading && "animate-spin")} weight="bold" />
            Refresh
          </Button>
          <Button data-testid="button-update-pricing" onClick={() => navigate("/pricing")}>
            Update Pricing
            <CaretRight className="w-4 h-4" weight="bold" />
          </Button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
        <div className="relative">
          <button
            className="w-full search-input h-10 text-left flex items-center justify-between cursor-pointer"
            onClick={() => { closeAllMenus(); setShowDateMenu((v) => !v); }}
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
          <button
            className="w-full search-input h-10 text-left flex items-center justify-between cursor-pointer"
            onClick={() => { closeAllMenus(); setShowStationMenu((v) => !v); }}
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
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatCard
          icon={CurrencyInr}
          label="Total Revenue"
          value={`₹${stats.totalRevenue.toLocaleString("en-IN")}`}
          trend={stats.revenueTrend}
          trendLabel="vs previous period"
        />
        <StatCard
          icon={Pulse}
          label="Avg. Utilization"
          value={`${stats.avgUtilization}%`}
          subtitle="Across all stations"
        />
        <StatCard
          icon={Lightning}
          label="Energy Sold"
          value={`${stats.energySold.toLocaleString("en-IN")} kWh`}
          trend={stats.energyTrend}
          trendLabel="vs previous period"
        />
        <StatCard
          icon={ChartLineUp}
          label="Avg. Rate"
          value={`₹${stats.avgRate}/kWh`}
          subtitle="Weighted average"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card-with-corners p-6" data-testid="chart-revenue-trend">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Revenue Trend</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={filteredData.revenueTrendData} margin={{ top: 5, right: 10, left: -10, bottom: 0 }}>
                <defs>
                  <linearGradient id="revenueGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={isDark ? "#04eaaa" : "#028c66"} stopOpacity={0.3} />
                    <stop offset="95%" stopColor={isDark ? "#04eaaa" : "#028c66"} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} />
                <XAxis
                  dataKey="day"
                  tick={{ fontSize: 11, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [`₹${value.toLocaleString("en-IN")}`, "Revenue"]}
                />
                <Area
                  type="monotone"
                  dataKey="revenue"
                  stroke={isDark ? "#04eaaa" : "#028c66"}
                  strokeWidth={2}
                  fill="url(#revenueGradient)"
                  animationDuration={1200}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-with-corners p-6" data-testid="chart-top-stations">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Top Stations by Revenue</h3>
          <div className="space-y-4">
            {filteredData.topStations.map((station, index) => (
              <div key={index}>
                <div className="flex items-center justify-between text-sm mb-2">
                  <span className="font-semibold">{station.name}</span>
                  <span className="text-muted-foreground font-display tabular-nums">
                    ₹{station.revenue.toLocaleString("en-IN")}
                  </span>
                </div>
                <div className="relative h-3 bg-muted/40 rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 left-0 h-full rounded-full transition-all duration-500"
                    style={{
                      width: `${(station.revenue / maxStationRevenue) * 100}%`,
                      background: "linear-gradient(-136.286deg, #04eaaa 0%, #10a6de 100%)",
                    }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-8">
        <div className="card-with-corners p-6" data-testid="chart-utilization">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Utilization by Station</h3>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={filteredData.topStations.map((s) => ({
                  name: s.name.length > 16 ? s.name.substring(0, 16) + "…" : s.name,
                  utilization: Math.round(55 + Math.random() * 25),
                }))}
                margin={{ top: 5, right: 10, left: -10, bottom: 0 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke={isDark ? "rgba(255,255,255,0.06)" : "rgba(0,0,0,0.06)"} />
                <XAxis
                  dataKey="name"
                  tick={{ fontSize: 10, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                />
                <YAxis
                  tick={{ fontSize: 11, fill: isDark ? "#888" : "#666" }}
                  tickLine={false}
                  axisLine={false}
                  tickFormatter={(v) => `${v}%`}
                  domain={[0, 100]}
                />
                <Tooltip
                  contentStyle={chartTooltipStyle}
                  formatter={(value: number) => [`${value}%`, "Utilization"]}
                />
                <Bar
                  dataKey="utilization"
                  fill={isDark ? "#10a6de" : "#0a6486"}
                  radius={[4, 4, 0, 0]}
                  animationDuration={1200}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="card-with-corners p-6" data-testid="section-peak-offpeak">
          <div className="corner-accents" />
          <h3 className="text-base font-bold mb-6">Peak vs Off-Peak Usage</h3>
          <div className="space-y-6">
            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Sun className="w-5 h-5 text-orange-500" weight="duotone" />
                  <span className="font-semibold text-sm">Peak Hours</span>
                </div>
                <span className="text-xs text-muted-foreground">6 PM – 10 PM</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sessions</span>
                  <span className="font-semibold font-display tabular-nums">{stats.peakSessions}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-semibold font-display tabular-nums">₹{stats.peakRevenue.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Avg. Rate</span>
                  <span className="font-semibold font-display tabular-nums">₹{stats.peakRate}/kWh</span>
                </div>
              </div>
            </div>

            <div className="h-px bg-border/30" />

            <div>
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <Moon className="w-5 h-5 text-eco-blue-500" weight="duotone" />
                  <span className="font-semibold text-sm">Off-Peak Hours</span>
                </div>
                <span className="text-xs text-muted-foreground">10 PM – 6 AM</span>
              </div>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Sessions</span>
                  <span className="font-semibold font-display tabular-nums">{stats.offPeakSessions}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Revenue</span>
                  <span className="font-semibold font-display tabular-nums">₹{stats.offPeakRevenue.toLocaleString("en-IN")}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">Avg. Rate</span>
                  <span className="font-semibold font-display tabular-nums">₹{stats.offPeakRate}/kWh</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="card-with-corners mb-8" data-testid="section-grid-pricing">
        <div className="corner-accents" />
        <div className="p-6 border-b border-border/30">
          <h3 className="text-base font-bold">Grid Pricing Intelligence</h3>
          <p className="text-sm text-muted-foreground mt-1">
            Current DISCOM rates, time-of-use windows, and demand forecasts
          </p>
        </div>

        <div className="p-6">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            <div>
              <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-4">Current DISCOM Rates</h4>
              <div className="space-y-3">
                <div className="flex items-center justify-between p-3 rounded-lg bg-muted/30">
                  <div>
                    <div className="text-sm font-semibold">Base Rate (Grid)</div>
                    <div className="text-xs text-muted-foreground">Non-renewable energy</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black font-display tabular-nums">₹6.50</div>
                    <div className="text-xs text-muted-foreground">/kWh</div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-eco-green-500/10 border border-eco-green-500/20">
                  <div>
                    <div className="text-sm font-semibold text-eco-green-700 dark:text-eco-green-500">RE Rate (Solar)</div>
                    <div className="text-xs text-muted-foreground">Renewable energy</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black font-display tabular-nums text-eco-green-700 dark:text-eco-green-500">₹5.20</div>
                    <div className="text-xs text-muted-foreground">/kWh</div>
                  </div>
                </div>

                <div className="flex items-center justify-between p-3 rounded-lg bg-orange-500/10 border border-orange-500/20">
                  <div>
                    <div className="text-sm font-semibold text-orange-600 dark:text-orange-500">Peak Surcharge</div>
                    <div className="text-xs text-muted-foreground">6 PM – 10 PM</div>
                  </div>
                  <div className="text-right">
                    <div className="text-lg font-black font-display tabular-nums text-orange-600 dark:text-orange-500">+₹2.00</div>
                    <div className="text-xs text-muted-foreground">/kWh</div>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-xs text-muted-foreground uppercase tracking-wide mb-4">Demand Forecast (Next 7 Days)</h4>
              <div className="space-y-2">
                {filteredData.demandForecast.map((forecast, index) => (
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
          </div>
        </div>

        <div className="p-6 border-t border-border/30 bg-eco-blue-500/5 rounded-b-[1rem]">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-lg bg-eco-blue-500/20 flex items-center justify-center flex-shrink-0">
              <ChartLineUp className="w-5 h-5 text-eco-blue-500" weight="duotone" />
            </div>
            <div className="flex-1">
              <h4 className="text-sm font-semibold mb-1">AI Pricing Recommendation</h4>
              <p className="text-sm text-muted-foreground mb-3">
                Based on current DISCOM rates and demand forecast, consider increasing peak-hour rates by 15%
                to optimize revenue during high-demand periods.
              </p>
              <Button size="sm" data-testid="button-update-pricing-cta" onClick={() => navigate("/pricing")}>
                Update Pricing
                <CaretRight className="w-4 h-4" weight="bold" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
