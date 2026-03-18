import { useState, useEffect } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomDashboard, useDiscomConsumption, useDiscomRevenue, useEnergySources } from "@/hooks/useApi";
import { BarChart, LineChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";
import {
  Lightning,
  TrendUp,
  CheckCircle,
  Leaf,
  CalendarBlank,
  Clock,
  CaretDown,
} from "@phosphor-icons/react";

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
  const loadPercent = Math.round((currentLoad / totalCapacity) * 100);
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

      <div className="status-cards-grid" data-testid="section-metric-cards">
        <div className="card-with-corners p-5" data-testid="card-total-capacity">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-3">
            <span className="status-label">Total Capacity</span>
            <div className="status-icon-minimal variant-success">
              <Lightning className="w-5 h-5" weight="duotone" />
            </div>
          </div>
          <p className="status-value">{totalCapacity} <span className="text-base text-muted-foreground font-heading font-normal">MW</span></p>
          <p className="text-sm text-eco-green-500 mt-1 flex items-center gap-1">
            <TrendUp className="w-3.5 h-3.5" weight="bold" />
            +2.4% vs last hour
          </p>
        </div>

        <div className="card-with-corners p-5" data-testid="card-current-load">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-3">
            <span className="status-label">Current Load</span>
            <div className="status-icon-minimal variant-warning">
              <TrendUp className="w-5 h-5" weight="duotone" />
            </div>
          </div>
          <p className="status-value">{currentLoad} <span className="text-base text-muted-foreground font-heading font-normal">MW</span></p>
          <p className="text-sm text-muted-foreground mt-1">{loadPercent}% of capacity</p>
        </div>

        <div className="card-with-corners p-5" data-testid="card-active-assets">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-3">
            <span className="status-label">Active Assets</span>
            <div className="status-icon-minimal variant-success">
              <CheckCircle className="w-5 h-5" weight="duotone" />
            </div>
          </div>
          <p className="status-value">{activeAssets}</p>
          <p className="text-sm text-eco-green-500 mt-1 flex items-center gap-1">
            <TrendUp className="w-3.5 h-3.5" weight="bold" />
            100% operational
          </p>
        </div>

        <div className="card-with-corners p-5" data-testid="card-carbon-offset">
          <div className="corner-accents" aria-hidden="true" />
          <div className="flex items-center justify-between mb-3">
            <span className="status-label">Carbon Offset</span>
            <div className="status-icon-minimal variant-success">
              <Leaf className="w-5 h-5" weight="duotone" />
            </div>
          </div>
          <p className="status-value">{carbonOffset} <span className="text-base text-muted-foreground font-heading font-normal">Tons</span></p>
          <p className="text-sm text-eco-green-500 mt-1 flex items-center gap-1">
            <TrendUp className="w-3.5 h-3.5" weight="bold" />
            +1.2 Tons today
          </p>
        </div>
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
