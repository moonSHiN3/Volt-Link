import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { Search } from 'lucide-react';
import {
  DownloadSimple,
  CaretDown,
  Info as PhInfo,
  FileText as PhFileText,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowsDownUp as PhArrowsDownUp,
  SpinnerGap,
  CalendarBlank,
  X,
  Wrench,
  Lightning,
  Gauge,
  CurrencyInr,
  ChartBar,
  TrendUp,
  TrendDown,
  ChartLineUp,
} from '@phosphor-icons/react';
import { format } from 'date-fns';
import type { DateRange } from 'react-day-picker';
import { BarChart, AreaChart } from '@tremor/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Calendar } from '@/components/ui/calendar';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from '@/components/ui/dialog';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { createChartTooltip } from '@/components/ui/data-tooltip';
import { cn } from '@/lib/utils';
import { usePageEnter } from '@/hooks/usePageEnter';
import { exportToCSV, exportToExcel } from '@/utils/export';
import { useFleetAnalytics, useFleetComplianceLogs, useVehicles, useFleetSessions } from '@/hooks/useApi';
import type { DriverComplianceLog, Vehicle } from '@/shared/types';

type DateRangeFilter = 'today' | 'last-7-days' | 'last-30-days' | 'last-90-days' | 'all-time' | 'custom';
type LogSortColumn = 'vehicle' | 'driver' | 'station' | 'status' | 'energy' | 'cost' | 'potential' | 'date';
type SortDirection = 'asc' | 'desc';

const ITEMS_PER_PAGE = 20;

const PRESET_OPTIONS: { value: DateRangeFilter; label: string }[] = [
  { value: 'today', label: 'Today' },
  { value: 'last-7-days', label: 'Last 7 days' },
  { value: 'last-30-days', label: 'Last 30 days' },
  { value: 'last-90-days', label: 'Last 90 days' },
  { value: 'all-time', label: 'All time' },
  { value: 'custom', label: 'Custom range…' },
];

type ChartModal = 'energy' | 'efficiency' | 'savings' | 'grid' | null;

function SummaryStatCard({ label, value, suffix, icon, onClick, comparison, testId }: {
  label: string;
  value: string;
  suffix?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  comparison?: { percent: number; periodLabel: string } | null;
  testId?: string;
}) {
  const isPositive = comparison ? comparison.percent >= 0 : true;
  const showComparison = comparison !== undefined && comparison !== null;

  return (
    <div className="card-with-corners p-6" data-testid={testId}>
      <div className="corner-accents" />
      <div className="flex items-center justify-between mb-2">
        <div className="text-xs text-muted-foreground uppercase tracking-wide font-heading">{label}</div>
        {icon && <div className="status-icon-minimal bg-muted/50 text-muted-foreground">{icon}</div>}
      </div>
      <div className="text-3xl font-bold font-display tabular-nums">
        {value}
        {suffix && <span className="text-sm text-muted-foreground font-heading font-normal ml-2">{suffix}</span>}
      </div>
      <div className="mt-2 h-5 flex items-center justify-between">
        <div>
          {showComparison && (
            <div className="flex items-center gap-1.5">
              {isPositive ? (
                <TrendUp weight="duotone" className="w-4 h-4 text-eco-green-500" />
              ) : (
                <TrendDown weight="duotone" className="w-4 h-4 text-volt-warning" />
              )}
              <span className={cn("text-sm font-display tabular-nums font-bold", isPositive ? "text-eco-green-500" : "text-volt-warning")}>
                {isPositive ? '+' : ''}{comparison.percent.toFixed(0)}%
              </span>
              <span className="text-xs text-muted-foreground font-heading">
                {comparison.periodLabel}
              </span>
            </div>
          )}
        </div>
        {onClick && (
          <button
            onClick={(e) => { e.stopPropagation(); onClick(); }}
            className="w-8 h-8 rounded-md flex items-center justify-center bg-muted text-muted-foreground hover:text-foreground transition-colors"
            data-testid={`${testId}-chart-btn`}
          >
            <ChartLineUp weight="duotone" className="w-4 h-4" />
          </button>
        )}
      </div>
    </div>
  );
}

function StatusBadge({ status }: { status: DriverComplianceLog['complianceStatus'] }) {
  const styles: Record<DriverComplianceLog['complianceStatus'], string> = {
    compliant: 'bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30',
    pending: 'bg-volt-warning/15 text-volt-warning border-volt-warning/30',
    non_compliant: 'bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/30',
  };
  const labels: Record<DriverComplianceLog['complianceStatus'], string> = {
    compliant: 'Accepted',
    pending: 'Pending',
    non_compliant: 'Declined',
  };
  return (
    <span className={cn(
      'inline-flex px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border',
      styles[status]
    )}>
      {labels[status]}
    </span>
  );
}

function getLogSortValue(log: DriverComplianceLog, column: LogSortColumn): string | number {
  switch (column) {
    case 'vehicle': return log.vehicle?.licensePlate || '';
    case 'driver': return log.user?.name || '';
    case 'station': return log.recommendation?.evse ? `EVSE ${log.recommendation.evse.id}` : '';
    case 'status': return log.complianceStatus;
    case 'energy': return 0;
    case 'cost': return log.recommendation?.predictedCost || 0;
    case 'potential': return log.complianceStatus === 'non_compliant' ? Math.abs(log.costDifference || 0) : 0;
    case 'date': return new Date(log.createdAt).getTime();
    default: return '';
  }
}

