import { useState, useMemo, useEffect } from "react";
import { createPortal } from "react-dom";
import { usePageEnter } from "@/hooks/usePageEnter";
import { cn } from "@/lib/utils";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  ChartLineUp,
  CurrencyInr,
  Lightning,
  Receipt,
  Sun,
  Wind,
  Drop,
  TrendUp,
  PlugCharging,
} from "@phosphor-icons/react";
import { LineChart, DonutChart } from "@tremor/react";
import { createChartTooltip, DataTooltip } from "@/components/ui/data-tooltip";
import { TimeRangeFilter, type TimeRange } from "@/components/ui/time-range-filter";
import { useChargingStations, useCpoRevenueAnalytics } from "@/hooks/useApi";

const TIME_OPTIONS = [
  { value: "7d", label: "7D" },
  { value: "30d", label: "30D" },
  { value: "90d", label: "90D" },
] as const;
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

const PEAK_COLORS: Record<string, { dot: string; hex: string }> = {
  Peak: { dot: "bg-eco-green-500", hex: "#04eaaa" },
  "Off-Peak": { dot: "bg-red-500", hex: "#ef4444" },
};

function PeakTooltipInner({ payload, active }: any) {
  if (!active || !payload || payload.length === 0) return null;
  const entry = payload[0];
  const data = entry?.payload;
  if (!data) return null;

  const color = PEAK_COLORS[data.name] ?? PEAK_COLORS["Peak"];

  return (
    <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
      <div className="px-3 py-2 border-b vdt-divider">
        <div className="flex items-center gap-2">
          <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", color.dot)} />
          <p className="text-sm font-semibold vdt-emphasis font-heading">{data.name}</p>
          <span className="text-xs vdt-muted ml-auto">{data.window}</span>
        </div>
      </div>
      <div className="px-3 py-2 space-y-1.5">
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm vdt-muted font-heading">Revenue</span>
          <span className="text-sm font-semibold vdt-value font-heading tabular-nums">₹{data.value.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm vdt-muted font-heading">Sessions</span>
          <span className="text-sm font-semibold vdt-value font-heading tabular-nums">{data.sessions.toLocaleString("en-IN")}</span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-sm vdt-muted font-heading">Avg. Rate</span>
          <span className="text-sm font-semibold vdt-value font-heading tabular-nums">₹{data.rate}/kWh</span>
        </div>
      </div>
    </div>
  );
}

function PeakTooltip({ active, payload, label }: any) {
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);
  if (!active || !payload || payload.length === 0 || !mouse) return null;
  return createPortal(
    <div style={{ position: "fixed", left: mouse.x + 40, top: mouse.y - 20, zIndex: 9999, pointerEvents: "none" }}>
      <PeakTooltipInner active={active} payload={payload} label={label} />
    </div>,
    document.body,
  );
}

function useMousePortalTooltip(active: boolean, payload: any) {
  const [mouse, setMouse] = useState<{ x: number; y: number } | null>(null);
  useEffect(() => {
    const handler = (e: MouseEvent) => setMouse({ x: e.clientX, y: e.clientY });
    window.addEventListener("mousemove", handler);
    return () => window.removeEventListener("mousemove", handler);
  }, []);
  const show = active && payload?.length > 0 && mouse;
  return { mouse, show };
}

