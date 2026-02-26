import { useState, useMemo, useEffect, useRef } from 'react';
import {
  Download,
  RefreshCw,
  Search,
  ChevronDown,
  Calendar,
  Info,
  FileText,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { mockChargingLogs, filterLogs, calculateStats, type ChargingLog } from '@/shared/mock-data-logs';
import { exportToCSV, exportToExcel } from '@/utils/export';

type StatusFilter = 'all' | 'accepted' | 'pending' | 'declined';
type DateRangeFilter = 'last-7-days' | 'last-30-days' | 'last-90-days' | 'all-time';

const ITEMS_PER_PAGE = 20;

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'All Statuses',
  accepted: 'Accepted',
  pending: 'Pending',
  declined: 'Declined',
};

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
      <div className="text-xs text-muted-foreground uppercase tracking-wide mb-2">{label}</div>
      <div className="text-3xl font-black font-mono">{value}</div>
    </div>
  );
}

function StatusBadge({ status }: { status: ChargingLog['status'] }) {
  const styles: Record<ChargingLog['status'], string> = {
    accepted: 'bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30',
    pending: 'bg-volt-warning/15 text-volt-warning border-volt-warning/30',
    declined: 'bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/30',
  };
  const labels: Record<ChargingLog['status'], string> = {
    accepted: 'Accepted',
    pending: 'Pending',
    declined: 'Declined',
  };
  return (
    <span className={cn(
      'inline-flex px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide border',
      styles[status]
    )}>
      {labels[status]}
    </span>
  );
}

