import { useState, useEffect } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomDashboard, useDiscomConsumption, useDiscomRevenue, useEnergySources } from "@/hooks/useApi";
import { BarChart, LineChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Lightning,
  CheckCircle,
  Leaf,
  CalendarBlank,
  Clock,
  CaretDown,
  TrendUp,
} from "@phosphor-icons/react";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";

const TOTAL_ASSETS = 4;

function useGridFrequency() {
  const [freq, setFreq] = useState(49.938);
  useEffect(() => {
    const interval = setInterval(() => {
      setFreq(49.9 + Math.random() * 0.2);
    }, 3000);
    return () => clearInterval(interval);
  }, []);
  return freq;
}

function useLiveTime() {
  const [time, setTime] = useState(new Date());
  useEffect(() => {
    const interval = setInterval(() => setTime(new Date()), 1000);
    return () => clearInterval(interval);
  }, []);
  return time;
}

export default function DiscomDashboard() {
  usePageEnter();
  const [sourceId, setSourceId] = useState<string>("all");
  const [showSourceMenu, setShowSourceMenu] = useState(false);
  const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
  const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const gridFreq = useGridFrequency();
  const liveTime = useLiveTime();

  const filters = {
    source_id: sourceId !== "all" ? sourceId : undefined,
    start_date: startDate,
    end_date: endDate
  };

  const { data: dashboardData, isLoading: dashboardLoading } = useDiscomDashboard('DISCOM001', filters);
  const { data: consumptionData, isLoading: consumptionLoading } = useDiscomConsumption('DISCOM001', filters);
  const { data: revenueData, isLoading: revenueLoading } = useDiscomRevenue('DISCOM001', filters);
  const { data: sources, isLoading: sourcesLoading } = useEnergySources();

  if (dashboardLoading || consumptionLoading || revenueLoading || sourcesLoading) {
    return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading dashboard data...</p></div>;
  }

  const consumptionByDate: Record<string, any> = {};
  (consumptionData || []).forEach(d => {
    const dateStr = format(new Date(d.date), "MMM dd");
    if (!consumptionByDate[dateStr]) consumptionByDate[dateStr] = { date: dateStr };
    const cpoKey = d.cpo_location?.name || `CPO ${d.cpo_location_id}`;
    consumptionByDate[dateStr][cpoKey] = (consumptionByDate[dateStr][cpoKey] || 0) + d.net_consumption;
  });
  const consumptionChartData = Object.values(consumptionByDate).sort((a, b) => {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });
  const cpoKeys = Array.from(
    new Set((consumptionData || []).map(d => d.cpo_location?.name || `CPO ${d.cpo_location_id}`))
  );
  const tremorColors = ["emerald", "cyan", "amber", "teal", "slate"];

  const revenueByDate: Record<string, any> = {};
  (revenueData || []).forEach(d => {
    const dateStr = format(new Date(d.date), "MMM dd");
    if (!revenueByDate[dateStr]) revenueByDate[dateStr] = { date: dateStr };
    const gridKey = d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`);
    revenueByDate[dateStr][gridKey] = (revenueByDate[dateStr][gridKey] || 0) + d.revenue;
  });
  const revenueChartData = Object.values(revenueByDate).sort((a, b) => {
    return new Date(a.date).getTime() - new Date(b.date).getTime();
  });
  const revCpoKeys = Array.from(
    new Set((revenueData || []).map(d => d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`)))
  );

  const totalCapacity = 10.5;
  const currentLoad = 8.55;
  const activeAssets = TOTAL_ASSETS;
  const carbonOffset = 12.4;

  return (
    <div className="page-container space-y-6">
      <div className="flex items-start justify-between gap-4 mb-2">
        <div>
          <h1 className="text-heading-2xl font-heading">Virtual Power Plant</h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Aggregate, optimize, and dispatch distributed energy resources.
          </p>
        </div>
        <div className="flex items-center gap-3 flex-shrink-0" data-testid="badge-live-datetime">
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <Lightning weight="duotone" className="w-4 h-4 text-eco-green-500" />
            <span className="text-sm font-heading tabular-nums text-eco-green-500 font-semibold" data-testid="text-grid-freq">
              {gridFreq.toFixed(3)} Hz
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-heading text-foreground">
              {liveTime.toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
            </span>
          </div>
          <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
            <Clock weight="duotone" className="w-4 h-4 text-muted-foreground" />
            <span className="text-sm font-heading tabular-nums text-foreground" data-testid="text-live-time">
              {liveTime.toLocaleTimeString('en-IN', { hour: '2-digit', minute: '2-digit', second: '2-digit', hour12: true })}
            </span>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-4 gap-4" data-testid="section-metric-cards">
        <SummaryStatCard
          label="Total Capacity"
          value={totalCapacity.toString()}
          suffix="MW"
          icon={<Lightning className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 2.4, periodLabel: "vs last hour" }}
          tooltip="Total generation capacity across all DER assets"
          testId="card-total-capacity"
        />
        <SummaryStatCard
          label="Current Load"
          value={currentLoad.toString()}
          suffix="MW"
          icon={<TrendUp className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: -3.1, periodLabel: "vs last hour" }}
          invertColor
          tooltip="Current power draw across the distribution network"
          testId="card-current-load"
        />
        <SummaryStatCard
          label="Active Assets"
          value={activeAssets.toString()}
          icon={<CheckCircle className="w-5 h-5" weight="duotone" />}
          subtitle="100% operational"
          tooltip="Number of DER assets currently online and dispatching"
          testId="card-active-assets"
        />
        <SummaryStatCard
          label="Carbon Offset"
          value={carbonOffset.toString()}
          suffix="Tons"
          icon={<Leaf className="w-5 h-5" weight="duotone" />}
          comparison={{ percent: 10.7, periodLabel: "vs yesterday" }}
          tooltip="Total CO₂ emissions avoided through clean energy dispatch"
          testId="card-carbon-offset"
        />
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative">
          <button
            className="flex items-center justify-between gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30 text-sm font-heading min-w-[160px]"
            onClick={() => setShowSourceMenu(v => !v)}
            data-testid="button-filter-source"
          >
            <span className="truncate">
              {sourceId === 'all' ? 'All Sources' : (sources?.find(s => s.id === sourceId)?.name || sourceId)}
            </span>
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
          </button>
          {showSourceMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowSourceMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                <div className="card-with-corners p-2">
                  <div className="corner-accents" />
                  <button
                    className={cn('action-menu-item', sourceId === 'all' && 'bg-white/10')}
                    onClick={() => { setSourceId('all'); setShowSourceMenu(false); }}
                    data-testid="option-source-all"
                  >
                    All Sources
                  </button>
                  {sources?.map(s => (
                    <button
                      key={s.id}
                      className={cn('action-menu-item', sourceId === s.id && 'bg-white/10')}
                      onClick={() => { setSourceId(s.id); setShowSourceMenu(false); }}
                      data-testid={`option-source-${s.id}`}
                    >
                      {s.name}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
          <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
          <input
            type="date"
            value={startDate}
            onChange={e => { if (e.target.value) setStartDate(e.target.value); }}
            className="bg-transparent text-sm font-heading tabular-nums text-foreground outline-none border-none"
            data-testid="input-start-date"
          />
        </div>

        <span className="text-muted-foreground text-sm">to</span>

        <div className="flex items-center gap-2 px-4 py-2 rounded-lg border border-border bg-muted/30">
          <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
          <input
            type="date"
            value={endDate}
            onChange={e => { if (e.target.value) setEndDate(e.target.value); }}
            className="bg-transparent text-sm font-heading tabular-nums text-foreground outline-none border-none"
            data-testid="input-end-date"
          />
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <div className="card-with-corners p-6">
          <div className="corner-accents" aria-hidden="true" />
          <div className="mb-4">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Historical Consumption</h3>
            <p className="text-sm text-muted-foreground mt-2">Net consumption trends across CPOs</p>
          </div>
          <div className="h-[300px]">
            <BarChart
              data={consumptionChartData}
              index="date"
              categories={cpoKeys}
              colors={tremorColors.slice(0, cpoKeys.length)}
              stack={true}
              showLegend={true}
              className="h-full"
              customTooltip={createChartTooltip((v) => `${v.toFixed(0)} kWh`, tremorColors.slice(0, cpoKeys.length))}
            />
          </div>
        </div>

        <div className="card-with-corners p-6">
          <div className="corner-accents" aria-hidden="true" />
          <div className="mb-4">
            <h3 className="text-lg font-semibold leading-none tracking-tight font-heading">Revenue Overview</h3>
            <p className="text-sm text-muted-foreground mt-2">Projected revenue from EV charging loads</p>
          </div>
          <div className="h-[300px]">
            <LineChart
              data={revenueChartData}
              index="date"
              categories={revCpoKeys}
              colors={tremorColors.slice(0, revCpoKeys.length)}
              showLegend={true}
              valueFormatter={(v) => `₹${v.toFixed(2)}`}
              className="h-full"
              customTooltip={createChartTooltip((v) => `₹${v.toFixed(2)}`, tremorColors.slice(0, revCpoKeys.length))}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