function sortLogs(logs: DriverComplianceLog[], column: LogSortColumn, direction: SortDirection): DriverComplianceLog[] {
  return [...logs].sort((a, b) => {
    const aVal = getLogSortValue(a, column);
    const bVal = getLogSortValue(b, column);
    const cmp = typeof aVal === 'number' && typeof bVal === 'number'
      ? aVal - bVal
      : String(aVal).localeCompare(String(bVal));
    return direction === 'asc' ? cmp : -cmp;
  });
}

function LogSortableHeader({ label, column, activeColumn, direction, onSort }: {
  label: string;
  column: LogSortColumn;
  activeColumn: LogSortColumn | null;
  direction: SortDirection;
  onSort: (col: LogSortColumn) => void;
}) {
  const isActive = activeColumn === column;
  return (
    <th
      className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground cursor-pointer select-none hover:text-foreground transition-colors group"
      onClick={() => onSort(column)}
      data-testid={`sort-${column}`}
    >
      <span className="inline-flex items-center gap-1.5">
        {label}
        {isActive ? (
          direction === 'asc' ? (
            <PhArrowUp className="w-3.5 h-3.5 text-foreground" weight="duotone" />
          ) : (
            <PhArrowDown className="w-3.5 h-3.5 text-foreground" weight="duotone" />
          )
        ) : (
          <PhArrowsDownUp className="w-3.5 h-3.5 opacity-0 group-hover:opacity-40 transition-opacity" weight="duotone" />
        )}
      </span>
    </th>
  );
}