function LogTableRow({ log }: { log: ChargingLog }) {
  const [showTooltip, setShowTooltip] = useState(false);
  const [tooltipPos, setTooltipPos] = useState({ top: 0, left: 0 });
  const iconRef = useRef<HTMLDivElement>(null);

  const handleMouseEnter = () => {
    if (iconRef.current) {
      const rect = iconRef.current.getBoundingClientRect();
      setTooltipPos({
        top: rect.top - 8,
        left: rect.left + rect.width / 2,
      });
    }
    setShowTooltip(true);
  };

  return (
    <tr
      className="border-b border-border/20 hover:bg-muted/20 transition-colors"
      data-testid={`row-log-${log.id}`}
    >
      <td className="p-4">
        <span className="font-semibold font-mono text-sm" data-testid={`text-vehicle-id-${log.id}`}>
          {log.vehicleId}
        </span>
      </td>

      <td className="p-4">
        <span className="text-sm">{log.driver.name}</span>
      </td>

      <td className="p-4">
        <span className="text-sm">{log.station}</span>
      </td>

      <td className="p-4">
        <div className="flex items-center gap-2">
          <StatusBadge status={log.status} />
          {log.status === 'declined' && log.declineReason && (
            <div className="relative">
              <div
                ref={iconRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={() => setShowTooltip(false)}
                className="cursor-help flex-shrink-0"
                data-testid={`icon-decline-info-${log.id}`}
              >
                <Info className="w-4 h-4 text-volt-warning-red" />
              </div>
              {showTooltip && (
                <div
                  className="fixed z-[10000] -translate-x-1/2 -translate-y-full"
                  style={{ top: tooltipPos.top, left: tooltipPos.left }}
                >
                  <div className="card-with-corners p-4 w-64 shadow-xl">
                    <div className="corner-accents" />
                    <h4 className="text-xs font-bold uppercase tracking-wide text-volt-warning-red mb-2">
                      Decline Reason
                    </h4>
                    <p className="text-sm text-foreground mb-2">{log.declineReason}</p>
                    {log.declinedAt && (
                      <p className="text-xs text-muted-foreground">Declined {log.declinedAt}</p>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </td>

      <td className="p-4 text-right">
        <span className="font-semibold font-mono tabular-nums text-sm">
          {log.energy > 0 ? log.energy.toFixed(1) : '—'}
        </span>
      </td>

      <td className="p-4 text-right">
        <span className="font-semibold font-mono tabular-nums text-sm">
          {log.cost > 0 ? `₹${log.cost.toFixed(2)}` : (
            <span className="text-muted-foreground">—</span>
          )}
        </span>
      </td>

      <td className="p-4 text-right">
        {log.status === 'declined' && log.potentialLoss ? (
          <span className="font-semibold font-mono tabular-nums text-sm text-volt-warning-red">
            ₹{log.potentialLoss.toFixed(2)}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        )}
      </td>

      <td className="p-4 text-right">
        <span className="text-xs text-muted-foreground font-mono tabular-nums">
          {new Date(log.timestamp).toLocaleString('en-IN', {
            month: 'short', day: 'numeric', year: 'numeric',
            hour: '2-digit', minute: '2-digit',
          })}
        </span>
      </td>
    </tr>
  );
}

function Pagination({
  currentPage,
  totalPages,
  onPageChange,
}: {
  currentPage: number;
  totalPages: number;
  onPageChange: (page: number) => void;
}) {
  const pages = Array.from({ length: Math.min(totalPages, 7) }, (_, i) => {
    if (totalPages <= 7) return i + 1;
    if (currentPage <= 4) return i + 1;
    if (currentPage >= totalPages - 3) return totalPages - 6 + i;
    return currentPage - 3 + i;
  });

  return (
    <div className="flex items-center justify-between gap-2">
      <span className="text-xs text-muted-foreground">
        Page {currentPage} of {totalPages}
      </span>
      <div className="flex items-center gap-1">
        <button
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage === 1}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          data-testid="button-pagination-prev"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
        {pages.map(page => (
          <button
            key={page}
            onClick={() => onPageChange(page)}
            className={cn(
              'min-w-[2rem] h-8 px-2 rounded-md text-xs font-semibold transition-colors',
              page === currentPage
                ? 'bg-eco-green-500 text-background'
                : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
            )}
            data-testid={`button-pagination-${page}`}
          >
            {page}
          </button>
        ))}
        <button
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage === totalPages}
          className="p-1.5 rounded-md text-muted-foreground hover:text-foreground hover:bg-muted/50 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
          data-testid="button-pagination-next"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      </div>
    </div>
  );
}

export default function FleetLogs() {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('last-30-days');
  const [currentPage, setCurrentPage] = useState(1);
  const [isLoading, setIsLoading] = useState(false);
  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showDateMenu, setShowDateMenu] = useState(false);

  const filteredLogs = useMemo(() =>
    filterLogs(mockChargingLogs, {
      search: searchQuery,
      status: statusFilter,
      dateRange: dateFilter,
    }),
    [searchQuery, statusFilter, dateFilter]
  );

  const stats = useMemo(() => calculateStats(filteredLogs), [filteredLogs]);

  const totalPages = Math.max(1, Math.ceil(filteredLogs.length / ITEMS_PER_PAGE));
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter, dateFilter]);

  const handleRefresh = async () => {
    setIsLoading(true);
    await new Promise(resolve => setTimeout(resolve, 800));
    setIsLoading(false);
  };

  return (
    <div className="page-container">
      <header className="flex items-center justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-black tracking-tight" data-testid="text-page-title">
            Fleet Logs
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            AI recommendation outcomes, charging history and booking responses
          </p>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative">
            <button
              className="btn-secondary"
              onClick={() => setShowExportMenu(v => !v)}
              data-testid="button-export"
            >
              <Download className="w-4 h-4" />
              Export
              <ChevronDown className="w-3.5 h-3.5" />
            </button>
            {showExportMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowExportMenu(false)} />
                <div className="absolute top-full right-0 mt-2 w-48 z-[1000]">
                  <div className="card-with-corners p-2">
                    <div className="corner-accents" />
                    <button
                      className="action-menu-item"
                      onClick={() => { exportToCSV(filteredLogs, 'fleet-logs'); setShowExportMenu(false); }}
                      data-testid="button-export-csv"
                    >
                      <Download className="w-4 h-4" />
                      Export as CSV
                    </button>
                    <button
                      className="action-menu-item"
                      onClick={() => { exportToExcel(filteredLogs, 'fleet-logs'); setShowExportMenu(false); }}
                      data-testid="button-export-excel"
                    >
                      <Download className="w-4 h-4" />
                      Export as Excel
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>

          <button
            className="btn-primary"
            onClick={handleRefresh}
            disabled={isLoading}
            data-testid="button-refresh"
          >
            <RefreshCw className={cn('w-4 h-4', isLoading && 'animate-spin')} />
            Refresh
          </button>
        </div>
      </header>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="Search vehicle, driver or station…"
            className="search-input w-full pl-9"
            value={searchQuery}
            onChange={e => setSearchQuery(e.target.value)}
            data-testid="input-search-logs"
          />
        </div>

        <div className="relative">
          <button
            className="w-full search-input text-left flex items-center justify-between"
            onClick={() => setShowStatusMenu(v => !v)}
            data-testid="button-filter-status"
          >
            <span className="text-sm">{STATUS_LABELS[statusFilter]}</span>
            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
          {showStatusMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowStatusMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                <div className="card-with-corners p-2">
                  <div className="corner-accents" />
                  {(['all', 'accepted', 'pending', 'declined'] as StatusFilter[]).map(s => (
                    <button
                      key={s}
                      className={cn('action-menu-item', statusFilter === s && 'bg-white/10')}
                      onClick={() => { setStatusFilter(s); setShowStatusMenu(false); }}
                      data-testid={`option-status-${s}`}
                    >
                      {STATUS_LABELS[s]}
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>

        <div className="relative">
          <button
            className="w-full search-input text-left flex items-center justify-between"
            onClick={() => setShowDateMenu(v => !v)}
            data-testid="button-filter-date"
          >
            <span className="text-sm flex items-center gap-2">
              <Calendar className="w-4 h-4 text-muted-foreground shrink-0" />
              {DATE_LABELS[dateFilter]}
            </span>
            <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
          </button>
          {showDateMenu && (
            <>
              <div className="fixed inset-0 z-[999]" onClick={() => setShowDateMenu(false)} />
              <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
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

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <SummaryStatCard
          label="Total Energy (kWh)"
          value={stats.totalEnergy.toLocaleString()}
        />
        <SummaryStatCard
          label="Active Vehicles"
          value={stats.activeVehicles.toString()}
        />
        <SummaryStatCard
          label="Avg. Cost Savings"
          value={`${stats.avgCostSavings.toFixed(1)}%`}
        />
        <SummaryStatCard
          label="Grid Load Factor"
          value={stats.gridLoadFactor.toFixed(2)}
        />
      </div>

      <div className="card-with-corners overflow-hidden">
        <div className="corner-accents" />

        {isLoading ? (
          <div className="p-16 text-center">
            <RefreshCw className="w-10 h-10 mx-auto mb-4 text-muted-foreground animate-spin" />
            <p className="text-sm text-muted-foreground">Loading logs…</p>
          </div>
        ) : filteredLogs.length === 0 ? (
          <div className="p-16 text-center">
            <FileText className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-40" />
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
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="text-left p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Vehicle ID
                    </th>
                    <th className="text-left p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Driver
                    </th>
                    <th className="text-left p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Station
                    </th>
                    <th className="text-left p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Driver Response
                    </th>
                    <th className="text-right p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Energy (kWh)
                    </th>
                    <th className="text-right p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Cost
                    </th>
                    <th className="text-right p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Potential Loss
                    </th>
                    <th className="text-right p-4 text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                      Date &amp; Time
                    </th>
                  </tr>
                </thead>
                <tbody>
                  {paginatedLogs.map(log => (
                    <LogTableRow key={log.id} log={log} />
                  ))}
                </tbody>
              </table>
            </div>

            <div className="p-4 border-t border-border/40">
              <div className="flex items-center justify-between text-xs text-muted-foreground mb-3">
                <span>
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, filteredLogs.length)} of {filteredLogs.length} logs
                </span>
              </div>
              {totalPages > 1 && (
                <Pagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