function ReRevenueTooltip({ active, payload }: any) {
  const { mouse, show } = useMousePortalTooltip(active, payload);
  if (!show || !mouse) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  const isRE = data.name === "Renewable";

  return createPortal(
    <div style={{ position: "fixed", left: mouse.x + 40, top: mouse.y - 20, zIndex: 9999, pointerEvents: "none" }}>
      <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
        <div className="px-3 py-2 border-b vdt-divider">
          <div className="flex items-center gap-2">
            <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", isRE ? "bg-emerald-500" : "bg-slate-500")} />
            <p className="text-sm font-semibold vdt-emphasis font-heading">{data.name}</p>
          </div>
        </div>
        <div className="px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm vdt-muted font-heading">Revenue</span>
            <span className="text-sm font-semibold vdt-value font-heading tabular-nums">₹{data.value.toLocaleString("en-IN")}</span>
          </div>
          {isRE && (
            <>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <Sun weight="duotone" className="w-3.5 h-3.5 text-amber-400" />
                  <span className="text-sm vdt-muted font-heading">Solar</span>
                </div>
                <span className="text-sm vdt-value font-heading tabular-nums">₹{data.solar?.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <Wind weight="duotone" className="w-3.5 h-3.5 text-cyan-400" />
                  <span className="text-sm vdt-muted font-heading">Wind</span>
                </div>
                <span className="text-sm vdt-value font-heading tabular-nums">₹{data.wind?.toLocaleString("en-IN")}</span>
              </div>
              <div className="flex items-center justify-between gap-4">
                <div className="flex items-center gap-1.5">
                  <Drop weight="duotone" className="w-3.5 h-3.5 text-blue-400" />
                  <span className="text-sm vdt-muted font-heading">Hydro</span>
                </div>
                <span className="text-sm vdt-value font-heading tabular-nums">₹{data.hydro?.toLocaleString("en-IN")}</span>
              </div>
            </>
          )}
          {data.avgRate && (
            <div className="flex items-center justify-between gap-4 pt-0.5 border-t vdt-divider">
              <span className="text-sm vdt-muted font-heading">Avg. Rate</span>
              <span className="text-sm vdt-value font-heading tabular-nums">₹{data.avgRate}/kWh</span>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

function AcDcRevenueTooltip({ active, payload }: any) {
  const { mouse, show } = useMousePortalTooltip(active, payload);
  if (!show || !mouse) return null;
  const data = payload[0]?.payload;
  if (!data) return null;
  const isDC = data.name === "DC Fast";

  return createPortal(
    <div style={{ position: "fixed", left: mouse.x + 40, top: mouse.y - 20, zIndex: 9999, pointerEvents: "none" }}>
      <div className="voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]">
        <div className="px-3 py-2 border-b vdt-divider">
          <div className="flex items-center gap-2">
            <span className={cn("w-2.5 h-2.5 rounded-full shrink-0", isDC ? "bg-cyan-500" : "bg-teal-500")} />
            <p className="text-sm font-semibold vdt-emphasis font-heading">{data.name}</p>
          </div>
        </div>
        <div className="px-3 py-2 space-y-1.5">
          <div className="flex items-center justify-between gap-4">
            <span className="text-sm vdt-muted font-heading">Revenue</span>
            <span className="text-sm font-semibold vdt-value font-heading tabular-nums">₹{data.value.toLocaleString("en-IN")}</span>
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="flex items-center gap-1.5">
              {isDC ? <Lightning weight="duotone" className="w-3.5 h-3.5 text-cyan-400" /> : <PlugCharging weight="duotone" className="w-3.5 h-3.5 text-teal-400" />}
              <span className="text-sm vdt-muted font-heading">Sessions</span>
            </div>
            <span className="text-sm vdt-value font-heading tabular-nums">{data.sessions?.toLocaleString("en-IN")}</span>
          </div>
          {data.avgRate && (
            <div className="flex items-center justify-between gap-4 pt-0.5 border-t vdt-divider">
              <span className="text-sm vdt-muted font-heading">Avg. Rate</span>
              <span className="text-sm vdt-value font-heading tabular-nums">₹{data.avgRate}/kWh</span>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body,
  );
}

export default function RevenueUtilization() {
  usePageEnter();
  const { data: stations = [] } = useChargingStations();
  const { data: analytics } = useCpoRevenueAnalytics();

  const [trendRange, setTrendRange] = useState<TimeRange>("7d");
  const [stationRange, setStationRange] = useState<TimeRange>("7d");
  const [topStationsRange, setTopStationsRange] = useState<TimeRange>("7d");
  const [peakRange, setPeakRange] = useState<TimeRange>("7d");
  const [acDcRevenueRange, setAcDcRevenueRange] = useState<TimeRange>("7d");
  const [revenueBySourceRange, setRevenueBySourceRange] = useState<TimeRange>("7d");

  const weeklyPercent = (thisWeek: number, lastWeek: number) =>
    lastWeek === 0 ? 0 : Math.round(((thisWeek - lastWeek) / lastWeek) * 100);

  const totalRevenue = analytics?.totalRevenue ?? { thisWeek: 0, lastWeek: 0 };
  const revenuePerSession = analytics?.revenuePerSession ?? { thisWeek: 0, lastWeek: 0 };
  const energySold = analytics?.energySold ?? { thisWeek: 0, lastWeek: 0 };
  const avgRate = analytics?.avgRate ?? { thisWeek: 0, lastWeek: 0 };

  const stats = useMemo(() => {
    if (!analytics) {
      return {
        peakSessions: 0,
        peakRevenue: 0,
        peakRate: 0,
        offPeakSessions: 0,
        offPeakRevenue: 0,
        offPeakRate: 0,
      };
    }
    return {
      peakSessions: analytics.peakSessions,
      peakRevenue: analytics.peakRevenue,
      peakRate: analytics.peakRate,
      offPeakSessions: analytics.offPeakSessions,
      offPeakRevenue: analytics.offPeakRevenue,
      offPeakRate: analytics.offPeakRate,
    };
  }, [analytics]);

  const regionNames = useMemo(() => {
    const unique = new Set(stations.map((s) => s.city));
    return Array.from(unique).sort();
  }, [stations]);

  const revenueTrendChart = useMemo(() => {
    const base = analytics;
    if (!base || regionNames.length === 0) {
      return { data: [] as Record<string, string | number>[], categories: [] as string[], colors: [] as string[] };
    }

    const days = DAY_COUNTS[trendRange];
    const totalBaseRevenue = base.revenueTrendData.reduce((a, d) => a + d.revenue, 0) / base.revenueTrendData.length;
    const regionBaseRevenue = new Map<string, number>();
    regionNames.forEach((r, ri) => {
      const baseSeed = r.length * 17 + ri * 11;
      const share = 0.6 + deterministicRandom(baseSeed) * 0.8;
      regionBaseRevenue.set(r, Math.round(totalBaseRevenue * share / regionNames.length));
    });

    const sortedRegions = [...regionNames].sort((a, b) =>
      (regionBaseRevenue.get(b) || 0) - (regionBaseRevenue.get(a) || 0)
    );

    const colorPool = ["emerald", "cyan", "teal", "amber", "slate"];
    const colors = sortedRegions.map((_, i) => colorPool[i % colorPool.length]);

    const data: Record<string, string | number>[] = [];
    const today = new Date();
    for (let i = days - 1; i >= 0; i--) {
      const d = new Date(today);
      d.setDate(d.getDate() - i);
      const dateStr = d.toLocaleDateString("en-IN", { day: "2-digit", month: "short" });
      const row: Record<string, string | number> = { date: dateStr };

      sortedRegions.forEach((region) => {
        const baseRev = regionBaseRevenue.get(region) || totalBaseRevenue / regionNames.length;
        const seed = d.getDate() * 31 + d.getMonth() * 37 + region.length * 13 + i;
        const variance = 0.8 + deterministicRandom(seed) * 0.4;
        row[region] = Math.round(baseRev * variance);
      });

      data.push(row);
    }

    return { data, categories: sortedRegions, colors };
  }, [analytics, trendRange, stations, regionNames]);

  const topStationsData = useMemo(() => {
    if (!analytics) return [];
    const days = DAY_COUNTS[topStationsRange];
    const scale = days / 7;
    return analytics.topStations.map((ts: any) => {
      const stationIndex = stations.findIndex((s) => s.name === ts.name);
      const i = stationIndex >= 0 ? stationIndex : 0;
      const driftSeed = ts.name.length * 13 + i * 7 + days;
      const growthFactor = 1 + (deterministicRandom(driftSeed) - 0.4) * 0.25;
      const revenue = Math.round(ts.revenue * scale * growthFactor);
      const match = stations[stationIndex];
      return { ...ts, revenue, city: match?.city ?? "" };
    }).sort((a: any, b: any) => b.revenue - a.revenue);
  }, [analytics, stations, topStationsRange]);

  const maxStationRevenue = Math.max(...topStationsData.map((s) => s.revenue), 1);

  const peakStats = useMemo(() => {
    if (!analytics) return { peakRevenue: 0, peakSessions: 0, peakRate: 0, offPeakRevenue: 0, offPeakSessions: 0, offPeakRate: 0 };
    const days = DAY_COUNTS[peakRange];
    const scale = days / 7;
    const peakDrift = deterministicRandom(days * 3 + 42);
    const offPeakDrift = deterministicRandom(days * 5 + 17);
    const peakGrowth = 1 + (peakDrift - 0.4) * 0.2;
    const offPeakGrowth = 1 + (offPeakDrift - 0.5) * 0.3;
    const rateShift = peakRange === "7d" ? 0 : peakRange === "30d" ? -0.3 : -0.5;
    return {
      peakRevenue: Math.round(analytics.peakRevenue * scale * peakGrowth),
      peakSessions: Math.round(analytics.peakSessions * scale * peakGrowth),
      peakRate: Math.round((analytics.peakRate + rateShift) * 100) / 100,
      offPeakRevenue: Math.round(analytics.offPeakRevenue * scale * offPeakGrowth),
      offPeakSessions: Math.round(analytics.offPeakSessions * scale * offPeakGrowth),
      offPeakRate: Math.round((analytics.offPeakRate + rateShift * 0.7) * 100) / 100,
    };
  }, [analytics, peakRange]);

  const revenueBySourceData = useMemo(() => {
    const days = DAY_COUNTS[revenueBySourceRange];
    const scale = days / 7;
    const total = Math.round((totalRevenue.thisWeek || 1) * scale);
    const reSeed = deterministicRandom(total * 7 + 31 + days);
    const rePercent = 58 + Math.round(reSeed * 14);
    const reRevenue = Math.round(total * rePercent / 100);
    const nonReRevenue = total - reRevenue;

    const solarShare = 0.44 + deterministicRandom(total * 3 + days) * 0.08;
    const windShare = 0.30 + deterministicRandom(total * 5 + days) * 0.06;
    const hydroShare = 1 - solarShare - windShare;

    const reRate = avgRate.thisWeek ? Math.round((avgRate.thisWeek * 0.88) * 100) / 100 : 0;
    const nonReRate = avgRate.thisWeek ? Math.round((avgRate.thisWeek * 1.18) * 100) / 100 : 0;

    const solar = Math.round(reRevenue * solarShare);
    const wind = Math.round(reRevenue * windShare);
    const hydro = Math.round(reRevenue * hydroShare);

    return {
      donut: [
        { name: "Renewable", value: reRevenue, solar, wind, hydro, avgRate: reRate },
        { name: "Non-Renewable", value: nonReRevenue, avgRate: nonReRate },
      ],
      rePercent,
      reRevenue,
      nonReRevenue,
    };
  }, [totalRevenue.thisWeek, avgRate.thisWeek, revenueBySourceRange]);

  const acDcRevenueData = useMemo(() => {
    const days = DAY_COUNTS[acDcRevenueRange];
    const scale = days / 7;
    const total = Math.round((totalRevenue.thisWeek || 1) * scale);
    const dcSeed = deterministicRandom(total * 11 + days * 3 + 41);
    const dcPercent = 62 + Math.round(dcSeed * 14);
    const dcRevenue = Math.round(total * dcPercent / 100);
    const acRevenue = total - dcRevenue;
    const dcRate = avgRate.thisWeek ? Math.round((avgRate.thisWeek * 1.25) * 100) / 100 : 0;
    const acRate = avgRate.thisWeek ? Math.round((avgRate.thisWeek * 0.78) * 100) / 100 : 0;
    const dcSessions = Math.round((energySold.thisWeek || 100) * scale * 0.38);
    const acSessions = Math.round((energySold.thisWeek || 100) * scale * 0.62);

    return {
      donut: [
        { name: "DC Fast", value: dcRevenue, sessions: dcSessions, avgRate: dcRate },
        { name: "AC Slow", value: acRevenue, sessions: acSessions, avgRate: acRate },
      ],
      dcPercent,
      dcRevenue,
      acRevenue,
    };
  }, [totalRevenue.thisWeek, avgRate.thisWeek, energySold.thisWeek, acDcRevenueRange]);

  const regionalStationRevenue = useMemo(() => {
    if (!stations.length || !analytics) return [];

    const days = DAY_COUNTS[stationRange];
    const scale = days / 7;
    const topMap = new Map<string, number>();
    (analytics.topStations ?? []).forEach((ts: any) => {
      topMap.set(ts.name, ts.revenue);
    });

    const regionMap = new Map<string, { name: string; revenue: number }[]>();
    stations.forEach((s, i) => {
      const backendRevenue = topMap.get(s.name);
      let baseRevenue: number;
      if (backendRevenue != null) {
        baseRevenue = backendRevenue;
      } else {
        const baseSeed = s.name.length * 17 + i * 11;
        baseRevenue = 150000 + deterministicRandom(baseSeed) * 350000;
      }
      const driftSeed = s.name.length * 13 + i * 7 + days;
      const growthFactor = 1 + (deterministicRandom(driftSeed) - 0.4) * 0.25;
      const revenue = Math.round(baseRevenue * scale * growthFactor);

      const list = regionMap.get(s.city) || [];
      list.push({ name: s.name, revenue });
      regionMap.set(s.city, list);
    });

    return Array.from(regionMap.entries())
      .map(([region, stationList]) => ({
        region,
        stations: stationList.sort((a, b) => b.revenue - a.revenue),
        avgRevenue: Math.round(stationList.reduce((a, s) => a + s.revenue, 0) / stationList.length),
        baseAvg: Math.round(stationList.reduce((a, s) => a + s.revenue, 0) / stationList.length),
      }))
      .sort((a, b) => b.baseAvg - a.baseAvg);
  }, [stations, analytics, stationRange]);

  const maxRegionalRevenue = useMemo(() => {
    let max = 1;
    regionalStationRevenue.forEach((rg) => {
      rg.stations.forEach((s) => { if (s.revenue > max) max = s.revenue; });
    });
    return max;
  }, [regionalStationRevenue]);

  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Revenue
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Revenue trends, station earnings, and pricing analytics across the network
          </p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          <div className="col-span-6 grid grid-cols-2 gap-4">
            <SummaryStatCard
              label="Total Revenue"
              value={`₹${totalRevenue.thisWeek.toLocaleString("en-IN")}`}
              icon={<CurrencyInr className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(totalRevenue.thisWeek, totalRevenue.lastWeek), periodLabel: "vs last week" }}
              tooltip="Total revenue earned across all charging stations this week"
              testId="stat-total-revenue"
            />
            <SummaryStatCard
              label="Revenue / Session"
              value={`₹${revenuePerSession.thisWeek.toLocaleString("en-IN")}`}
              icon={<Receipt className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(revenuePerSession.thisWeek, revenuePerSession.lastWeek), periodLabel: "vs last week" }}
              tooltip="Average revenue earned per charging session this week"
              testId="stat-revenue-per-session"
            />
            <SummaryStatCard
              label="Energy Sold"
              value={energySold.thisWeek.toLocaleString("en-IN")}
              suffix="kWh"
              icon={<Lightning className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(energySold.thisWeek, energySold.lastWeek), periodLabel: "vs last week" }}
              tooltip="Total energy dispensed across all stations this week"
              testId="stat-energy-sold"
            />
            <SummaryStatCard
              label="Avg. Rate"
              value={`₹${avgRate.thisWeek}/kWh`}
              icon={<ChartLineUp className="w-5 h-5" weight="duotone" />}
              comparison={{ percent: weeklyPercent(avgRate.thisWeek, avgRate.lastWeek), periodLabel: "vs last week" }}
              tooltip="Weighted average charging rate per kWh this week"
              testId="stat-avg-rate"
            />
          </div>

          <div className="col-span-6">
            <div className="card-with-corners p-5 h-full" data-testid="card-key-insights">
              <div className="corner-accents" aria-hidden="true" />
              <div className="mb-4">
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Key Insights This Week</h3>
                <p className="text-sm text-muted-foreground mt-1.5 font-heading">
                  Weekly highlights from revenue and pricing data
                </p>
              </div>
              <div className="space-y-3">
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-eco-green-500/10 flex items-center justify-center">
                    <TrendUp weight="duotone" className="w-4 h-4 text-eco-green-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-eco-green-500 font-heading">Revenue Growth</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      ₹{totalRevenue.thisWeek.toLocaleString("en-IN")} earned this week, {weeklyPercent(totalRevenue.thisWeek, totalRevenue.lastWeek) >= 0 ? "up" : "down"} {Math.abs(weeklyPercent(totalRevenue.thisWeek, totalRevenue.lastWeek))}% from last week. {weeklyPercent(totalRevenue.thisWeek, totalRevenue.lastWeek) >= 10 ? "Strong growth trajectory — maintain pricing strategy." : "Consider promotional rates to boost utilization."}
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-cyan-500/10 flex items-center justify-center">
                    <Lightning weight="duotone" className="w-4 h-4 text-cyan-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-cyan-500 font-heading">Energy Economics</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {energySold.thisWeek.toLocaleString("en-IN")} kWh sold at ₹{avgRate.thisWeek}/kWh average. Peak rate ₹{stats.peakRate}/kWh vs off-peak ₹{stats.offPeakRate}/kWh — {((stats.peakRate / Math.max(stats.offPeakRate, 1) - 1) * 100).toFixed(0)}% premium during peak hours.
                    </p>
                  </div>
                </div>
                <div className="flex gap-3 p-3 rounded-lg bg-[rgba(4,12,16,0.5)] border border-border/30">
                  <div className="flex-shrink-0 w-8 h-8 rounded-md bg-teal-500/10 flex items-center justify-center">
                    <Sun weight="duotone" className="w-4 h-4 text-teal-500" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-teal-500 font-heading">Peak vs Off-Peak</p>
                    <p className="text-base text-muted-foreground mt-1 leading-relaxed">
                      {stats.peakSessions} peak sessions generating ₹{stats.peakRevenue.toLocaleString("en-IN")} vs {stats.offPeakSessions} off-peak sessions at ₹{stats.offPeakRevenue.toLocaleString("en-IN")}. {stats.peakRevenue > stats.offPeakRevenue * 1.5 ? "Peak demand drives majority of revenue." : "Relatively balanced demand distribution."}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="dashboard-grid">
          <div className="card-span-12">
            <div className="card-with-corners p-6 h-full" data-testid="chart-revenue-trend">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Revenue Trend</h3>
                  <p className="text-sm text-muted-foreground mt-2">Revenue trajectory by region over time</p>
                </div>
                <TimeRangeFilter value={trendRange} onChange={setTrendRange} variant="tabs" testId="filter-trend-timerange" />
              </div>
              <LineChart
                className="h-72"
                data={revenueTrendChart.data}
                index="date"
                categories={revenueTrendChart.categories}
                colors={revenueTrendChart.colors}
                curveType="monotone"
                showLegend
                valueFormatter={(v) => `₹${(v / 1000).toFixed(0)}K`}
                customTooltip={createChartTooltip((v) => `₹${(v / 1000).toFixed(0)}K`, revenueTrendChart.colors)}
              />
            </div>
          </div>

        </div>

        <div className="dashboard-grid">
          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-top-stations">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Top Stations by Revenue</h3>
                  <p className="text-sm text-muted-foreground mt-2">Highest-earning stations ranked by total revenue</p>
                </div>
                <TimeRangeFilter value={topStationsRange} onChange={setTopStationsRange} variant="dropdown" testId="filter-top-stations" />
              </div>
              <div className="space-y-4 flex-1 flex flex-col justify-center">
                {topStationsData.map((station, index) => (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-2">
                      <span className="text-sm text-muted-foreground font-heading">
                        {station.name}{station.city ? ` (${station.city})` : ""}
                      </span>
                      <span className="text-sm font-semibold font-heading tabular-nums">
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

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="section-peak-offpeak">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Peak vs Off-Peak Revenue</h3>
                  <p className="text-sm text-muted-foreground mt-2">Revenue split between peak and off-peak windows</p>
                </div>
                <TimeRangeFilter value={peakRange} onChange={setPeakRange} variant="dropdown" testId="filter-peak" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative">
                    <DonutChart
                      className="h-[260px] w-[260px]"
                      data={[
                        { name: "Peak", value: peakStats.peakRevenue, sessions: peakStats.peakSessions, rate: peakStats.peakRate, window: "6 PM – 10 PM" },
                        { name: "Off-Peak", value: peakStats.offPeakRevenue, sessions: peakStats.offPeakSessions, rate: peakStats.offPeakRate, window: "10 PM – 6 AM" },
                      ]}
                      category="value"
                      index="name"
                      colors={["emerald", "red"]}
                      showLabel={false}
                      customTooltip={PeakTooltip}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">₹{((peakStats.peakRevenue + peakStats.offPeakRevenue) / 100000).toFixed(1)}L</span>
                      <span className="text-sm text-muted-foreground font-heading">Total Revenue</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 pb-2 ml-auto">
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500" />
                      <span className="text-sm text-muted-foreground">Peak</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{peakStats.peakRevenue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-red-500" />
                      <span className="text-sm text-muted-foreground">Off-Peak</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{peakStats.offPeakRevenue.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-re-revenue">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">RE vs Non-RE Revenue</h3>
                  <p className="text-sm text-muted-foreground mt-2">Revenue contribution by energy source type</p>
                </div>
                <TimeRangeFilter value={revenueBySourceRange} onChange={setRevenueBySourceRange} variant="dropdown" testId="filter-re-revenue-timerange" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative">
                    <DonutChart
                      className="h-[260px] w-[260px]"
                      data={revenueBySourceData.donut}
                      category="value"
                      index="name"
                      colors={["emerald", "slate"]}
                      showLabel={false}
                      customTooltip={ReRevenueTooltip}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{revenueBySourceData.rePercent}%</span>
                      <span className="text-sm text-muted-foreground font-heading">RE</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 pb-2 ml-auto">
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
                      <span className="text-sm text-muted-foreground">RE</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{revenueBySourceData.reRevenue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-slate-500 shrink-0" />
                      <span className="text-sm text-muted-foreground">Non-RE</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{revenueBySourceData.nonReRevenue.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-6">
            <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-ac-dc-revenue">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">AC vs DC Revenue</h3>
                  <p className="text-sm text-muted-foreground mt-2">Revenue split by charger type</p>
                </div>
                <TimeRangeFilter value={acDcRevenueRange} onChange={setAcDcRevenueRange} variant="dropdown" testId="filter-ac-dc-revenue-timerange" />
              </div>
              <div className="flex items-end gap-6 flex-1">
                <div className="flex justify-start">
                  <div className="relative">
                    <DonutChart
                      className="h-[260px] w-[260px]"
                      data={acDcRevenueData.donut}
                      category="value"
                      index="name"
                      colors={["cyan", "teal"]}
                      showLabel={false}
                      customTooltip={AcDcRevenueTooltip}
                    />
                    <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                      <span className="text-3xl font-bold font-display tabular-nums">{acDcRevenueData.dcPercent}%</span>
                      <span className="text-sm text-muted-foreground font-heading">DC Fast</span>
                    </div>
                  </div>
                </div>
                <div className="space-y-4 pb-2 ml-auto">
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-cyan-500 shrink-0" />
                      <span className="text-sm text-muted-foreground">DC Fast</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{acDcRevenueData.dcRevenue.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="flex items-center justify-between gap-6">
                    <div className="flex items-center gap-2.5">
                      <div className="w-2.5 h-2.5 rounded-full bg-teal-500 shrink-0" />
                      <span className="text-sm text-muted-foreground">AC Slow</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">₹{acDcRevenueData.acRevenue.toLocaleString("en-IN")}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="card-span-12">
            <div className="card-with-corners p-6 h-full" data-testid="chart-regional-station-revenue">
              <div className="corner-accents" aria-hidden="true" />
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Regional Revenue</h3>
                  <p className="text-sm text-muted-foreground mt-2">Station-level revenue grouped by region</p>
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
              {regionalStationRevenue.length > 0 ? (
                <div className="space-y-6">
                  {regionalStationRevenue.map((regionGroup, ri) => {
                    const regionColor = BAR_COLORS[ri % BAR_COLORS.length];
                    return (
                      <div key={regionGroup.region}>
                        <div className="flex items-center justify-between mb-3">
                          <div className="flex items-center gap-2">
                            <span className={cn("w-2.5 h-2.5 rounded-full", regionColor.bg)} />
                            <span className="text-sm font-semibold font-heading">{regionGroup.region}</span>
                          </div>
                          <span className="text-sm text-muted-foreground tabular-nums">₹{regionGroup.avgRevenue.toLocaleString("en-IN")} avg</span>
                        </div>
                        <div className="space-y-2 pl-5">
                          {regionGroup.stations.map((station, si) => (
                            <div key={si} className="group/bar relative flex items-center gap-4">
                              <span className="text-sm text-muted-foreground w-[180px] truncate shrink-0" title={station.name}>{station.name}</span>
                              <div className="flex-1 h-6 rounded bg-muted/30 overflow-hidden">
                                <div
                                  className={cn("h-full rounded transition-all duration-700", regionColor.bg)}
                                  style={{ width: `${Math.max((station.revenue / maxRegionalRevenue) * 100, 2)}%`, opacity: 0.6 + (station.revenue / maxRegionalRevenue) * 0.4 }}
                                />
                              </div>
                              <span className="text-sm font-semibold tabular-nums w-16 text-right shrink-0">₹{(station.revenue / 1000).toFixed(0)}K</span>
                              <div className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 opacity-0 group-hover/bar:opacity-100 transition-opacity pointer-events-none z-10">
                                <DataTooltip
                                  label={station.name}
                                  items={[{ color: regionColor.hex, label: "Revenue", value: `₹${station.revenue.toLocaleString("en-IN")}` }]}
                                />
                              </div>
                            </div>
                          ))}
                        </div>
                        {ri < regionalStationRevenue.length - 1 && (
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
