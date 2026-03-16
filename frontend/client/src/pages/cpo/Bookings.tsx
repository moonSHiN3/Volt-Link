import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  CalendarCheck,
  Users as PhUsers,
  ArrowsLeftRight,
  XCircle,
  CalendarBlank,
} from "@phosphor-icons/react";
import { BarChart, DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { useCpoBookingsAnalytics } from "@/hooks/useApi";
import { TimeRangeFilter, type TimeRange } from "@/components/ui/time-range-filter";

const DAY_COUNTS: Record<TimeRange, number> = { "7d": 7, "30d": 30, "90d": 90 };

function deterministicRandom(seed: number): number {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

export default function Bookings() {
  usePageEnter();
  const { data: analytics } = useCpoBookingsAnalytics();

  const [volumeRange, setVolumeRange] = useState<TimeRange>("7d");
  const [distributionRange, setDistributionRange] = useState<TimeRange>("7d");
  const [fleetDistRange, setFleetDistRange] = useState<TimeRange>("7d");

  const weeklyPercent = (thisWeek: number, lastWeek: number) =>
    lastWeek === 0 ? 0 : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const totalBookings = analytics?.totalBookings ?? { thisWeek: 0, lastWeek: 0 };
  const fleetShare = analytics?.fleetShare ?? { thisWeek: 0, lastWeek: 0 };
  const consumerShare = analytics?.consumerShare ?? { thisWeek: 0, lastWeek: 0 };
  const conversionRate = analytics?.conversionRate ?? { thisWeek: 0, lastWeek: 0 };
  const cancellations = analytics?.cancellations ?? { thisWeek: 0, lastWeek: 0 };

  const PEAK_HOURS = new Set(["5 PM", "6 PM", "7 PM", "8 PM", "9 PM"]);

  const trafficData = useMemo(() => {
    if (!analytics) return [];
    const days = DAY_COUNTS[volumeRange];
    const scale = days / 7;
    return analytics.trafficData.map((d, i) => {
      const driftSeed = d.hour.length * 13 + i * 7 + days;
      const growthFactor = 1 + (deterministicRandom(driftSeed) - 0.4) * 0.25;
      const total = Math.round(d.bookings * scale * growthFactor);
      const isPeak = PEAK_HOURS.has(d.hour);
      return {
        hour: d.hour,
        Peak: isPeak ? total : 0,
        "Off-Peak": isPeak ? 0 : total,
      };
    });
  }, [analytics, volumeRange]);

  const pieData = useMemo(() => {
    if (!analytics) return [{ name: "Fleet (B2B)", value: 0 }, { name: "Consumer (B2C)", value: 0 }];
    const days = DAY_COUNTS[distributionRange];
    const total = totalBookings.thisWeek * (days / 7);
    const fleetDrift = deterministicRandom(days * 3 + 11);
    const fleetPct = (fleetShare.thisWeek + (fleetDrift - 0.5) * 4) / 100;
    return [
      { name: "Fleet (B2B)", value: Math.round(total * fleetPct) },
      { name: "Consumer (B2C)", value: Math.round(total * (1 - fleetPct)) },
    ];
  }, [analytics, distributionRange, fleetShare, totalBookings]);

  const FLEET_ENTRIES = [
    { name: "GreenCab Logistics", base: 32, color: "#04eaaa" },
    { name: "EcoRide Fleet", base: 24, color: "#10a6de" },
    { name: "Metro EV Services", base: 18, color: "#207071" },
    { name: "SwiftCharge Transport", base: 15, color: "#f59e0b" },
    { name: "CityLink EVs", base: 11, color: "#5A6D7A" },
    { name: "VoltRun Mobility", base: 9, color: "#04eaaa" },
    { name: "ChargeGrid Corp", base: 7, color: "#10a6de" },
    { name: "PrimEV Haulers", base: 5, color: "#207071" },
  ];

  const fleetDistData = useMemo(() => {
    const days = DAY_COUNTS[fleetDistRange];
    const fleetTotal = pieData[0]?.value ?? 0;
    const entries = FLEET_ENTRIES.map((f, i) => {
      const driftSeed = f.name.length * 7 + i * 13 + days;
      const drift = (deterministicRandom(driftSeed) - 0.5) * 4;
      const pct = f.base + drift;
      return { ...f, pct, value: Math.round((pct / 100) * fleetTotal) };
    }).sort((a, b) => b.value - a.value);
    return entries;
  }, [fleetDistRange, pieData]);

  const demandForecast = analytics?.demandForecast ?? [];

  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Bookings
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Booking volume, distribution, demand forecasts, and conversion insights
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          <SummaryStatCard
            label="Total Bookings"
            value={totalBookings.thisWeek.toLocaleString()}
            icon={<CalendarCheck className="w-5 h-5" weight="duotone" />}
            comparison={{ percent: weeklyPercent(totalBookings.thisWeek, totalBookings.lastWeek), periodLabel: "vs last week" }}
            tooltip="Total number of charging bookings placed across all stations this week"
            testId="stat-total-bookings"
          />
          <SummaryStatCard
            label="Fleet vs Consumer"
            value={`${fleetShare.thisWeek}% / ${consumerShare.thisWeek}%`}
            icon={<PhUsers className="w-5 h-5" weight="duotone" />}
            comparison={{ percent: weeklyPercent(fleetShare.thisWeek, fleetShare.lastWeek), periodLabel: "vs last week" }}
            tooltip="Percentage split between fleet (B2B) and consumer (B2C) bookings this week"
            testId="stat-booking-split"
          />
          <SummaryStatCard
            label="Conversion Rate"
            value={`${conversionRate.thisWeek}%`}
            icon={<ArrowsLeftRight className="w-5 h-5" weight="duotone" />}
            comparison={{ percent: weeklyPercent(conversionRate.thisWeek, conversionRate.lastWeek), periodLabel: "vs last week" }}
            tooltip="Percentage of bookings that converted into active charging sessions this week"
            testId="stat-conversion-rate"
          />
          <SummaryStatCard
            label="Cancellations"
            value={cancellations.thisWeek.toLocaleString()}
            icon={<XCircle className="w-5 h-5" weight="duotone" />}
            comparison={{ percent: weeklyPercent(cancellations.thisWeek, cancellations.lastWeek), periodLabel: "vs last week" }}
            invertColor
            tooltip="Total booking cancellations this week — lower is better"
            testId="stat-cancellations"
          />
        </div>

        <div className="dashboard-grid">
          <div className="card-span-12">
            <div className="card-with-corners p-6" data-testid="chart-booking-volume">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Booking Volume</h3>
                  <p className="text-sm text-muted-foreground mt-2">Hourly booking volume to identify peak demand windows</p>
                </div>
                <TimeRangeFilter value={volumeRange} onChange={setVolumeRange} variant="tabs" testId="filter-volume" />
              </div>
              <div className="h-[300px]">
                <BarChart
                  className="h-full"
                  data={trafficData}
                  index="hour"
                  categories={["Peak", "Off-Peak"]}
                  colors={["emerald", "slate"]}
                  stack={true}
                  showLegend={true}
                  showAnimation={true}
                  customTooltip={createChartTooltip((v) => `${v} bookings`, ["emerald", "slate"])}
                />
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-booking-distribution">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Booking Distribution</h3>
                  <p className="text-sm text-muted-foreground mt-2">Fleet vs consumer booking split for capacity planning</p>
                </div>
                <TimeRangeFilter value={distributionRange} onChange={setDistributionRange} variant="dropdown" testId="filter-distribution" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative">
                    <DonutChart
                      className="h-[260px] w-[260px]"
                      data={pieData}
                      category="value"
                      index="name"
                      colors={["emerald", "cyan"]}
                      showLabel={false}
                      showAnimation={true}
                      customTooltip={createChartTooltip((v) => `${v.toLocaleString("en-IN")} bookings`, ["emerald", "cyan"], undefined, { x: 40, y: -20 }, { hideLabel: true })}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{(totalBookings.thisWeek / 1000).toFixed(1)}K</span>
                      <span className="text-sm text-muted-foreground font-heading">Total Bookings</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 pb-2 w-[180px] ml-auto">
                  {pieData.map((item, idx) => (
                    <div key={item.name} className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className={cn("w-2.5 h-2.5 rounded-full", idx === 0 ? "bg-emerald-500" : "bg-cyan-500")} />
                        <span className="text-sm text-muted-foreground">{item.name}</span>
                      </div>
                      <span className="text-sm font-heading tabular-nums font-semibold">{item.value.toLocaleString("en-IN")}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-fleet-distribution">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Fleet Distribution</h3>
                  <p className="text-sm text-muted-foreground mt-2">Booking share across fleet operators</p>
                </div>
                <TimeRangeFilter value={fleetDistRange} onChange={setFleetDistRange} variant="dropdown" testId="filter-fleet-dist" />
              </div>
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {fleetDistData.map((fleet) => (
                  <div key={fleet.name} className="group relative">
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground font-heading">{fleet.name}</span>
                      <span className="text-sm font-semibold font-heading tabular-nums">{fleet.value.toLocaleString("en-IN")}</span>
                    </div>
                    <div className="relative h-3 bg-muted/40 rounded-full overflow-hidden">
                      <div
                        className="absolute top-0 left-0 h-full rounded-full transition-all duration-500"
                        style={{
                          width: `${(fleet.value / fleetDistData[0].value) * 100}%`,
                          backgroundColor: fleet.color,
                        }}
                      />
                    </div>
                    <div className="absolute bottom-[calc(100%-4px)] left-1/2 -translate-x-1/2 opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none z-10 flex flex-col items-center">
                      <div className="voltlink-data-tooltip rounded-sm px-3 py-1.5 whitespace-nowrap">
                        <span className="vdt-emphasis text-sm font-bold font-heading tabular-nums">{fleet.value.toLocaleString("en-IN")} bookings</span>
                      </div>
                      <div
                        className="w-0 h-0"
                        style={{
                          borderLeft: "6px solid transparent",
                          borderRight: "6px solid transparent",
                          borderTop: "6px solid rgba(10, 20, 25, 0.85)",
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>

          <div className="card-span-12">
            <div className="card-with-corners" data-testid="section-demand-forecast">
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
                          <CalendarBlank className="w-4 h-4 text-muted-foreground" weight="duotone" />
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
                    <CalendarBlank className="w-6 h-6 text-muted-foreground" weight="duotone" />
                  </div>
                  <p className="text-sm text-muted-foreground">No forecast data available</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