function LogTableRow({ log }: { log: DriverComplianceLog }) {
  const stationName = log.recommendation?.evse ? `EVSE ${log.recommendation.evse.id}` : 'Unknown';
  const energy = 0;
  const cost = log.recommendation?.predictedCost || 0;
  const potentialLoss = log.complianceStatus === 'non_compliant' ? Math.abs(log.costDifference || 0) : 0;

  return (
    <tr
      className="border-b border-border/30 hover:bg-muted/30 transition-colors"
      data-testid={`row-log-${log.id}`}
    >
      <td className="p-4">
        <span className="font-semibold text-sm" data-testid={`text-vehicle-plate-${log.id}`}>
          {log.vehicle?.licensePlate || '—'}
        </span>
      </td>

      <td className="p-4 text-neutral-teal-300 text-sm">
        {log.user?.name || '—'}
      </td>

      <td className="p-4 text-neutral-teal-300 text-sm">
        {stationName}
      </td>

      <td className="p-4">
        <div className="flex items-center gap-2">
          <StatusBadge status={log.complianceStatus} />
          {log.complianceStatus === 'non_compliant' && log.reason && (
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="text-muted-foreground hover:text-foreground transition-colors"
                  onClick={(e) => e.stopPropagation()}
                  data-testid={`icon-decline-info-${log.id}`}
                >
                  <PhInfo className="w-4 h-4" weight="duotone" />
                </button>
              </TooltipTrigger>
              <TooltipContent side="top" className="voltlink-data-tooltip min-w-[200px] !p-0 !rounded-sm">
                <div className="px-3 pt-2.5 pb-2.5">
                  <span className="vdt-emphasis text-sm font-bold font-heading" style={{ color: '#ff4444' }}>Decline Reason</span>
                  <div className="vdt-divider pt-2.5 mt-2.5">
                    <div className="grid gap-y-1.5" style={{ gridTemplateColumns: "auto 1fr" }}>
                      <span className="vdt-muted text-sm pr-6">Reason</span>
                      <span className="vdt-value text-sm font-semibold font-heading">{log.reason}</span>
                      <span className="vdt-muted text-sm pr-6">Date</span>
                      <span className="vdt-value text-sm font-semibold font-heading">
                        {new Date(log.createdAt).toLocaleString('en-IN', {
                          month: 'short', day: 'numeric', year: 'numeric',
                          hour: '2-digit', minute: '2-digit',
                        })}
                      </span>
                    </div>
                  </div>
                </div>
              </TooltipContent>
            </Tooltip>
          )}
        </div>
      </td>

      <td className="p-4">
        <span className="font-semibold text-sm tabular-nums">
          {energy > 0 ? energy.toFixed(1) : '—'}
        </span>
      </td>

      <td className="p-4">
        <span className="font-semibold text-sm tabular-nums">
          {cost > 0 ? `₹${cost.toFixed(2)}` : (
            <span className="text-muted-foreground">—</span>
          )}
        </span>
      </td>

      <td className="p-4">
        {potentialLoss > 0 ? (
          <span className="font-semibold text-sm tabular-nums text-volt-warning-red">
            ₹{potentialLoss.toFixed(2)}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        )}
      </td>

      <td className="p-4 text-neutral-teal-300 text-sm">
        <span className="tabular-nums">
          {new Date(log.createdAt).toLocaleString('en-IN', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </span>
      </td>
    </tr>
  );
}

function getDateButtonLabel(filter: DateRangeFilter, customRange: DateRange | undefined): string {
  if (filter === 'custom' && customRange?.from) {
    const fromStr = format(customRange.from, 'MMM d, yyyy');
    const toStr = customRange.to ? format(customRange.to, 'MMM d, yyyy') : fromStr;
    return `${fromStr} – ${toStr}`;
  }
  const preset = PRESET_OPTIONS.find(o => o.value === filter);
  return preset?.label || 'Last 30 days';
}

type LogTab = 'charging' | 'maintenance';

export default function FleetLogs() {
  usePageEnter();
  const [activeTab, setActiveTab] = useState<LogTab>('charging');
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('last-30-days');
  const [customRange, setCustomRange] = useState<DateRange | undefined>(undefined);
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<LogSortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [chartModal, setChartModal] = useState<ChartModal>(null);

  const dateMenuRef = useRef<HTMLDivElement>(null);

  const fleetId = 'FLEET001';

  const { data: analytics, isLoading: analyticsLoading } = useFleetAnalytics(fleetId);
  const { data: vehiclesResponse } = useVehicles(1, 1000);
  const dateParams = useMemo(() => {
    if (dateFilter === 'all-time') return { startDate: undefined, endDate: undefined };
    if (dateFilter === 'custom') {
      if (customRange?.from) {
        const startOfFrom = new Date(customRange.from);
        startOfFrom.setHours(0, 0, 0, 0);
        const endDate = customRange.to ? new Date(customRange.to) : new Date(customRange.from);
        endDate.setHours(23, 59, 59, 999);
        return {
          startDate: startOfFrom.toISOString(),
          endDate: endDate.toISOString()
        };
      }
      const fallback = new Date();
      const cutoff = new Date(fallback.getTime() - 30 * 24 * 60 * 60 * 1000);
      return { startDate: cutoff.toISOString(), endDate: fallback.toISOString() };
    }
    const now = new Date();
    const ranges: Record<string, number> = {
      'today': 0,
      'last-7-days': 7,
      'last-30-days': 30,
      'last-90-days': 90,
    };
    const days = ranges[dateFilter] ?? 30;
    const cutoff = days === 0
      ? new Date(now.getFullYear(), now.getMonth(), now.getDate())
      : new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return {
      startDate: cutoff.toISOString(),
      endDate: now.toISOString()
    };
  }, [dateFilter, customRange]);

  const { data: response, isLoading: logsLoading } = useFleetComplianceLogs(
    fleetId,
    currentPage,
    ITEMS_PER_PAGE,
    undefined,
    dateParams.startDate,
    dateParams.endDate
  );

  const logsData = response?.data || [];
  const pagination = response?.pagination;

  const sessionFilters = useMemo(() => {
    if (dateParams.startDate && dateParams.endDate) {
      return { startDate: dateParams.startDate, endDate: dateParams.endDate };
    }
    return undefined;
  }, [dateParams]);
  const { data: sessionsData } = useFleetSessions(fleetId, sessionFilters);

  const comparisonParams = useMemo(() => {
    if (dateFilter === 'all-time') return null;
    if (!dateParams.startDate || !dateParams.endDate) return null;
    const start = new Date(dateParams.startDate);
    const end = new Date(dateParams.endDate);
    const durationMs = end.getTime() - start.getTime();
    const prevEnd = new Date(start.getTime());
    const prevStart = new Date(start.getTime() - durationMs);
    return {
      startDate: prevStart.toISOString(),
      endDate: prevEnd.toISOString(),
    };
  }, [dateFilter, dateParams]);

  const comparisonFilters = useMemo(() => {
    if (!comparisonParams) return undefined;
    return { startDate: comparisonParams.startDate, endDate: comparisonParams.endDate };
  }, [comparisonParams]);
  const { data: comparisonSessionsData } = useFleetSessions(
    fleetId,
    comparisonFilters,
    { enabled: comparisonParams !== null }
  );

  const fleetVehicles = useMemo(() => {
    const all = vehiclesResponse?.data || [];
    return all.filter(v => v.fleetId === fleetId);
  }, [vehiclesResponse, fleetId]);

  const efficiencyByMake = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) {
      const makeMap: Record<string, { totalEff: number; count: number }> = {};
      fleetVehicles.forEach(v => {
        const make = v.make || 'Unknown';
        if (!makeMap[make]) makeMap[make] = { totalEff: 0, count: 0 };
        makeMap[make].totalEff += v.efficiencyKmPerKwh || 0;
        makeMap[make].count += 1;
      });
      return Object.entries(makeMap)
        .map(([make, { totalEff, count }]) => ({
          make,
          'Avg. Efficiency': parseFloat((totalEff / count).toFixed(1)),
          vehicles: count,
        }))
        .sort((a, b) => b['Avg. Efficiency'] - a['Avg. Efficiency']);
    }
    const makeMap: Record<string, { totalKwh: number; weightedKm: number; vehicleIds: Set<number> }> = {};
    sessionsData.forEach(s => {
      const make = s.vehicleMake || 'Unknown';
      const kwh = s.kwh || 0;
      const eff = s.vehicleEfficiency || 0;
      if (kwh <= 0 || eff <= 0) return;
      if (!makeMap[make]) makeMap[make] = { totalKwh: 0, weightedKm: 0, vehicleIds: new Set() };
      makeMap[make].totalKwh += kwh;
      makeMap[make].weightedKm += kwh * eff;
      makeMap[make].vehicleIds.add(s.vehicleId);
    });
    const sorted = Object.entries(makeMap)
      .filter(([, d]) => d.totalKwh > 0)
      .map(([make, { totalKwh, weightedKm, vehicleIds }]) => ({
        make,
        'Avg. Efficiency': parseFloat((weightedKm / totalKwh).toFixed(1)),
        vehicles: vehicleIds.size,
      }))
      .sort((a, b) => b['Avg. Efficiency'] - a['Avg. Efficiency']);
    if (sorted.length <= 8) return sorted;
    const top = sorted.slice(0, 8);
    const rest = sorted.slice(8);
    const othersKwh = rest.reduce((s, r) => s + r['Avg. Efficiency'] * r.vehicles, 0);
    const othersCount = rest.reduce((s, r) => s + r.vehicles, 0);
    top.push({
      make: 'Others',
      'Avg. Efficiency': parseFloat((othersKwh / othersCount).toFixed(1)),
      vehicles: othersCount,
    });
    return top;
  }, [sessionsData, fleetVehicles]);

  const avgEfficiency = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) {
      if (fleetVehicles.length === 0) return 0;
      const total = fleetVehicles.reduce((sum, v) => sum + (v.efficiencyKmPerKwh || 0), 0);
      return total / fleetVehicles.length;
    }
    let totalKwh = 0;
    let weightedKm = 0;
    sessionsData.forEach(s => {
      const kwh = s.kwh || 0;
      const eff = s.vehicleEfficiency || 0;
      if (kwh <= 0 || eff <= 0) return;
      totalKwh += kwh;
      weightedKm += kwh * eff;
    });
    return totalKwh > 0 ? weightedKm / totalKwh : 0;
  }, [sessionsData, fleetVehicles]);

  const totalEnergy = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return 0;
    return sessionsData.reduce((sum, s) => sum + s.kwh, 0);
  }, [sessionsData]);

  const totalCost = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return 0;
    return sessionsData.reduce((sum, s) => sum + s.totalCost, 0);
  }, [sessionsData]);

  const prevAvgEfficiency = useMemo(() => {
    if (!comparisonSessionsData || comparisonSessionsData.length === 0) return 0;
    let totalKwh = 0;
    let weightedKm = 0;
    comparisonSessionsData.forEach(s => {
      const kwh = s.kwh || 0;
      const eff = s.vehicleEfficiency || 0;
      if (kwh <= 0 || eff <= 0) return;
      totalKwh += kwh;
      weightedKm += kwh * eff;
    });
    return totalKwh > 0 ? weightedKm / totalKwh : 0;
  }, [comparisonSessionsData]);

  const prevTotalEnergy = useMemo(() => {
    if (!comparisonSessionsData || comparisonSessionsData.length === 0) return 0;
    return comparisonSessionsData.reduce((sum, s) => sum + s.kwh, 0);
  }, [comparisonSessionsData]);

  const prevTotalCost = useMemo(() => {
    if (!comparisonSessionsData || comparisonSessionsData.length === 0) return 0;
    return comparisonSessionsData.reduce((sum, s) => sum + s.totalCost, 0);
  }, [comparisonSessionsData]);

  const comparisonPeriodLabel = useMemo(() => {
    if (dateFilter === 'all-time') return '';
    const labels: Record<string, string> = {
      'today': 'vs. yesterday',
      'last-7-days': 'vs. prior 7 days',
      'last-30-days': 'vs. prior 30 days',
      'last-90-days': 'vs. prior 90 days',
    };
    if (labels[dateFilter]) return labels[dateFilter];
    return 'vs. prior period';
  }, [dateFilter]);

  function calcComparison(current: number, previous: number): { percent: number; periodLabel: string } | null {
    if (dateFilter === 'all-time') return null;
    if (previous === 0) return current > 0 ? { percent: 100, periodLabel: comparisonPeriodLabel } : null;
    const pct = ((current - previous) / previous) * 100;
    return { percent: pct, periodLabel: comparisonPeriodLabel };
  }

  const isHourlyView = dateFilter === 'today';

  const peakLoad = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return 0;
    const buckets: Record<string, number> = {};
    sessionsData.forEach(s => {
      const key = isHourlyView
        ? `${new Date(s.startTime).getHours()}`
        : new Date(s.startTime).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      buckets[key] = (buckets[key] || 0) + s.kwh;
    });
    return Math.max(...Object.values(buckets), 0);
  }, [sessionsData, isHourlyView]);

  const prevPeakLoad = useMemo(() => {
    if (!comparisonSessionsData || comparisonSessionsData.length === 0) return 0;
    const buckets: Record<string, number> = {};
    comparisonSessionsData.forEach(s => {
      const key = isHourlyView
        ? `${new Date(s.startTime).getHours()}`
        : new Date(s.startTime).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      buckets[key] = (buckets[key] || 0) + s.kwh;
    });
    return Math.max(...Object.values(buckets), 0);
  }, [comparisonSessionsData, isHourlyView]);

  const energyChartData = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return [];
    if (isHourlyView) {
      const hourBuckets: Record<string, number> = {};
      for (let h = 0; h < 24; h++) {
        const label = `${h.toString().padStart(2, '0')}:00`;
        hourBuckets[label] = 0;
      }
      sessionsData.forEach(s => {
        const hour = new Date(s.startTime).getHours();
        const label = `${hour.toString().padStart(2, '0')}:00`;
        hourBuckets[label] += s.kwh;
      });
      return Object.entries(hourBuckets)
        .map(([hour, kwh]) => ({ period: hour, 'Energy (kWh)': parseFloat(kwh.toFixed(1)) }))
        .filter(d => d['Energy (kWh)'] > 0);
    }
    const dayBuckets: Record<string, number> = {};
    sessionsData.forEach(s => {
      const day = new Date(s.startTime).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      if (!dayBuckets[day]) dayBuckets[day] = 0;
      dayBuckets[day] += s.kwh;
    });
    return Object.entries(dayBuckets)
      .map(([period, kwh]) => ({ period, 'Energy (kWh)': parseFloat(kwh.toFixed(1)) }));
  }, [sessionsData, isHourlyView]);

  const savingsChartData = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return [];
    const dayBuckets: Record<string, { actual: number; peak: number }> = {};
    sessionsData.forEach(s => {
      const day = new Date(s.startTime).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      if (!dayBuckets[day]) dayBuckets[day] = { actual: 0, peak: 0 };
      dayBuckets[day].actual += s.totalCost;
      dayBuckets[day].peak += s.totalCost * 1.35;
    });
    return Object.entries(dayBuckets).map(([date, { actual, peak }]) => ({
      date,
      'Actual Cost': Math.round(actual),
      'Peak Cost': Math.round(peak),
    }));
  }, [sessionsData]);

  const gridLoadChartData = useMemo(() => {
    if (!sessionsData || sessionsData.length === 0) return [];
    if (isHourlyView) {
      const hourBuckets: Record<string, number> = {};
      for (let h = 0; h < 24; h++) {
        const label = `${h.toString().padStart(2, '0')}:00`;
        hourBuckets[label] = 0;
      }
      sessionsData.forEach(s => {
        const hour = new Date(s.startTime).getHours();
        const label = `${hour.toString().padStart(2, '0')}:00`;
        hourBuckets[label] += s.kwh;
      });
      const maxKwh = Math.max(...Object.values(hourBuckets), 1);
      return Object.entries(hourBuckets)
        .map(([hour, kwh]) => ({ period: hour, 'Load Factor': parseFloat((kwh / maxKwh).toFixed(2)) }))
        .filter(d => d['Load Factor'] > 0);
    }
    const dayBuckets: Record<string, number> = {};
    sessionsData.forEach(s => {
      const day = new Date(s.startTime).toLocaleDateString('en-IN', { month: 'short', day: 'numeric' });
      if (!dayBuckets[day]) dayBuckets[day] = 0;
      dayBuckets[day] += s.kwh;
    });
    const maxKwh = Math.max(...Object.values(dayBuckets), 1);
    return Object.entries(dayBuckets)
      .map(([period, kwh]) => ({ period, 'Load Factor': parseFloat((kwh / maxKwh).toFixed(2)) }));
  }, [sessionsData, isHourlyView]);

  const isLoading = analyticsLoading || logsLoading;

  const handleSort = useCallback((col: LogSortColumn) => {
    if (sortColumn === col) {
      if (sortDirection === 'asc') {
        setSortDirection('desc');
      } else {
        setSortColumn(null);
        setSortDirection('asc');
      }
    } else {
      setSortColumn(col);
      setSortDirection('asc');
    }
  }, [sortColumn, sortDirection]);

  const filteredLogs = useMemo(() => {
    let list = logsData as DriverComplianceLog[];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(l =>
        (l.vehicle?.licensePlate || '').toLowerCase().includes(q) ||
        (l.user?.name || '').toLowerCase().includes(q)
      );
    }
    if (sortColumn) {
      list = sortLogs(list, sortColumn, sortDirection);
    }
    return list;
  }, [logsData, searchQuery, sortColumn, sortDirection]);

  const totalPages = pagination?.totalPages || 1;
  const paginatedLogs = filteredLogs;

  useEffect(() => { setCurrentPage(1); }, [searchQuery, dateFilter, customRange]);

  return (
    <div className="page-container">
      <header className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Fleet Logs
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            AI recommendation outcomes, charging history and booking responses
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setShowExportMenu(v => !v)}
              data-testid="button-export"
            >
              <DownloadSimple className="w-4 h-4" weight="bold" />
              Export
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowExportMenu(false)} />
                <div className="absolute top-full right-0 mt-2 w-48 z-[1000]">
                  <div className="card-with-corners p-2">
                    <div className="corner-accents" />
                    <button
                      className="action-menu-item"
                      onClick={() => {
                        const exportData = filteredLogs.map(log => ({
                          'Vehicle': log.vehicle?.licensePlate || '—',
                          'Driver Name': log.user?.name || '—',
                          'Station': log.recommendation?.evse ? `EVSE ${log.recommendation.evse.id}` : 'Unknown',
                          'Status': log.complianceStatus,
                          'Reason': log.reason || '—',
                          'Cost (₹)': log.recommendation?.predictedCost || 0,
                          'Potential Loss (₹)': log.complianceStatus === 'non_compliant' ? Math.abs(log.costDifference || 0) : 0,
                          'Date': new Date(log.createdAt).toLocaleString('en-IN')
                        }));
                        exportToCSV(exportData, 'fleet-logs');
                        setShowExportMenu(false);
                      }}
                      data-testid="button-export-csv"
                    >
                      <DownloadSimple className="w-4 h-4" weight="bold" />
                      Export as CSV
                    </button>
                    <button
                      className="action-menu-item"
                      onClick={() => {
                        const exportData = filteredLogs.map(log => ({
                          'Vehicle': log.vehicle?.licensePlate || '—',
                          'Driver Name': log.user?.name || '—',
                          'Station': log.recommendation?.evse ? `EVSE ${log.recommendation.evse.id}` : 'Unknown',
                          'Status': log.complianceStatus,
                          'Reason': log.reason || '—',
                          'Cost (₹)': log.recommendation?.predictedCost || 0,
                          'Potential Loss (₹)': log.complianceStatus === 'non_compliant' ? Math.abs(log.costDifference || 0) : 0,
                          'Date': new Date(log.createdAt).toLocaleString('en-IN')
                        }));
                        exportToExcel(exportData, 'fleet-logs');
                        setShowExportMenu(false);
                      }}
                      data-testid="button-export-excel"
                    >
                      <DownloadSimple className="w-4 h-4" weight="bold" />
                      Export as Excel
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <div className="relative" ref={dateMenuRef}>
            <Button
              variant="outline"
              onClick={() => { setShowDateMenu(v => !v); setShowCalendar(false); }}
              data-testid="button-filter-date"
            >
              <CalendarBlank className="w-4 h-4" weight="duotone" />
              <span className="max-w-[200px] truncate">{getDateButtonLabel(dateFilter, customRange)}</span>
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {(showDateMenu || showCalendar) && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => { setShowDateMenu(false); setShowCalendar(false); }} />
                <div className="absolute top-full right-0 mt-2 z-[1000]">
                  {!showCalendar ? (
                    <div className="card-with-corners p-2 w-48">
                      <div className="corner-accents" />
                      {PRESET_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          className={cn('action-menu-item', dateFilter === opt.value && 'bg-white/10')}
                          onClick={() => {
                            if (opt.value === 'custom') {
                              setShowCalendar(true);
                              setShowDateMenu(false);
                            } else {
                              setDateFilter(opt.value);
                              setCustomRange(undefined);
                              setShowDateMenu(false);
                            }
                          }}
                          data-testid={`option-date-${opt.value}`}
                        >
                          {opt.value === 'custom' && <CalendarBlank className="w-4 h-4 shrink-0" weight="duotone" />}
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  ) : (
                    <div className="card-with-corners p-0 w-auto">
                      <div className="corner-accents" />
                      <div className="px-4 pt-3 pb-2 flex items-center justify-between border-b border-border/30">
                        <span className="text-sm font-semibold font-heading">Select Date Range</span>
                        <button
                          className="text-muted-foreground hover:text-foreground transition-colors p-1"
                          onClick={() => { setShowCalendar(false); setShowDateMenu(false); }}
                          data-testid="button-close-calendar"
                        >
                          <X className="w-4 h-4" weight="bold" />
                        </button>
                      </div>
                      <Calendar
                        mode="range"
                        defaultMonth={customRange?.from}
                        selected={customRange}
                        onSelect={(range: DateRange | undefined) => {
                          setCustomRange(range);
                        }}
                        numberOfMonths={2}
                        disabled={{ after: new Date() }}
                        data-testid="calendar-date-range"
                      />
                      <div className="px-4 pb-3 pt-1 border-t border-border/30 flex items-center justify-between">
                        <span className="text-xs text-muted-foreground">
                          {customRange?.from
                            ? customRange.to
                              ? `${format(customRange.from, 'MMM d')} – ${format(customRange.to, 'MMM d, yyyy')}`
                              : `${format(customRange.from, 'MMM d, yyyy')} – select end date`
                            : 'Click to select start date'}
                        </span>
                        <div className="flex gap-2">
                          <Button
                            variant="outline"
                            size="sm"
                            onClick={() => {
                              setCustomRange(undefined);
                              setDateFilter('last-30-days');
                              setShowCalendar(false);
                              setShowDateMenu(false);
                            }}
                            data-testid="button-clear-range"
                          >
                            Clear
                          </Button>
                          <Button
                            size="sm"
                            disabled={!customRange?.from}
                            onClick={() => {
                              if (customRange?.from) {
                                setDateFilter('custom');
                                setShowCalendar(false);
                                setShowDateMenu(false);
                              }
                            }}
                            data-testid="button-apply-range"
                          >
                            Apply
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <SummaryStatCard
          label="Total Energy"
          value={totalEnergy > 0 ? totalEnergy.toLocaleString(undefined, { maximumFractionDigits: 0 }) : '—'}
          suffix="kWh"
          icon={<Lightning weight="duotone" className="w-5 h-5" />}
          onClick={() => setChartModal('energy')}
          comparison={calcComparison(totalEnergy, prevTotalEnergy)}
          testId="card-total-energy"
        />
        <SummaryStatCard
          label="Avg. Efficiency"
          value={avgEfficiency.toFixed(1)}
          suffix="km/kWh"
          icon={<Gauge weight="duotone" className="w-5 h-5" />}
          onClick={() => setChartModal('efficiency')}
          comparison={calcComparison(avgEfficiency, prevAvgEfficiency)}
          testId="card-avg-efficiency"
        />
        <SummaryStatCard
          label="Total Cost"
          value={totalCost > 0 ? `₹${totalCost.toLocaleString(undefined, { maximumFractionDigits: 0 })}` : '—'}
          icon={<CurrencyInr weight="duotone" className="w-5 h-5" />}
          onClick={() => setChartModal('savings')}
          comparison={calcComparison(totalCost, prevTotalCost)}
          testId="card-avg-savings"
        />
        <SummaryStatCard
          label="Grid Load Factor"
          value={gridLoadChartData.length > 0 ? (Math.max(...gridLoadChartData.map(d => d['Load Factor']))).toFixed(2) : '—'}
          icon={<ChartBar weight="duotone" className="w-5 h-5" />}
          onClick={() => setChartModal('grid')}
          comparison={calcComparison(peakLoad, prevPeakLoad)}
          testId="card-grid-load"
        />
      </div>

      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="tab-group">
          <button
            className={cn("tab-button", activeTab === "charging" && "active")}
            onClick={() => { setActiveTab("charging"); setSearchQuery(''); setCurrentPage(1); }}
            data-testid="tab-charging"
          >
            Charging
          </button>
          <button
            className={cn("tab-button", activeTab === "maintenance" && "active")}
            onClick={() => { setActiveTab("maintenance"); setSearchQuery(''); setCurrentPage(1); }}
            data-testid="tab-maintenance"
          >
            Maintenance
          </button>
        </div>

        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder={activeTab === 'charging' ? 'Search charging logs...' : 'Search maintenance logs...'}
            className="search-input w-full h-10 text-sm"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            data-testid="input-search-logs"
          />
        </div>
      </div>

      {activeTab === 'charging' ? (
        <>
          <Card className="rounded-lg overflow-hidden mb-8">
            {isLoading ? (
              <div className="p-16 text-center">
                <SpinnerGap className="w-10 h-10 mx-auto mb-4 text-muted-foreground animate-spin" weight="duotone" />
                <p className="text-sm text-muted-foreground">Loading logs…</p>
              </div>
            ) : filteredLogs.length === 0 ? (
              <div className="p-16 text-center">
                <PhFileText className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" weight="duotone" />
                <h3 className="text-lg font-bold mb-2">No Logs Found</h3>
                <p className="text-sm text-muted-foreground">
                  {searchQuery
                    ? `No logs match "${searchQuery}"`
                    : 'No logs available for the selected filters'}
                </p>
              </div>
            ) : (
              <>
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-border/50">
                        <LogSortableHeader label="Vehicle" column="vehicle" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Driver" column="driver" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Station" column="station" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Driver Response" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Energy (kWh)" column="energy" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Cost" column="cost" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Potential Loss" column="potential" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                        <LogSortableHeader label="Date & Time" column="date" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      </tr>
                    </thead>
                    <tbody>
                      {paginatedLogs.map(log => (
                        <LogTableRow key={log.id} log={log} />
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="p-4 border-t border-border/50">
                  <div className="flex items-center justify-between text-xs text-muted-foreground">
                    <span>
                      Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, pagination?.total || 0)} of {pagination?.total || 0} logs
                    </span>
                  </div>
                </div>
              </>
            )}
          </Card>

          {totalPages > 1 && (
            <VehiclePagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      ) : (
        <Card className="rounded-lg overflow-hidden mb-8">
          <div className="p-16 text-center">
            <Wrench className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" weight="duotone" />
            <h3 className="text-lg font-bold mb-2">Maintenance Logs</h3>
            <p className="text-sm text-muted-foreground">
              No maintenance logs available yet
            </p>
          </div>
        </Card>
      )}

      <Dialog open={chartModal === 'energy'} onOpenChange={open => !open && setChartModal(null)}>
        <DialogContent className="max-w-5xl p-8" data-testid="modal-energy-chart">
          <DialogHeader>
            <DialogTitle className="font-heading">Energy Consumption</DialogTitle>
            <DialogDescription className="mt-2">Charging energy usage {isHourlyView ? 'by time of day' : 'by day'} ({getDateButtonLabel(dateFilter, customRange)})</DialogDescription>
          </DialogHeader>
          {energyChartData.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-16 top-7 w-8 h-8 bg-muted text-muted-foreground hover:text-foreground"
              data-testid="button-download-energy"
              onClick={() => exportToCSV(energyChartData, `energy-consumption-${getDateButtonLabel(dateFilter, customRange)}`)}
            >
              <DownloadSimple weight="bold" className="w-4 h-4" />
              <span className="sr-only">Download</span>
            </Button>
          )}
          <div className="h-[400px] mt-4">
            {energyChartData.length > 0 ? (
              <BarChart
                className="h-full"
                data={energyChartData}
                index="period"
                categories={['Energy (kWh)']}
                colors={['emerald']}
                valueFormatter={(v) => `${v} kWh`}
                showAnimation={true}
                customTooltip={createChartTooltip((v) => `${v} kWh`, ['emerald'])}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No energy data available for this period
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={chartModal === 'efficiency'} onOpenChange={open => !open && setChartModal(null)}>
        <DialogContent className="max-w-5xl p-8" data-testid="modal-efficiency-chart">
          <DialogHeader>
            <DialogTitle className="font-heading">Efficiency by Manufacturer</DialogTitle>
            <DialogDescription className="mt-2">Average km/kWh across vehicle manufacturers in your fleet ({getDateButtonLabel(dateFilter, customRange)})</DialogDescription>
          </DialogHeader>
          {efficiencyByMake.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-16 top-7 w-8 h-8 bg-muted text-muted-foreground hover:text-foreground"
              data-testid="button-download-efficiency"
              onClick={() => exportToCSV(efficiencyByMake, 'efficiency-by-manufacturer')}
            >
              <DownloadSimple weight="bold" className="w-4 h-4" />
              <span className="sr-only">Download</span>
            </Button>
          )}
          <div className="h-[400px] mt-4">
            {efficiencyByMake.length > 0 ? (
              <BarChart
                className="h-full"
                data={efficiencyByMake}
                index="make"
                categories={['Avg. Efficiency']}
                colors={['cyan']}
                yAxisWidth={100}
                valueFormatter={(v) => `${v} km/kWh`}
                showAnimation={true}
                customTooltip={createChartTooltip((v) => `${v} km/kWh`, ['cyan'])}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No vehicle data available
              </div>
            )}
          </div>
          {efficiencyByMake.length > 0 && (
            <div className="mt-4 grid grid-cols-2 sm:grid-cols-3 gap-3">
              {efficiencyByMake.map(item => (
                <div key={item.make} className="p-3 rounded-lg bg-muted/30 border border-border/30">
                  <div className="text-sm text-muted-foreground font-heading uppercase tracking-wider">{item.make}</div>
                  <div className="text-lg font-bold font-display tabular-nums mt-1">{item['Avg. Efficiency']} <span className="text-sm text-muted-foreground font-heading font-normal">km/kWh</span></div>
                  <div className="text-sm text-muted-foreground mt-0.5">{item.vehicles} vehicle{item.vehicles !== 1 ? 's' : ''}</div>
                </div>
              ))}
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog open={chartModal === 'savings'} onOpenChange={open => !open && setChartModal(null)}>
        <DialogContent className="max-w-5xl p-8" data-testid="modal-savings-chart">
          <DialogHeader>
            <DialogTitle className="font-heading">Cost Savings Analysis</DialogTitle>
            <DialogDescription className="mt-2">Actual vs peak pricing comparison ({getDateButtonLabel(dateFilter, customRange)})</DialogDescription>
          </DialogHeader>
          {savingsChartData.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-16 top-7 w-8 h-8 bg-muted text-muted-foreground hover:text-foreground"
              data-testid="button-download-savings"
              onClick={() => exportToCSV(savingsChartData, `cost-savings-${getDateButtonLabel(dateFilter, customRange)}`)}
            >
              <DownloadSimple weight="bold" className="w-4 h-4" />
              <span className="sr-only">Download</span>
            </Button>
          )}
          <div className="h-[400px] mt-4">
            {savingsChartData.length > 0 ? (
              <AreaChart
                className="h-full"
                data={savingsChartData}
                index="date"
                categories={['Actual Cost', 'Peak Cost']}
                colors={['emerald', 'slate']}
                curveType="natural"
                valueFormatter={(v) => `₹${v.toLocaleString()}`}
                showLegend={true}
                showAnimation={true}
                customTooltip={createChartTooltip((v) => `₹${v.toLocaleString()}`, ['emerald', 'slate'])}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No cost data available for this period
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>

      <Dialog open={chartModal === 'grid'} onOpenChange={open => !open && setChartModal(null)}>
        <DialogContent className="max-w-5xl p-8" data-testid="modal-grid-chart">
          <DialogHeader>
            <DialogTitle className="font-heading">Grid Load Distribution</DialogTitle>
            <DialogDescription className="mt-2">Charging load factor {isHourlyView ? 'by time of day' : 'by day'} ({getDateButtonLabel(dateFilter, customRange)})</DialogDescription>
          </DialogHeader>
          {gridLoadChartData.length > 0 && (
            <Button
              variant="outline"
              size="icon"
              className="absolute right-16 top-7 w-8 h-8 bg-muted text-muted-foreground hover:text-foreground"
              data-testid="button-download-grid"
              onClick={() => exportToCSV(gridLoadChartData, `grid-load-${getDateButtonLabel(dateFilter, customRange)}`)}
            >
              <DownloadSimple weight="bold" className="w-4 h-4" />
              <span className="sr-only">Download</span>
            </Button>
          )}
          <div className="h-[400px] mt-4">
            {gridLoadChartData.length > 0 ? (
              <AreaChart
                className="h-full"
                data={gridLoadChartData}
                index="period"
                categories={['Load Factor']}
                colors={['teal']}
                curveType="natural"
                valueFormatter={(v) => v.toFixed(2)}
                showAnimation={true}
                customTooltip={createChartTooltip((v) => v.toFixed(2), ['teal'])}
              />
            ) : (
              <div className="flex items-center justify-center h-full text-sm text-muted-foreground">
                No grid data available for this period
              </div>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
