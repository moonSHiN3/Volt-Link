import { useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomPowerGeneration } from "@/hooks/useApi";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format } from "date-fns";
import {
  Timer,
  Lightning,
} from "@phosphor-icons/react";

const TOD_ORDER = ["Morning (6AM–12PM)", "Afternoon (12PM–5PM)", "Evening (5PM–9PM)", "Night (9PM–6AM)"];
const TOD_MAP: Record<string, string> = {
  Morning: "Morning (6AM–12PM)",
  Afternoon: "Afternoon (12PM–5PM)",
  Evening: "Evening (5PM–9PM)",
  Night: "Night (9PM–6AM)",
};
const COLOR_POOL = ["emerald", "cyan", "teal", "amber", "slate"];

export default function DiscomPowerGeneration() {
  usePageEnter();
  const { data: generationData, isLoading } = useDiscomPowerGeneration();

  const { chartData, sources, colors } = useMemo(() => {
    if (!generationData?.length) return { chartData: [], sources: [], colors: [] };

    const sourceSet = new Set<string>();
    const todMap = new Map<string, Record<string, number>>();

    generationData.forEach((d) => {
      const sourceName = d.energy_source?.name || "Unknown";
      const tod = TOD_MAP[d.time_of_day] || d.time_of_day || "Unknown";
      sourceSet.add(sourceName);

      if (!todMap.has(tod)) todMap.set(tod, {});
      const row = todMap.get(tod)!;
      row[sourceName] = (row[sourceName] || 0) + d.generation_kw;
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

    return { chartData: data, sources: sortedSources, colors: srcColors };
  }, [generationData]);

  const todayStr = format(new Date(), "dd MMM yyyy");

  if (isLoading) {
    return (
      <div className="p-6 flex items-center justify-center h-[50vh]">
        <p className="text-muted-foreground animate-pulse">Loading generation data...</p>
      </div>
    );
  }

  return (
    <div className="page-container space-y-6">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <h1 className="text-heading-2xl font-heading">Power Generation</h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Real-time power generation from different sources and time-of-day metrics.
          </p>
        </div>
        <div className="flex items-center gap-2.5 px-4 py-2 rounded-md border border-border bg-muted/30 flex-shrink-0" data-testid="badge-discom-context">
          <span className="relative flex h-2.5 w-2.5">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-eco-green-500 opacity-75" />
            <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-eco-green-500" />
          </span>
          <span className="text-sm font-heading text-foreground">Karnataka DISCOM (BESCOM)</span>
        </div>
      </div>

      <div className="card-with-corners p-6" data-testid="chart-generation-by-source">
        <div className="corner-accents" aria-hidden="true" />
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Generation by Source</h3>
            <p className="text-sm text-muted-foreground mt-2">Power output per source across time-of-day periods</p>
          </div>
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <div className="w-2 h-2 rounded-full bg-eco-green-500 animate-pulse" />
            {todayStr}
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
                <TableCell>{todayStr}</TableCell>
                <TableCell className="font-medium">{row.energy_source?.name || "N/A"}</TableCell>
                <TableCell>
                  <span className="capitalize px-2 py-1 rounded-md bg-muted/30 border border-border/30 text-xs">
                    {row.energy_source?.category || "N/A"}
                  </span>
                </TableCell>
                <TableCell className="text-right tabular-nums">{row.generation_kw.toLocaleString("en-IN")}</TableCell>
                <TableCell className="text-right font-medium">{row.time_of_day}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
