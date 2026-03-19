import { useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomPowerGeneration } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { AreaChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format } from "date-fns";
import {
  SolarPanel,
  Wind,
  Drop,
  Flame,
  Atom,
  Lightning,
  Timer,
} from "@phosphor-icons/react";

const SOURCE_CONFIG: Record<string, { color: string; icon: typeof SolarPanel; colorClass: string }> = {
  Solar: { color: "emerald", icon: SolarPanel, colorClass: "text-eco-green-500 bg-eco-green-500/10" },
  Wind: { color: "cyan", icon: Wind, colorClass: "text-eco-blue-500 bg-eco-blue-500/10" },
  Hydro: { color: "teal", icon: Drop, colorClass: "text-eco-teal-500 bg-eco-teal-500/10" },
  Thermal: { color: "amber", icon: Flame, colorClass: "text-amber-500 bg-amber-500/10" },
  Nuclear: { color: "slate", icon: Atom, colorClass: "text-neutral-teal-400 bg-neutral-teal-400/10" },
};

const DEFAULT_CONFIG = { color: "slate", icon: Lightning, colorClass: "text-neutral-teal-400 bg-neutral-teal-400/10" };

export default function DiscomPowerGeneration() {
  usePageEnter();
  const { data: generationData, isLoading } = useDiscomPowerGeneration();

  const { sourceCharts, sources } = useMemo(() => {
    if (!generationData?.length) return { sourceCharts: [], sources: [] };

    const bySource = new Map<string, Map<string, number>>();
    const allDates = new Set<string>();

    generationData.forEach((d) => {
      const dateStr = format(new Date(d.date), "MMM dd");
      const sourceName = d.energy_source?.name || "Unknown";
      allDates.add(dateStr);

      if (!bySource.has(sourceName)) bySource.set(sourceName, new Map());
      const sourceMap = bySource.get(sourceName)!;
      sourceMap.set(dateStr, (sourceMap.get(dateStr) || 0) + d.generation_kw);
    });

    const sortedDates = Array.from(allDates);
    const srcNames = Array.from(bySource.keys());

    const charts = srcNames.map((name) => {
      const sourceMap = bySource.get(name)!;
      const data = sortedDates.map((date) => ({
        date,
        Generation: Math.round(sourceMap.get(date) || 0),
      }));
      const values = data.map((d) => d.Generation);
      const avg = Math.round(values.reduce((a, b) => a + b, 0) / values.length);
      const peak = Math.max(...values);
      const config = SOURCE_CONFIG[name] || DEFAULT_CONFIG;
      return { name, data, avg, peak, config };
    });

    charts.sort((a, b) => b.avg - a.avg);

    return { sourceCharts: charts, sources: srcNames };
  }, [generationData]);

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground animate-pulse">Loading generation data...</p>
      </div>
    );
  }

  return (
    <div className="page-container space-y-6">
      <header className="flex flex-col gap-1 mb-2">
        <h1 className="text-heading-2xl font-heading">Power Generation</h1>
        <p className="text-base text-neutral-teal-300 tracking-[0.02em]">
          Power generation from different sources and time-of-day metrics.
        </p>
      </header>

      <div className="card-with-corners p-6" data-testid="chart-generation-by-source">
        <div className="corner-accents" aria-hidden="true" />
        <div className="mb-6">
          <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Generation by Source</h3>
          <p className="text-sm text-muted-foreground mt-2">Daily power generation trend for each energy source</p>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {sourceCharts.map((source) => {
            const Icon = source.config.icon;
            const [iconText, iconBg] = source.config.colorClass.split(" ");
            return (
              <div
                key={source.name}
                className="rounded-lg border border-border/40 bg-[rgba(4,12,16,0.4)] p-4"
                data-testid={`chart-source-${source.name.toLowerCase()}`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2.5">
                    <div className={`w-8 h-8 rounded-md flex items-center justify-center ${iconBg}`}>
                      <Icon weight="duotone" className={`w-4 h-4 ${iconText}`} />
                    </div>
                    <span className="text-sm font-semibold font-heading">{source.name}</span>
                  </div>
                </div>
                <div className="flex items-baseline gap-4 mb-3">
                  <div>
                    <span className="text-2xl font-bold font-display tabular-nums">{source.avg.toLocaleString("en-IN")}</span>
                    <span className="text-sm text-muted-foreground ml-1">MW avg</span>
                  </div>
                  <div className="text-sm text-muted-foreground">
                    <span className="tabular-nums font-semibold">{source.peak.toLocaleString("en-IN")}</span> MW peak
                  </div>
                </div>
                <div className="h-[120px]">
                  <AreaChart
                    className="h-full"
                    data={source.data}
                    index="date"
                    categories={["Generation"]}
                    colors={[source.config.color]}
                    showXAxis={false}
                    showYAxis={false}
                    showGridLines={false}
                    showLegend={false}
                    showAnimation={true}
                    curveType="monotone"
                    customTooltip={createChartTooltip((v) => `${v.toLocaleString("en-IN")} MW`, [source.config.color])}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className="card-with-corners p-6" data-testid="table-tod-metrics">
        <div className="corner-accents" aria-hidden="true" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading flex items-center gap-2">
              <Timer weight="duotone" className="w-5 h-5 text-eco-blue-500" />
              Time-of-Day (TOD) Metrics
            </h3>
            <p className="text-sm text-muted-foreground mt-2">Generation volumes based on the time of day</p>
          </div>
        </div>
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Date</TableHead>
              <TableHead>Source</TableHead>
              <TableHead>Type</TableHead>
              <TableHead className="text-right">Generation (kW)</TableHead>
              <TableHead className="text-right">Time of Day (TOD)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {(generationData || []).map((row, idx) => (
              <TableRow key={`${row.id}-${idx}`}>
                <TableCell>{format(new Date(row.date), "MMM dd, yyyy")}</TableCell>
                <TableCell className="font-medium">{row.energy_source?.name || "N/A"}</TableCell>
                <TableCell>
                  <span className="capitalize px-2 py-1 rounded-md bg-muted/30 border border-border/30 text-xs">
                    {row.energy_source?.category || "N/A"}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{row.generation_kw.toFixed(2)}</TableCell>
                <TableCell className="text-right font-medium">{row.time_of_day}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
