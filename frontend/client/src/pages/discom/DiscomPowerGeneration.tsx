import { useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomPowerGeneration } from "@/hooks/useApi";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import { BarChart, DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import {
  Lightning,
  SolarPanel,
  TrendUp,
  Leaf,
  CalendarBlank,
} from "@phosphor-icons/react";

const TOD_ORDER = ["Morning (6AM–12PM)", "Afternoon (12PM–5PM)", "Evening (5PM–9PM)", "Night (9PM–6AM)"];
const TOD_MAP: Record<string, string> = {
  Morning: "Morning (6AM–12PM)",
  Afternoon: "Afternoon (12PM–5PM)",
  Evening: "Evening (5PM–9PM)",
  Night: "Night (9PM–6AM)",
};
const COLOR_POOL = ["emerald", "cyan", "teal", "amber", "slate"];
const RENEWABLE_SOURCES = new Set(["Solar", "Wind", "Hydro"]);

export default function DiscomPowerGeneration() {
  usePageEnter();
  const { data: generationData, isLoading } = useDiscomPowerGeneration();

  const { chartData, sources, colors, stats, mixData, mixColors } = useMemo(() => {
    if (!generationData?.length)
      return {
        chartData: [],
        sources: [],
        colors: [],
        stats: { total: 0, renewable: 0, renewablePct: 0, topSource: "", peakOutput: 0 },
        mixData: [],
        mixColors: [],
      };

    const sourceSet = new Set<string>();
    const todMap = new Map<string, Record<string, number>>();
    const sourceTotals = new Map<string, number>();
    let totalKw = 0;
    let renewableKw = 0;

    generationData.forEach((d) => {
      const sourceName = d.energy_source?.name || "Unknown";
      const category = d.energy_source?.category || "";
      const tod = TOD_MAP[d.time_of_day] || d.time_of_day || "Unknown";
      sourceSet.add(sourceName);

      if (!todMap.has(tod)) todMap.set(tod, {});
      const row = todMap.get(tod)!;
      row[sourceName] = (row[sourceName] || 0) + d.generation_kw;

      sourceTotals.set(sourceName, (sourceTotals.get(sourceName) || 0) + d.generation_kw);
      totalKw += d.generation_kw;
      if (category === "renewable") renewableKw += d.generation_kw;
    });

    const sortedSources = Array.from(sourceSet);
    const srcColors = sortedSources.map((_, i) => COLOR_POOL[i % COLOR_POOL.length]);

    const data = TOD_ORDER
      .filter((tod) => todMap.has(tod))
      .map((tod) => {
        const row: Record<string, string | number> = { period: tod };
        const vals = todMap.get(tod)!;
        sortedSources.forEach((src) => {
          row[src] = Math.round((vals[src] || 0) / 1000);
        });
        return row;
      });

    const topSource = Array.from(sourceTotals.entries()).sort((a, b) => b[1] - a[1])[0];
    const peakOutput = Math.max(...Array.from(sourceTotals.values()));

    const mixEntries = Array.from(sourceTotals.entries())
      .sort((a, b) => b[1] - a[1])
      .map(([name, value]) => ({ name, value: Math.round(value / 1000) }));
    const mixClrs = mixEntries.map((e) => {
      const idx = sortedSources.indexOf(e.name);
      return idx >= 0 ? srcColors[idx] : "slate";
    });

    return {
      chartData: data,
      sources: sortedSources,
      colors: srcColors,
      stats: {
        total: Math.round(totalKw / 1000),
        renewable: Math.round(renewableKw / 1000),
        renewablePct: totalKw > 0 ? Math.round((renewableKw / totalKw) * 100) : 0,
        topSource: topSource?.[0] || "—",
        peakOutput: Math.round(peakOutput / 1000),
      },
      mixData: mixEntries,
      mixColors: mixClrs,
    };
  }, [generationData]);

  const todayStr = new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' });
  const sourceColorMap: Record<string, string> = {};
  sources.forEach((s, i) => {
    const colorName = colors[i];
    const bgMap: Record<string, string> = {
      emerald: "bg-emerald-500",
      cyan: "bg-cyan-500",
      teal: "bg-teal-500",
      amber: "bg-amber-500",
      slate: "bg-slate-500",
    };
    sourceColorMap[s] = bgMap[colorName] || "bg-slate-500";
  });

  const mixColorIndexMap = Object.fromEntries(mixData.map((d, i) => [d.name, i]));

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground animate-pulse">Loading generation data...</p>
      </div>
    );
  }

  return (
    <div className="page-container space-y-6">
      <div className="mb-2">
        <h1 className="text-heading-2xl font-heading">Power Generation</h1>
        <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
          Real-time power generation from different sources and time-of-day metrics.
        </p>
      </div>

      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-md border border-border bg-muted/30" data-testid="badge-discom-context">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-eco-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-eco-green-500" />
          </span>
          <span className="text-sm font-heading text-foreground">Karnataka DISCOM (BESCOM)</span>
        </div>
        <div className="flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-muted/30">
          <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
          <span className="text-sm font-heading text-foreground">{todayStr}</span>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        <SummaryStatCard
          label="Total Generation"
          value={`${stats.total.toLocaleString("en-IN")} MW`}
          icon={<Lightning weight="duotone" className="w-5 h-5" />}
          comparison={{ percent: 4, periodLabel: "vs yesterday" }}
          tooltip="Total power generated across all sources today"
          testId="stat-total-generation"
        />
        <SummaryStatCard
          label="Renewable Share"
          value={`${stats.renewablePct}%`}
          icon={<Leaf weight="duotone" className="w-5 h-5" />}
          comparison={{ percent: 2, periodLabel: "vs yesterday" }}
          tooltip="Percentage of total generation from renewable sources (Solar, Wind, Hydro)"
          testId="stat-renewable-share"
        />
        <SummaryStatCard
          label="Top Source"
          value={stats.topSource}
          icon={<SolarPanel weight="duotone" className="w-5 h-5" />}
          tooltip="Energy source with the highest total generation today"
          testId="stat-top-source"
        />
        <SummaryStatCard
          label="Peak Output"
          value={`${stats.peakOutput.toLocaleString("en-IN")} MW`}
          icon={<TrendUp weight="duotone" className="w-5 h-5" />}
          comparison={{ percent: 3, periodLabel: "vs yesterday" }}
          tooltip="Highest single-source output recorded today"
          testId="stat-peak-output"
        />
      </div>

      <div className="dashboard-grid">
        <div className="card-span-8">
          <div className="card-with-corners p-6 h-full" data-testid="chart-generation-by-source">
            <div className="corner-accents" aria-hidden="true" />
            <div className="flex items-center justify-between mb-6">
              <div>
                <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Generation by Source</h3>
                <p className="text-sm text-muted-foreground mt-2">Power output per source across time-of-day periods</p>
              </div>
            </div>
            <div className="h-[340px]">
              <BarChart
                className="h-full"
                data={chartData}
                index="period"
                categories={sources}
                colors={colors}
                showLegend={true}
                showAnimation={true}
                valueFormatter={(v) => `${v.toLocaleString("en-IN")} MW`}
                customTooltip={createChartTooltip((v) => `${v.toLocaleString("en-IN")} MW`, colors)}
              />
            </div>
          </div>
        </div>

        <div className="card-span-4">
          <div className="card-with-corners p-6 h-full flex flex-col" data-testid="chart-generation-mix">
            <div className="corner-accents" aria-hidden="true" />
            <div className="mb-6">
              <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Generation Mix</h3>
              <p className="text-sm text-muted-foreground mt-2">Proportional share by energy source</p>
            </div>
            <div className="flex flex-col items-center gap-4 flex-1 justify-center">
              <div className="relative">
                <DonutChart
                  className="h-[220px] w-[220px]"
                  data={mixData}
                  category="value"
                  index="name"
                  colors={mixColors}
                  showLabel={false}
                  showAnimation={true}
                  customTooltip={createChartTooltip((v) => `${v.toLocaleString("en-IN")} MW`, mixColors, mixColorIndexMap, { x: 40, y: -20 }, { hideLabel: true })}
                />
                <div className="absolute inset-0 flex flex-col items-center justify-center pointer-events-none">
                  <span className="text-3xl font-bold font-display tabular-nums">{stats.renewablePct}%</span>
                  <span className="text-sm text-muted-foreground font-heading">Renewable</span>
                </div>
              </div>
              <div className="space-y-3 w-full">
                {mixData.map((item) => (
                  <div key={item.name} className="flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${sourceColorMap[item.name] ?? "bg-slate-500"}`} />
                      <span className="text-sm text-muted-foreground">{item.name}</span>
                    </div>
                    <span className="text-sm font-heading tabular-nums font-semibold">{item.value.toLocaleString("en-IN")} MW</span>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
