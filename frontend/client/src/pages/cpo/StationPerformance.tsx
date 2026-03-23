import { useMemo, useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePageEnter } from "@/hooks/usePageEnter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  ChartLineUp,
  Users as PhUsers,
  Lightning,
  Leaf,
  TrendUp,
  Clock,
  Sun,
  Wind,
  Drop,
  PlugCharging,
} from "@phosphor-icons/react";
import { LineChart, DonutChart } from "@tremor/react";
import { createChartTooltip, DataTooltip } from "@/components/ui/data-tooltip";
import { useChargingStations, useCpoPerformanceAnalytics } from "@/hooks/useApi";
import { cn } from "@/lib/utils";
import { TimeRangeFilter } from "@/components/ui/time-range-filter";

const TIME_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
] as const;

type TimeRange = (typeof TIME_OPTIONS)[number]["value"];
const DAY_COUNTS: Record<TimeRange, number> = { "7d": 7, "30d": 30, "90d": 90 };

const BAR_COLORS = [
  { bg: "bg-emerald-500", hex: "#04eaaa" },
  { bg: "bg-cyan-500", hex: "#10a6de" },
  { bg: "bg-teal-500", hex: "#207071" },
  { bg: "bg-amber-500", hex: "#f59e0b" },
  { bg: "bg-slate-500", hex: "#5A6D7A" },
] as const;

function deterministicRandom(seed: number) {
  const x = Math.sin(seed) * 10000;
  return x - Math.floor(x);
}

const ENERGY_MIX_COLORS: Record<string, { dot: string }> = {
  Renewable: { dot: "bg-emerald-500" },
  "Non-Renewable": { dot: "bg-slate-500" },
};

