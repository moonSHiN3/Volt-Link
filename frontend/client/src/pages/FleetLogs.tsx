import { useState, useMemo, useEffect, useCallback } from 'react';
import { Search, Calendar } from 'lucide-react';
import {
  DownloadSimple,
  CaretDown,
  Info as PhInfo,
  FileText as PhFileText,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowsDownUp as PhArrowsDownUp,
  SpinnerGap,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from '@/components/ui/tooltip';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { cn } from '@/lib/utils';
import { usePageEnter } from '@/hooks/usePageEnter';
import { exportToCSV, exportToExcel } from '@/utils/export';
import { useFleetAnalytics, useFleetComplianceLogs } from '@/hooks/useApi';
import type { DriverComplianceLog } from '@/shared/types';

type DateRangeFilter = 'last-7-days' | 'last-30-days' | 'last-90-days' | 'all-time';
type LogSortColumn = 'vehicleId' | 'driver' | 'station' | 'status' | 'energy' | 'cost' | 'potential' | 'date';
type SortDirection = 'asc' | 'desc';

const ITEMS_PER_PAGE = 20;

const DATE_LABELS: Record<DateRangeFilter, string> = {
  'last-7-days': 'Last 7 days',
  'last-30-days': 'Last 30 days',
  'last-90-days': 'Last 90 days',
  'all-time': 'All time',
};

function SummaryStatCard({ label, value }: { label: string; value: string }) {
  return (
    <div className="card-with-corners p-6">
      <div className="corner-accents" />
      <div className="text-xs text-muted-foreground uppercase tracking-wide mb-2 font-heading">{label}</div>
      <div className="text-3xl font-bold font-display tabular-nums">{value}</div>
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
    case 'vehicleId': return log.vehicleId || log.vehicle?.id || '';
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
        <span className="font-semibold text-sm" data-testid={`text-vehicle-id-${log.id}`}>
          {log.vehicleId || log.vehicle?.id || '—'}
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

export default function FleetLogs() {
  usePageEnter();
  const [searchQuery, setSearchQuery] = useState('');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('last-30-days');
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<LogSortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);

  const fleetId = 'FLEET001';

  const { data: analytics, isLoading: analyticsLoading } = useFleetAnalytics(fleetId);
  const dateParams = useMemo(() => {
    if (dateFilter === 'all-time') return { startDate: undefined, endDate: undefined };
    const now = new Date();
    const ranges: Record<string, number> = {
      'last-7-days': 7,
      'last-30-days': 30,
      'last-90-days': 90,
    };
    const days = ranges[dateFilter] || 30;
    const cutoff = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
    return {
      startDate: cutoff.toISOString(),
      endDate: now.toISOString()
    };
  }, [dateFilter]);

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
        (l.vehicleId || '').toLowerCase().includes(q) ||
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

  useEffect(() => { setCurrentPage(1); }, [searchQuery, dateFilter]);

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
                          'Vehicle ID': log.vehicleId || log.vehicle?.id || '—',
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
                          'Vehicle ID': log.vehicleId || log.vehicle?.id || '—',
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

          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setShowDateMenu(v => !v)}
              data-testid="button-filter-date"
            >
              <Calendar className="w-4 h-4" />
              {DATE_LABELS[dateFilter]}
              <CaretDown className="w-3.5 h-3.5" weight="bold" />
            </Button>
            {showDateMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowDateMenu(false)} />
                <div className="absolute top-full right-0 mt-2 w-48 z-[1000]">
                  <div className="card-with-corners p-2">
                    <div className="corner-accents" />
                    {(['last-7-days', 'last-30-days', 'last-90-days', 'all-time'] as DateRangeFilter[]).map(r => (
                      <button
                        key={r}
                        className={cn('action-menu-item', dateFilter === r && 'bg-white/10')}
                        onClick={() => { setDateFilter(r); setShowDateMenu(false); }}
                        data-testid={`option-date-${r}`}
                      >
                        {DATE_LABELS[r]}
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <SummaryStatCard
          label="Total Energy (kWh)"
          value={(analytics?.totalEnergyKwh || 0).toLocaleString()}
        />
        <SummaryStatCard
          label="Active Vehicles"
          value={(analytics?.activeVehicles || 0).toString()}
        />
        <SummaryStatCard
          label="Avg. Cost Savings"
          value={`${(analytics?.costSavingsVsPeak || 0).toFixed(1)}%`}
        />
        <SummaryStatCard
          label="Grid Load Factor"
          value={(analytics?.gridLoadFactor || 0).toFixed(2)}
        />
      </div>

      <div className="flex items-center justify-end mb-6">
        <div className="relative w-64">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="Search logs..."
            className="search-input w-full h-10 text-sm"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            data-testid="input-search-logs"
          />
        </div>
      </div>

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
                    <LogSortableHeader label="Vehicle ID" column="vehicleId" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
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
    </div>
  );
}
