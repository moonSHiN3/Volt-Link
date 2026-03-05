import { useState, useMemo, useEffect, useRef } from 'react';
import { Search, Calendar } from 'lucide-react';
import {
  DownloadSimple,
  ArrowsClockwise,
  CaretDown,
  Info as PhInfo,
  FileText as PhFileText,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { cn } from '@/lib/utils';
import { usePageEnter } from '@/hooks/usePageEnter';
import { exportToCSV, exportToExcel } from '@/utils/export';
import { useFleetAnalytics, useFleetComplianceLogs } from '@/hooks/useApi';
import type { DriverComplianceLog } from '@/shared/types';

type StatusFilter = 'all' | 'compliant' | 'non_compliant' | 'pending';
type DateRangeFilter = 'last-7-days' | 'last-30-days' | 'last-90-days' | 'all-time';

const ITEMS_PER_PAGE = 20;

const STATUS_LABELS: Record<StatusFilter, string> = {
  all: 'All Statuses',
  compliant: 'Accepted',
  pending: 'Pending',
  non_compliant: 'Declined',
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
      'inline-flex px-2 py-0.5 rounded-full text-micro font-semibold uppercase tracking-wide border',
      styles[status]
    )}>
      {labels[status]}
    </span>
  );
}

function LogTableRow({ log }: { log: DriverComplianceLog }) {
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

  const stationName = log.recommendation?.evse ? `EVSE ${log.recommendation.evse.id}` : 'Unknown';
  const energy = 0; // Backend handles total energy via Analytics now, no individual session kWh here in Compliance Logs yet
  const cost = log.recommendation?.predictedCost || 0;

  // Inverse logic for the UI view (we show potential loss if non-compliant)
  const potentialLoss = log.complianceStatus === 'non_compliant' ? Math.abs(log.costDifference || 0) : 0;

  return (
    <tr
      className="border-b border-border/20 hover:bg-muted/20 transition-colors"
      data-testid={`row-log-${log.id}`}
    >
      <td className="p-4">
        <span className="font-semibold font-display tabular-nums text-sm" data-testid={`text-vehicle-id-${log.id}`}>
          {log.vehicleId || log.vehicle?.id || '—'}
        </span>
      </td>

      <td className="p-4">
        <span className="text-sm">{log.user?.name || '—'}</span>
      </td>

      <td className="p-4">
        <span className="text-sm">{stationName}</span>
      </td>

      <td className="p-4">
        <div className="flex items-center gap-2">
          <StatusBadge status={log.complianceStatus} />
          {log.complianceStatus === 'non_compliant' && log.reason && (
            <div className="relative">
              <div
                ref={iconRef}
                onMouseEnter={handleMouseEnter}
                onMouseLeave={() => setShowTooltip(false)}
                className="cursor-help flex-shrink-0"
                data-testid={`icon-decline-info-${log.id}`}
              >
                <PhInfo className="w-4 h-4 text-volt-warning-red" weight="duotone" />
              </div>
              {showTooltip && (
                <div
                  className="fixed z-[10000] -translate-x-1/2 -translate-y-full"
                  style={{ top: tooltipPos.top, left: tooltipPos.left }}
                >
                  <div className="rounded-xl overflow-hidden bg-[#152128]/90 backdrop-blur-[20px] border border-[#243038] shadow-xl w-64">
                    <div className="px-4 pt-3 pb-3">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-[#ff4444] mb-2 font-display">
                        Decline Reason
                      </h4>
                      <p className="text-sm text-[#F2F5F7] mb-2">{log.reason}</p>
                      <p className="text-xs text-[#7A8D9A] font-display tabular-nums">{new Date(log.createdAt).toLocaleString()}</p>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>
      </td>

      <td className="p-4">
        <span className="font-semibold font-display tabular-nums tabular-nums text-sm">
          {energy > 0 ? energy.toFixed(1) : '—'}
        </span>
      </td>

      <td className="p-4">
        <span className="font-semibold font-display tabular-nums tabular-nums text-sm">
          {cost > 0 ? `₹${cost.toFixed(2)}` : (
            <span className="text-muted-foreground">—</span>
          )}
        </span>
      </td>

      <td className="p-4">
        {potentialLoss > 0 ? (
          <span className="font-semibold font-display tabular-nums tabular-nums text-sm text-volt-warning-red">
            ₹{potentialLoss.toFixed(2)}
          </span>
        ) : (
          <span className="text-muted-foreground text-sm">—</span>
        )}
      </td>

      <td className="p-4">
        <span className="text-xs text-muted-foreground font-display tabular-nums tabular-nums">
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
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [dateFilter, setDateFilter] = useState<DateRangeFilter>('last-30-days');
  const [currentPage, setCurrentPage] = useState(1);

  const [showExportMenu, setShowExportMenu] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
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

  const { data: response, isLoading: logsLoading, refetch } = useFleetComplianceLogs(
    fleetId,
    currentPage,
    ITEMS_PER_PAGE,
    statusFilter === 'all' ? undefined : statusFilter,
    dateParams.startDate,
    dateParams.endDate
  );

  const logsData = response?.data || [];
  const pagination = response?.pagination;

  const isLoading = analyticsLoading || logsLoading;

  const filteredLogs = useMemo(() => {
    let list = logsData as DriverComplianceLog[];
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      list = list.filter(l =>
        (l.vehicleId || '').toLowerCase().includes(q) ||
        (l.user?.name || '').toLowerCase().includes(q)
      );
    }
    return list;
  }, [logsData, searchQuery]);

  const totalPages = pagination?.totalPages || 1;
  const paginatedLogs = filteredLogs; // Server already paginates, we just apply local quick filters on the current page for instant UX or trigger refetch if we wanted full backend search.

  useEffect(() => { setCurrentPage(1); }, [searchQuery, statusFilter, dateFilter]);

  const handleRefresh = async () => {
    await refetch();
  };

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

          <Button
            onClick={handleRefresh}
            disabled={isLoading}
            data-testid="button-refresh"
          >
            <ArrowsClockwise className={cn('w-4 h-4', isLoading && 'animate-spin')} weight="bold" />
            Refresh
          </Button>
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
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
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
            <CaretDown className="w-4 h-4 text-muted-foreground shrink-0" weight="bold" />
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

      <div className="card-with-corners overflow-hidden">
        <div className="corner-accents" />

        {isLoading ? (
          <div className="p-16 text-center">
            <ArrowsClockwise className="w-10 h-10 mx-auto mb-4 text-muted-foreground animate-spin" weight="duotone" />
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
              <table className="w-full">
                <thead>
                  <tr className="border-b border-border/40">
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Vehicle ID
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Driver
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Station
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Driver Response
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Energy (kWh)
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Cost
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
                      Potential Loss
                    </th>
                    <th className="text-left p-4 text-micro font-semibold uppercase tracking-wider text-muted-foreground">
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
              <div className="flex items-center justify-between text-xs text-muted-foreground">
                <span>
                  Showing {(currentPage - 1) * ITEMS_PER_PAGE + 1}–{Math.min(currentPage * ITEMS_PER_PAGE, pagination?.total || 0)} of {pagination?.total || 0} logs
                </span>
              </div>
            </div>
          </>
        )}
      </div>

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