function EnergyMixTooltipInner({ payload, active }: any) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  const color = ENERGY_MIX_COLORS[data.name] ?? ENERGY_MIX_COLORS["Renewable"];

  return (
    <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
      <div className="px-3 py-2 border-b vdt-divider">
        <div className="flex items-center gap-2">
          <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", color.dot)} />
          <p className="text-sm font-semibold vdt-emphasis font-heading">{data.name}</p>
        </div>
      </div>
      <div className="px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm vdt-muted font-heading">Energy</span>
          <span className="text-sm font-semibold vdt-value font-heading tabular-nums">{data.value.toLocaleString()} kWh</span>
        </div>
        {data.name === "Renewable" && (
          <>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <Sun weight="duotone" className="w-3.5 h-3.5 text-amber-400" />
                <span className="text-sm vdt-muted font-heading">Solar</span>
              </div>
              <span className="text-sm vdt-value font-heading tabular-nums">{data.solar?.toLocaleString()} kWh</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <Wind weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                <span className="text-sm vdt-muted font-heading">Wind</span>
              </div>
              <span className="text-sm vdt-value font-heading tabular-nums">{data.wind?.toLocaleString()} kWh</span>
            </div>
            <div className="flex items-center justify-between gap-4">
              <div className="flex items-center gap-1.5">
                <Drop weight="duotone" className="w-3.5 h-3.5 text-blue-400" />
                <span className="text-sm vdt-muted font-heading">Hydro</span>
              </div>
              <span className="text-sm vdt-value font-heading tabular-nums">{data.hydro?.toLocaleString()} kWh</span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function EnergyMixTooltip({ active, payload, label }: any) {
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);
  if (!active || !payload || payload.length === 0 || !mouse) return null;
  return createPortal(
    <div style={{ position: "fixed", left: mouse.x + 40, top: mouse.y - 20, zIndex: 9999, pointerEvents: "none" }}>
      <EnergyMixTooltipInner active={active} payload={payload} label={label} />
    </div>,
    document.body,
  );
}

const AC_DC_COLORS: Record<string, { dot: string }> = {
  "DC Fast": { dot: "bg-cyan-500" },
  "AC Slow": { dot: "bg-teal-500" },
};

function AcDcSplitTooltipInner({ payload, active }: any) {
  if (!active || !payload || payload.length === 0) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  const color = AC_DC_COLORS[data.name] ?? AC_DC_COLORS["DC Fast"];

  return (
    <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
      <div className="px-3 py-2 border-b vdt-divider">
        <div className="flex items-center gap-2">
          <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", color.dot)} />
          <p className="text-sm font-semibold vdt-emphasis font-heading">{data.name}</p>
        </div>
      </div>
      <div className="px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm vdt-muted font-heading">Energy</span>
          <span className="text-sm font-semibold vdt-value font-heading tabular-nums">{data.value.toLocaleString()} kWh</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            {data.name === "DC Fast" ? <Lightning weight="duotone" className="w-3.5 h-3.5 text-cyan-400" /> : <PlugCharging weight="duotone" className="w-3.5 h-3.5 text-teal-400" />}
            <span className="text-sm vdt-muted font-heading">Sessions</span>
          </div>
          <span className="text-sm vdt-value font-heading tabular-nums">{data.sessions?.toLocaleString()}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-1.5">
            <TrendUp weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
            <span className="text-sm vdt-muted font-heading">Avg. Power</span>
          </div>
          <span className="text-sm vdt-value font-heading tabular-nums">{data.avgPower} kW</span>
        </div>
      </div>
    </div>
  );
}

function AcDcSplitTooltip({ active, payload, label }: any) {
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);
  if (!active || !payload || payload.length === 0 || !mouse) return null;
  return createPortal(
    <div style={{ position: "fixed", left: mouse.x + 40, top: mouse.y - 20, zIndex: 9999, pointerEvents: "none" }}>
      <AcDcSplitTooltipInner active={active} payload={payload} label={label} />
    </div>,
    document.body,
  );
}

export default function StationPerformance() {
  usePageEnter();
  const { data: stations = [] } = useChargingStations();
  const { data: analytics } = useCpoPerformanceAnalytics();

  const [trendRange, setTrendRange] = useState<TimeRange>("7d");
  const [stationRange, setStationRange] = useState<TimeRange>("7d");
  const [energyMixRange, setEnergyMixRange] = useState<TimeRange>("7d");
  const [acDcRange, setAcDcRange] = useState<TimeRange>("7d");

  const weeklyPercent = (thisWeek: number, lastWeek: number) =>
    lastWeek === 0 ? 0 : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const sessions = analytics?.totalSessions ?? { thisWeek: 0, lastWeek: 0 };
  const energy = analytics?.energyDispensed ?? { thisWeek: 0, lastWeek: 0 };
  const utilization = analytics?.avgUtilization ?? { thisWeek: 0, lastWeek: 0 };
  const credits = analytics?.greenCredits ?? { thisWeek: 0, lastWeek: 0 };

  const regionNames = useMemo(() => {
    const unique = new Set(stations.map((s) => s.city));
    return Array.from(unique).sort();
  }, [stations]);

  const utilizationTrendData = useMemo(() => {
    const baseTrends = analytics?.historicalTrends || [];
    const days = DAY_COUNTS[trendRange];
    if (baseTrends.length === 0 || regionNames.length === 0) return { data: [] as Record<string, string | number>[], categories: [] as string[], colors: [] as string[] };

    const avgUtil = baseTrends.reduce((a, t) => a + t.utilization, 0) / baseTrends.length;

    const regionAvgs = new Map<string, number>();
    regionNames.forEach((r) => {
      const stationsInRegion = stations.filter((s) => s.city === r);
      const avg = stationsInRegion.reduce((a, s, i) => {
        const idx = stations.indexOf(s);
        const baseSeed = s.name.length * 13 + idx * 7;
        return a + (50 + deterministicRandom(baseSeed) * 35);
      }, 0) / stationsInRegion.length;
      regionAvgs.set(r, avg);
    });

    const colorPool = ["emerald", "cyan", "teal", "amber", "slate"];
    const sortedRegions = [...regionNames].sort((a, b) => (regionAvgs.get(b) || 0) - (regionAvgs.get(a) || 0));
    const colors = sortedRegions.map((_, i) => colorPool[i % colorPool.length]);

    const data: Record<string, string | number>[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      const row: Record<string, string | number> = { date: dateStr };

      sortedRegions.forEach((region) => {
        const regionAvg = regionAvgs.get(region) || avgUtil;
        const seed = d.getDate() * 31 + d.getMonth() * 37 + region.length * 11 + i;
        const variance = 0.85 + deterministicRandom(seed) * 0.3;
        row[region] = Math.round(regionAvg * variance);
      });

      data.push(row);
    }

    return { data, categories: sortedRegions, colors };
  }, [analytics, trendRange, stations, regionNames]);

  const regionalStationUtil = useMemo(() => {
    if (!stations.length) return [];

    const days = DAY_COUNTS[stationRange];
    const regionMap = new Map<string, { name: string; utilization: number }[]>();

    stations.forEach((s, i) => {
      const baseSeed = s.name.length * 13 + i * 7;
      const baseUtil = 50 + deterministicRandom(baseSeed) * 35;
      const drift = (deterministicRandom(baseSeed + days) - 0.5) * 6;
      const util = Math.round(Math.min(95, Math.max(30, baseUtil + drift)));
      const list = regionMap.get(s.city) || [];
      list.push({ name: s.name, utilization: util, baseUtil: Math.round(baseUtil) });
      regionMap.set(s.city, list);
    });

    return Array.from(regionMap.entries())
      .map(([region, stationList]) => {
        const baseAvg = Math.round(stationList.reduce((a, s) => a + s.baseUtil, 0) / stationList.length);
        return {
          region,
          stations: stationList
            .sort((a, b) => b.baseUtil - a.baseUtil)
            .map(({ name, utilization }) => ({ name, utilization })),
          avgUtil: Math.round(stationList.reduce((a, s) => a + s.utilization, 0) / stationList.length),
          baseAvg,
        };
      })
      .sort((a, b) => b.baseAvg - a.baseAvg);
  }, [stations, stationRange]);

  const energyMixData = useMemo(() => {
    const days = DAY_COUNTS[energyMixRange];
    const scale = days / 7;
    const baseEnergy = energy.thisWeek || 1;
    const totalEnergy = Math.round(baseEnergy * scale);
    const reSeed = deterministicRandom(totalEnergy * 7 + 31 + days);
    const rePercent = 62 + Math.round(reSeed * 12);
    const reEnergy = Math.round(totalEnergy * rePercent / 100);
    const nonReEnergy = totalEnergy - reEnergy;

    const solarShare = 0.42 + deterministicRandom(totalEnergy * 3 + days) * 0.08;
    const windShare = 0.32 + deterministicRandom(totalEnergy * 5 + days) * 0.06;
    const hydroShare = 1 - solarShare - windShare;

    const solar = Math.round(reEnergy * solarShare);
    const wind = Math.round(reEnergy * windShare);
    const hydro = Math.round(reEnergy * hydroShare);

    return {
      donut: [
        { name: "Renewable", value: reEnergy, solar, wind, hydro },
        { name: "Non-Renewable", value: nonReEnergy },
      ],
      rePercent,
      reEnergy,
      nonReEnergy,
    };
  }, [energy.thisWeek, energyMixRange]);

  const acDcData = useMemo(() => {
    const days = DAY_COUNTS[acDcRange];
    const scale = days / 7;
    const totalEnergy = Math.round((energy.thisWeek || 1) * scale);
    const totalSessions = Math.round((sessions.thisWeek || 1) * scale);
    const dcSeed = deterministicRandom(totalEnergy * 11 + days * 3 + 41);
    const dcEnergyPercent = 58 + Math.round(dcSeed * 16);
    const dcEnergy = Math.round(totalEnergy * dcEnergyPercent / 100);
    const acEnergy = totalEnergy - dcEnergy;
    const dcSessionPercent = 32 + Math.round(deterministicRandom(totalSessions * 7 + days) * 14);
    const dcSessions = Math.round(totalSessions * dcSessionPercent / 100);
    const acSessions = totalSessions - dcSessions;
    const dcAvgPower = 50 + Math.round(deterministicRandom(dcEnergy * 5) * 100);
    const acAvgPower = 7 + Math.round(deterministicRandom(acEnergy * 3) * 15);

    return {
      donut: [
        { name: "DC Fast", value: dcEnergy, sessions: dcSessions, avgPower: dcAvgPower },
        { name: "AC Slow", value: acEnergy, sessions: acSessions, avgPower: acAvgPower },
      ],
      dcEnergyPercent,
      dcEnergy,
      acEnergy,
    };
  }, [energy.thisWeek, sessions.thisWeek, acDcRange]);

  const peakHours = useMemo(() => {
    const trends = analytics?.historicalTrends || [];
    if (!trends.length) return "—";
    const hours = trends.map((t: any) => t.peakHour);
    const freq: Record<string, number> = {};
    hours.forEach((h: string) => { freq[h] = (freq[h] || 0) + 1; });
    return Object.entries(freq).sort((a, b) => b[1] - a[1])[0]?.[0] || "—";
  }, [analytics]);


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
          <div className="card-span-12">
            <div className="card-with-corners p-6 h-full" data-testid="chart-utilization-trend">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Charger Utilization Trend</h3>
                  <p className="text-sm text-muted-foreground mt-2">How each region's charger usage is trending over time</p>
                </div>
                <TimeRangeFilter value={trendRange} onChange={setTrendRange} variant="tabs" testId="filter-trend-timerange" />
              </div>
              <LineChart
                className="h-72"
                data={utilizationTrendData.data}
                index="date"
                categories={utilizationTrendData.categories}
                colors={utilizationTrendData.colors}
                curveType="monotone"
                showLegend
                valueFormatter={(v) => `${v}%`}
                customTooltip={createChartTooltip((v) => `${v}%`, utilizationTrendData.colors)}
              />
            </div>
          </div>
          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col overflow-visible" data-testid="chart-energy-mix">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Energy Mix</h3>
                  <p className="text-sm text-muted-foreground mt-2">RE vs Non-RE energy dispensed across the network</p>
                </div>
                <TimeRangeFilter value={energyMixRange} onChange={setEnergyMixRange} variant="dropdown" testId="filter-energy-mix-timerange" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative" style={{ zIndex: 10 }}>
                    <DonutChart
                      className="h-[220px] w-[220px]"
                      data={energyMixData.donut}
                      category="value"
                      index="name"
                      colors={["emerald", "slate"]}
                      showLabel={false}
                      customTooltip={createChartTooltip((v) => `${v.toLocaleString()} kWh`, ["emerald", "slate"], undefined, { x: 0, y: -80 })}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{energyMixData.rePercent}%</span>
                      <span className="text-sm text-muted-foreground font-heading">Renewable</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 pb-2 ml-auto min-w-[180px]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-sm text-muted-foreground font-heading">Renewable</span>
                    </div>
                    <span className="text-sm font-bold text-foreground font-heading tabular-nums">{energyMixData.reEnergy.toLocaleString()} kWh</span>
                  </div>
                  <div className="ml-[18px] space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <Sun weight="duotone" className="w-3.5 h-3.5 text-amber-400" />
                        <span className="text-sm text-muted-foreground font-heading">Solar</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{energyMixData.breakdown.solar.toLocaleString()} kWh</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <Wind weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-sm text-muted-foreground font-heading">Wind</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{energyMixData.breakdown.wind.toLocaleString()} kWh</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <Drop weight="duotone" className="w-3.5 h-3.5 text-blue-400" />
                        <span className="text-sm text-muted-foreground font-heading">Hydro</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{energyMixData.breakdown.hydro.toLocaleString()} kWh</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                      <span className="text-sm text-muted-foreground font-heading">Non-Renewable</span>
                    </div>
                    <span className="text-sm font-bold text-foreground font-heading tabular-nums">{energyMixData.nonReEnergy.toLocaleString()} kWh</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col overflow-visible" data-testid="chart-ac-dc-split">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">AC vs DC Split</h3>
                  <p className="text-sm text-muted-foreground mt-2">Energy dispensed by charger type</p>
                </div>
                <TimeRangeFilter value={acDcRange} onChange={setAcDcRange} variant="dropdown" testId="filter-ac-dc-timerange" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative" style={{ zIndex: 10 }}>
                    <DonutChart
                      className="h-[220px] w-[220px]"
                      data={acDcData.donut}
                      category="value"
                      index="name"
                      colors={["cyan", "teal"]}
                      showLabel={false}
                      customTooltip={createChartTooltip((v) => `${v.toLocaleString()} kWh`, ["cyan", "teal"], undefined, { x: 0, y: -80 })}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{acDcData.dcEnergyPercent}%</span>
                      <span className="text-sm text-muted-foreground font-heading">DC Fast</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-2 pb-2 ml-auto min-w-[180px]">
                  <div className="flex items-center justify-between gap-4">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-cyan-500 shrink-0" />
                      <span className="text-sm text-muted-foreground font-heading">DC Fast</span>
                    </div>
                    <span className="text-sm font-bold text-foreground font-heading tabular-nums">{acDcData.dcEnergy.toLocaleString()} kWh</span>
                  </div>
                  <div className="ml-[18px] space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <Lightning weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-sm text-muted-foreground font-heading">Sessions</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{acDcData.dcSessions.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <TrendUp weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                        <span className="text-sm text-muted-foreground font-heading">Avg. Power</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{acDcData.dcAvgPower} kW</span>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 pt-1">
                    <div className="flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                      <span className="text-sm text-muted-foreground font-heading">AC Slow</span>
                    </div>
                    <span className="text-sm font-bold text-foreground font-heading tabular-nums">{acDcData.acEnergy.toLocaleString()} kWh</span>
                  </div>
                  <div className="ml-[18px] space-y-1">
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <PlugCharging weight="duotone" className="w-3.5 h-3.5 text-teal-400" />
                        <span className="text-sm text-muted-foreground font-heading">Sessions</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{acDcData.acSessions.toLocaleString()}</span>
                    </div>
                    <div className="flex items-center justify-between gap-4">
                      <div className="flex items-center gap-1.5">
                        <TrendUp weight="duotone" className="w-3.5 h-3.5 text-teal-400" />
                        <span className="text-sm text-muted-foreground font-heading">Avg. Power</span>
                      </div>
                      <span className="text-sm text-foreground font-heading tabular-nums">{acDcData.acAvgPower} kW</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-12">
            <div className="card-with-corners p-6 h-full" data-testid="chart-regional-station-utilization">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Regional Utilization</h3>
                  <p className="text-sm text-muted-foreground mt-2">Station-level utilization grouped by region</p>
                </div>
                <div className="flex items-center gap-1" data-testid="filter-station-timerange">
                  {TIME_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      className={cn("tab-button", stationRange === opt.value && "active")}
                      onClick={() => setStationRange(opt.value)}
                      data-testid={`filter-station-${opt.value}`}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>
              {regionalStationUtil.length > 0 ? (
                <div className="space-y-6">
                  {regionalStationUtil.map((regionGroup, ri) => {
                    const regionColor = BAR_COLORS[ri % BAR_COLORS.length];
                    return (
                      <div key={regionGroup.region}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className={cn("w-2.5 h-2.5 rounded-full", regionColor.bg)} />
                            <span className="text-sm font-semibold font-heading">{regionGroup.region}</span>
                          </div>
                          <span className="text-sm text-muted-foreground tabular-nums">{regionGroup.avgUtil}% avg</span>
                        </div>
                        <div className="space-y-2 pl-5">
                          {regionGroup.stations.map((station, si) => (
                            <div key={si} className="group/bar relative flex items-center gap-4">
                              <span className="text-sm text-muted-foreground w-[180px] truncate shrink-0" title={station.name}>{station.name}</span>
                              <div className="flex-1 h-6 rounded bg-muted/30 overflow-hidden">
                                <div
                                  className={cn("h-full rounded transition-all duration-700", regionColor.bg)}
                                  style={{ width: `${Math.max(station.utilization, 2)}%`, opacity: 0.6 + (station.utilization / 100) * 0.4 }}
                                />
                              </div>
                              <span className="text-sm font-semibold tabular-nums w-12 text-right shrink-0">{station.utilization}%</span>
                              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none z-10">
                                <DataTooltip
                                  label={station.name}
                                  items={[{ color: regionColor.hex, label: "Utilization", value: `${station.utilization}%` }]}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {ri < regionalStationUtil.length - 1 && (
                          <div className="border-b border-border/15 mt-5" />
                        )}
                      </div>
                    );
                  })}
                </div>
              ) : (
                <div className="flex flex-col items-center justify-center py-16 px-6 text-center">
                  <p className="text-sm text-muted-foreground">No station data available</p>
                </div>
              )}
            </div>
          </div>

        </div>
      </div>
    </div>
  );
}
