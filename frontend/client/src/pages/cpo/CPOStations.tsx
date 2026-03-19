import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { usePageEnter } from '@/hooks/usePageEnter';
import { useLocation } from 'wouter';
import { LayoutGrid, List } from 'lucide-react';
import {
  Buildings,
  UploadSimple,
  DownloadSimple,
  X,
  FileText as PhFileText,
  MapPin,
  Lightning,
  Faders as PhFaders,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowsDownUp as PhArrowsDownUp,
  Plug,
  Star,
  Check as PhCheck,
  MagnifyingGlass,
  SpinnerGap as PhSpinner,
  WarningCircle as PhWarning,
  Trash as PhTrash,
  CheckCircle as PhCheckCircle,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { cn } from '@/lib/utils';
import { useChargingStations } from '@/hooks/useApi';
import type { ChargingStation, CPOStation } from '@/shared/types';

type ViewMode = 'grid' | 'list';

const ITEMS_PER_PAGE = 20;

const statusBadgeConfig: Record<string, { label: string; className: string }> = {
  online: { label: 'Online', className: 'bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20' },
  offline: { label: 'Offline', className: 'bg-red-500/10 text-red-500 border-red-500/25' },
  maintenance: { label: 'Maintenance', className: 'bg-volt-warning/15 text-volt-warning border-volt-warning/20' },
};

type RatingTier = 'excellent' | 'good' | 'poor';

interface StationFilters {
  statuses: string[];
  cities: string[];
  types: string[];
  ratingTiers: RatingTier[];
}

const DEFAULT_STATION_FILTERS: StationFilters = {
  statuses: [],
  cities: [],
  types: [],
  ratingTiers: [],
};

function hasActiveStationFiltersCheck(filters: StationFilters): boolean {
  return filters.statuses.length > 0 || filters.cities.length > 0 || filters.types.length > 0 || filters.ratingTiers.length > 0;
}

function getStationRatingTier(rating: number): RatingTier {
  if (rating >= 4.0) return 'excellent';
  if (rating >= 3.0) return 'good';
  return 'poor';
}

function applyStationFilters(stations: CPOStation[], filters: StationFilters, search: string): CPOStation[] {
  let result = stations;
  if (search.trim()) {
    const q = search.toLowerCase();
    result = result.filter(s => s.name.toLowerCase().includes(q) || s.location.city.toLowerCase().includes(q) || s.location.address.toLowerCase().includes(q));
  }
  if (filters.statuses.length > 0) result = result.filter(s => filters.statuses.includes(s.status));
  if (filters.cities.length > 0) result = result.filter(s => filters.cities.includes(s.location.city));
  if (filters.types.length > 0) result = result.filter(s => filters.types.includes(s.type));
  if (filters.ratingTiers.length > 0) result = result.filter(s => filters.ratingTiers.includes(getStationRatingTier(parseFloat(s.rating))));
  return result;
}

function getStationFilterPills(filters: StationFilters) {
  const pills: { key: string; label: string; field: keyof StationFilters; value: string }[] = [];
  const statusLabels: Record<string, string> = { online: 'Online', offline: 'Offline', maintenance: 'Maintenance' };
  filters.statuses.forEach(s => pills.push({ key: `status-${s}`, label: statusLabels[s] || s, field: 'statuses', value: s }));
  const tierLabels: Record<RatingTier, string> = { excellent: '≥ 4.0', good: '3.0–3.9', poor: '< 3.0' };
  filters.ratingTiers.forEach(t => pills.push({ key: `rating-${t}`, label: tierLabels[t], field: 'ratingTiers', value: t }));
  filters.cities.forEach(c => pills.push({ key: `city-${c}`, label: c, field: 'cities', value: c }));
  const typeLabels: Record<string, string> = { public: 'Public', private: 'Private' };
  filters.types.forEach(t => pills.push({ key: `type-${t}`, label: typeLabels[t] || t, field: 'types', value: t }));
  return pills;
}

function removeStationFilterPill(filters: StationFilters, field: keyof StationFilters, value: string): StationFilters {
  const next = { ...filters };
  if (field === 'statuses') next.statuses = filters.statuses.filter(s => s !== value);
  if (field === 'cities') next.cities = filters.cities.filter(c => c !== value);
  if (field === 'types') next.types = filters.types.filter(t => t !== value);
  if (field === 'ratingTiers') next.ratingTiers = filters.ratingTiers.filter(t => t !== value);
  return next;
}

const STATUS_FILTER_OPTIONS: { value: string; label: string; color: string }[] = [
  { value: 'online', label: 'Online', color: '#04eaaa' },
  { value: 'offline', label: 'Offline', color: '#ef4444' },
  { value: 'maintenance', label: 'Maintenance', color: '#f59e0b' },
];

const RATING_TIER_OPTIONS: { value: RatingTier; label: string; color: string }[] = [
  { value: 'excellent', label: 'Excellent (≥ 4.0)', color: '#04eaaa' },
  { value: 'good', label: 'Good (3.0–3.9)', color: '#f59e0b' },
  { value: 'poor', label: 'Poor (< 3.0)', color: '#ef4444' },
];

const TYPE_FILTER_OPTIONS: { value: string; label: string }[] = [
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];


function getRatingColor(rating: number): string {
  if (rating >= 4.0) return 'text-eco-green-500';
  if (rating >= 3.0) return 'text-volt-warning';
  return 'text-red-500';
}

function getRatingColorHex(rating: number): string {
  if (rating >= 4.0) return '#04eaaa';
  if (rating >= 3.0) return '#f59e0b';
  return '#ef4444';
}

type SortColumn = 'name' | 'status' | 'city' | 'points' | 'available' | 'rating';
type SortDirection = 'asc' | 'desc';

function sortStations(stations: CPOStation[], column: SortColumn, direction: SortDirection): CPOStation[] {
  return [...stations].sort((a, b) => {
    let cmp = 0;
    switch (column) {
      case 'name':
        cmp = a.name.localeCompare(b.name);
        break;
      case 'status':
        cmp = a.status.localeCompare(b.status);
        break;
      case 'city':
        cmp = a.location.city.localeCompare(b.location.city);
        break;
      case 'points':
        cmp = a.chargingPoints.total - b.chargingPoints.total;
        break;
      case 'available':
        cmp = a.availability.available - b.availability.available;
        break;
      case 'rating':
        cmp = parseFloat(a.rating) - parseFloat(b.rating);
        break;
    }
    return direction === 'asc' ? cmp : -cmp;
  });
}

function mapChargingStationToCPOStation(station: ChargingStation): CPOStation {
  const total = station.totalChargers ?? 0;
  const available = station.availableChargers ?? 0;
  const occupied = Math.max(0, total - available);
  const utilization = total > 0 ? Math.round((occupied / total) * 100) : 0;

  const ac = Math.floor(total / 2);
  const dc = total - ac;

  const status: 'online' | 'offline' | 'maintenance' =
    total === 0 ? 'offline' : available === 0 && occupied === 0 ? 'maintenance' : 'online';

  return {
    id: station.id,
    name: station.name,
    location: {
      address: '',
      city: station.city,
      state: '',
      postalCode: '',
      coordinates: { lat: station.latitude, lng: station.longitude },
    },
    chargingPoints: {
      total,
      ac,
      dc,
    },
    availability: {
      available,
      occupied,
      offline: 0,
    },
    utilization,
    rating: '4.0',
    status,
    type: 'public',
    amenities: [],
    connectorTypes: (() => {
      const allConnectors = ['CCS2', 'CHAdeMO', 'Type 2', 'Type 1'];
      const hash = station.id.split('').reduce((a, c) => a + c.charCodeAt(0), 0);
      const count = (hash % 3) + 1;
      const shuffled = [...allConnectors].sort((a, b) => {
        const ha = a.charCodeAt(0) + hash;
        const hb = b.charCodeAt(0) + hash;
        return (ha % 7) - (hb % 7);
      });
      return shuffled.slice(0, count);
    })(),
  };
}

function SortableHeader({ label, column, activeColumn, direction, onSort }: {
  label: string;
  column: SortColumn;
  activeColumn: SortColumn | null;
  direction: SortDirection;
  onSort: (col: SortColumn) => void;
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

export default function CPOStations() {
  usePageEnter();
  const [, navigate] = useLocation();
  const { data: apiStations = [] } = useChargingStations();
  const [searchQuery, setSearchQuery] = useState('');
  const [filters, setFilters] = useState<StationFilters>(() => {
    const params = new URLSearchParams(window.location.search);
    const statusParam = params.get('status');
    if (statusParam) {
      return { ...DEFAULT_STATION_FILTERS, statuses: [statusParam] };
    }
    return DEFAULT_STATION_FILTERS;
  });
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [showImportModal, setShowImportModal] = useState(false);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const stations: CPOStation[] = useMemo(() => {
    if (!apiStations || apiStations.length === 0) return [];
    return apiStations.map(mapChargingStationToCPOStation);
  }, [apiStations]);

  const handleSort = useCallback((col: SortColumn) => {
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

  const filteredStations = useMemo(() => {
    let result = applyStationFilters(stations, filters, searchQuery);
    if (sortColumn) {
      result = sortStations(result, sortColumn, sortDirection);
    }
    return result;
  }, [stations, searchQuery, filters, sortColumn, sortDirection]);

  const totalPages = Math.ceil(filteredStations.length / ITEMS_PER_PAGE);
  const paginatedStations = filteredStations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filters]);

  const handleStationClick = (stationId: string) => {
    navigate(`/stations/${stationId}`);
  };

  const hasFilters = hasActiveStationFiltersCheck(filters);
  const filterPills = useMemo(() => getStationFilterPills(filters), [filters]);

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">
            Stations
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Manage and monitor all charging stations
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setShowImportModal(true)} data-testid="button-import-stations">
            <UploadSimple className="w-4 h-4" weight="bold" />
            Import Stations
          </Button>
        </div>
      </header>

      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="tab-group">
          <button
            className={cn("tab-button", "active")}
            data-testid="tab-all-stations"
          >
            <span className="inline-flex items-center gap-1">All Stations <span className="font-display tabular-nums">({filteredStations.length})</span></span>
          </button>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="relative w-64">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" weight="duotone" />
              <input
                type="search"
                placeholder="Search stations..."
                className="search-input w-full h-10 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-stations"
                aria-label="Search stations"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setFilterModalOpen(true)}
              className={cn(
                "relative",
                hasFilters && "border-eco-green-500/50 text-eco-green-500"
              )}
              data-testid="button-station-filters"
            >
              <PhFaders weight="duotone" className="h-4 w-4" />
              {hasFilters && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-eco-green-500" />
              )}
            </Button>
          </div>

          <div className="tab-group">
            <button
              className={cn("tab-button icon-only", viewMode === "grid" && "active")}
              onClick={() => setViewMode("grid")}
              aria-label="Grid view"
              data-testid="button-view-grid"
            >
              <LayoutGrid className="w-[18px] h-[18px]" />
            </button>
            <button
              className={cn("tab-button icon-only", viewMode === "list" && "active")}
              onClick={() => setViewMode("list")}
              aria-label="List view"
              data-testid="button-view-list"
            >
              <List className="w-[18px] h-[18px]" />
            </button>
          </div>
        </div>
      </div>

      {filterPills.length > 0 && (
        <div className="flex items-center gap-2 mb-5 flex-wrap" data-testid="filter-pills">
          <span className="text-xs text-muted-foreground mr-1">Filtered by</span>
          {filterPills.map((pill) => (
            <button
              key={pill.key}
              type="button"
              onClick={() => setFilters(prev => removeStationFilterPill(prev, pill.field, pill.value))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60 hover:text-foreground transition-colors"
              data-testid={`pill-${pill.key}`}
            >
              {pill.label}
              <X weight="bold" className="w-3 h-3 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_STATION_FILTERS)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-1"
            data-testid="button-clear-all-filters"
          >
            Clear all
          </button>
        </div>
      )}

      {filteredStations.length === 0 ? (
        <div className="card-with-corners p-16 text-center">
          <div className="corner-accents" />
          <Buildings className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-40" weight="duotone" />
          <h3 className="text-heading-lg font-heading mb-2">No Stations Found</h3>
          <p className="text-sm text-muted-foreground mb-6">
            {searchQuery
              ? `No stations match "${searchQuery}"`
              : 'No stations available for the selected filters'}
          </p>
          {(searchQuery || hasFilters) && (
            <Button
              variant="outline"
              onClick={() => { setSearchQuery(''); setFilters(DEFAULT_STATION_FILTERS); }}
              data-testid="button-clear-filters"
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : viewMode === 'grid' ? (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 mb-8">
            {paginatedStations.map((station) => {
              const badge = statusBadgeConfig[station.status] || statusBadgeConfig.online;
              return (
                <Card
                  key={station.id}
                  className="p-5 rounded-lg cursor-pointer"
                  onClick={() => handleStationClick(station.id)}
                  data-testid={`card-station-${station.id}`}
                >
                  <div className="flex items-center justify-between mb-4">
                    <div className="flex items-center gap-2.5 font-semibold text-sm">
                      <div className="w-10 h-10 rounded-lg bg-muted flex items-center justify-center shrink-0">
                        <Buildings className="w-5 h-5 text-muted-foreground" weight="duotone" />
                      </div>
                      <div>
                        <span data-testid={`text-station-name-${station.id}`}>{station.name}</span>
                        <p className="text-sm text-neutral-teal-300 mt-0.5">{station.id}</p>
                      </div>
                    </div>
                    <span
                      className={cn("flex items-center gap-1 text-2xl font-bold font-display tabular-nums", getRatingColor(parseFloat(station.rating)))}
                      data-testid={`text-rating-${station.id}`}
                    >
                      {station.rating}
                      <Star className="w-4 h-4" weight="duotone" />
                    </span>
                  </div>

                  <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-border/50">
                    <span className="text-sm text-neutral-teal-300">Status</span>
                    <span
                      className={cn(
                        "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
                        badge.className
                      )}
                      data-testid={`badge-status-${station.id}`}
                    >
                      {badge.label}
                    </span>
                  </div>

                  <div className="space-y-2.5">
                    <div className="card-meta-row">
                      <span className="card-meta-icon">
                        <MapPin className="w-3.5 h-3.5" weight="duotone" />
                      </span>
                      <span className="card-meta-label">City</span>
                      <span className="card-meta-value">{station.location.city}</span>
                    </div>
                    <div className="card-meta-row">
                      <span className="card-meta-icon">
                        <Lightning className="w-3.5 h-3.5" weight="duotone" />
                      </span>
                      <span className="card-meta-label">Points</span>
                      <span className="card-meta-value">{station.chargingPoints.total} ({station.chargingPoints.ac} AC, {station.chargingPoints.dc} DC)</span>
                    </div>
                    <div className="card-meta-row">
                      <span className="card-meta-icon">
                        <Plug className="w-3.5 h-3.5" weight="duotone" />
                      </span>
                      <span className="card-meta-label">Available</span>
                      <span className="card-meta-value"><span className="text-eco-green-500">{station.availability.available}</span>/{station.chargingPoints.total}</span>
                    </div>
                  </div>
                </Card>
              );
            })}
          </div>

          {totalPages > 1 && (
            <VehiclePagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      ) : (
        <>
          <Card className="rounded-lg overflow-hidden mb-8">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-border/50">
                    <SortableHeader label="Station" column="name" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Rating" column="rating" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Status" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="City" column="city" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Points" column="points" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Available" column="available" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  </tr>
                </thead>
                <tbody>
                  {paginatedStations.map((station) => {
                    const badge = statusBadgeConfig[station.status] || statusBadgeConfig.online;
                    return (
                      <tr
                        key={station.id}
                        className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
                        onClick={() => handleStationClick(station.id)}
                        data-testid={`row-station-${station.id}`}
                      >
                        <td className="p-4 font-semibold text-sm">
                          <div className="flex items-center gap-2.5">
                            <div className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center shrink-0">
                              <Buildings className="w-4 h-4 text-muted-foreground" weight="duotone" />
                            </div>
                            <div>
                              <span data-testid={`text-station-name-${station.id}`}>{station.name}</span>
                              <p className="text-sm text-neutral-teal-300 font-normal">{station.id}</p>
                            </div>
                          </div>
                        </td>
                        <td className="p-4">
                          <span
                            className={cn("flex items-center gap-1 font-bold font-display tabular-nums", getRatingColor(parseFloat(station.rating)))}
                            data-testid={`text-rating-${station.id}`}
                          >
                            {station.rating}
                            <Star className="w-3.5 h-3.5" weight="duotone" />
                          </span>
                        </td>
                        <td className="p-4">
                          <span className={cn(
                            "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
                            badge.className
                          )}>
                            {badge.label}
                          </span>
                        </td>
                        <td className="p-4 text-neutral-teal-300 text-sm">{station.location.city}</td>
                        <td className="p-4 text-neutral-teal-300 text-sm tabular-nums">{station.chargingPoints.total} ({station.chargingPoints.ac}AC/{station.chargingPoints.dc}DC)</td>
                        <td className="p-4">
                          <span className="font-bold font-display tabular-nums text-eco-green-500">
                            {station.availability.available}
                          </span>
                          <span className="text-neutral-teal-300">/{station.chargingPoints.total}</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </Card>

          {totalPages > 1 && (
            <VehiclePagination
              currentPage={currentPage}
              totalPages={totalPages}
              onPageChange={setCurrentPage}
            />
          )}
        </>
      )}

      <ImportStationsModal open={showImportModal} onOpenChange={setShowImportModal} />

      <Dialog open={filterModalOpen} onOpenChange={setFilterModalOpen}>
        <DialogContent className="sm:max-w-[640px] p-0 gap-0">
          <DialogHeader className="pl-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold font-heading">
              <PhFaders weight="duotone" className="w-5 h-5 text-eco-green-500" />
              Filter Stations
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-2">
              Narrow down the station list by status, rating, city, or type.
            </DialogDescription>
          </DialogHeader>
          <StationFilterBody
            stations={stations}
            filters={filters}
            onApply={(f) => { setFilters(f); setFilterModalOpen(false); }}
            onReset={() => setFilters(DEFAULT_STATION_FILTERS)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function StationFilterBody({
  stations,
  filters,
  onApply,
  onReset,
}: {
  stations: CPOStation[];
  filters: StationFilters;
  onApply: (f: StationFilters) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<StationFilters>(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const toggleArray = <T extends string>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter(v => v !== val) : [...arr, val];

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { online: 0, offline: 0, maintenance: 0 };
    stations.forEach(s => { counts[s.status] = (counts[s.status] || 0) + 1; });
    return counts;
  }, [stations]);

  const ratingTierCounts = useMemo(() => {
    const counts: Record<RatingTier, number> = { excellent: 0, good: 0, poor: 0 };
    stations.forEach(s => { counts[getStationRatingTier(parseFloat(s.rating))]++; });
    return counts;
  }, [stations]);

  const cityCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    stations.forEach(s => { counts[s.location.city] = (counts[s.location.city] || 0) + 1; });
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0])).map(([value, count]) => ({ value, count }));
  }, [stations]);

  const typeCounts = useMemo(() => {
    const counts: Record<string, number> = { public: 0, private: 0 };
    stations.forEach(s => { counts[s.type] = (counts[s.type] || 0) + 1; });
    return counts;
  }, [stations]);

  const matchCount = useMemo(() => applyStationFilters(stations, draft, '').length, [stations, draft]);

  return (
    <>
      <div>
        <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
          <div className="pl-6 pr-4 py-4 flex items-start">
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Status</span>
          </div>
          <div className="px-4 py-3">
            <div className="space-y-1">
              {STATUS_FILTER_OPTIONS.map(opt => {
                const isChecked = draft.statuses.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft(prev => ({ ...prev, statuses: toggleArray(prev.statuses, opt.value) }))}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isChecked ? "bg-eco-green-500/10 text-foreground" : "text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`filter-status-${opt.value}`}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                      isChecked ? "bg-eco-green-500 border-eco-green-500" : "border-neutral-teal-700"
                    )}>
                      {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                    </div>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                    <span className="flex-1 text-left">{opt.label}</span>
                    <span className="font-display tabular-nums text-sm text-muted-foreground">{statusCounts[opt.value] || 0}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
          <div className="pl-6 pr-4 py-4 flex items-start">
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Rating</span>
          </div>
          <div className="px-4 py-3">
            <div className="space-y-1">
              {RATING_TIER_OPTIONS.map(opt => {
                const isChecked = draft.ratingTiers.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft(prev => ({ ...prev, ratingTiers: toggleArray(prev.ratingTiers, opt.value) }))}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isChecked ? "bg-eco-green-500/10 text-foreground" : "text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`filter-rating-${opt.value}`}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                      isChecked ? "bg-eco-green-500 border-eco-green-500" : "border-neutral-teal-700"
                    )}>
                      {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                    </div>
                    <span className="w-2 h-2 rounded-full shrink-0" style={{ backgroundColor: opt.color }} />
                    <span className="flex-1 text-left">{opt.label}</span>
                    <span className="font-display tabular-nums text-sm text-muted-foreground">{ratingTierCounts[opt.value] || 0}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
          <div className="pl-6 pr-4 py-4 flex items-start">
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">City</span>
          </div>
          <div className="px-4 py-3 max-h-[176px] overflow-y-auto scrollbar-thin">
            <div className="space-y-1">
              {cityCounts.map(opt => {
                const isChecked = draft.cities.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft(prev => ({ ...prev, cities: toggleArray(prev.cities, opt.value) }))}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isChecked ? "bg-eco-green-500/10 text-foreground" : "text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`filter-city-${opt.value}`}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                      isChecked ? "bg-eco-green-500 border-eco-green-500" : "border-neutral-teal-700"
                    )}>
                      {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                    </div>
                    <span className="flex-1 text-left">{opt.value}</span>
                    <span className="font-display tabular-nums text-sm text-muted-foreground">{opt.count}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-[160px_1fr]">
          <div className="pl-6 pr-4 py-4 flex items-start">
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Type</span>
          </div>
          <div className="px-4 py-3">
            <div className="space-y-1">
              {TYPE_FILTER_OPTIONS.map(opt => {
                const isChecked = draft.types.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft(prev => ({ ...prev, types: toggleArray(prev.types, opt.value) }))}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isChecked ? "bg-eco-green-500/10 text-foreground" : "text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`filter-type-${opt.value}`}
                  >
                    <div className={cn(
                      "w-4 h-4 rounded border flex items-center justify-center shrink-0 transition-colors",
                      isChecked ? "bg-eco-green-500 border-eco-green-500" : "border-neutral-teal-700"
                    )}>
                      {isChecked && <PhCheck weight="bold" className="w-3 h-3 text-neutral-teal-950" />}
                    </div>
                    <span className="flex-1 text-left">{opt.label}</span>
                    <span className="font-display tabular-nums text-sm text-muted-foreground">{typeCounts[opt.value] || 0}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 py-4 border-t border-neutral-teal-800/50 flex items-center justify-between">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => { onReset(); }}
          className="text-muted-foreground hover:text-foreground"
          data-testid="button-filter-reset"
        >
          Reset All
        </Button>
        <div className="flex items-center gap-3">
          <span className="text-base text-muted-foreground font-display tabular-nums">
            {matchCount} station{matchCount !== 1 ? 's' : ''}
          </span>
          <Button
            size="sm"
            onClick={() => onApply(draft)}
            className="font-semibold px-5"
            data-testid="button-filter-apply"
          >
            Apply
          </Button>
        </div>
      </div>
    </>
  );
}

interface ParsedStation {
  name: string;
  address: string;
  city: string;
  state: string;
  postalCode: string;
  latitude: number;
  longitude: number;
  acPoints: number;
  dcPoints: number;
  type: string;
}

interface StationParseResult {
  valid: ParsedStation[];
  errors: { row: number; message: string }[];
}

const STATION_REQUIRED_HEADERS = [
  'station_name', 'address', 'city', 'ac_points', 'dc_points',
];

const STATION_CSV_TEMPLATE = `station_name,address,city,state,postal_code,latitude,longitude,ac_points,dc_points,type,amenities
Tech Park Station,123 Tech Park Rd,Bangalore,Karnataka,560001,12.9716,77.5946,4,2,public,"WiFi,Cafe,Restroom"
Mall Road Station,456 Mall Rd,Mumbai,Maharashtra,400001,19.0760,72.8777,6,3,public,"WiFi,Shopping"`;

function parseStationCSV(text: string): StationParseResult {
  const lines = text.trim().split('\n').map(l => l.trim()).filter(Boolean);
  if (lines.length < 2) {
    return { valid: [], errors: [{ row: 0, message: 'CSV must have a header row and at least one data row.' }] };
  }

  const headerLine = lines[0].toLowerCase().replace(/\r/g, '');
  const headers = headerLine.split(',').map(h => h.trim());
  const missing = STATION_REQUIRED_HEADERS.filter(h => !headers.includes(h));
  if (missing.length > 0) {
    return { valid: [], errors: [{ row: 0, message: `Missing required columns: ${missing.join(', ')}` }] };
  }

  const valid: ParsedStation[] = [];
  const errors: { row: number; message: string }[] = [];

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].replace(/\r/g, '').split(',').map(c => c.trim());
    const row: Record<string, string> = {};
    headers.forEach((h, idx) => { row[h] = cols[idx] || ''; });

    const rowErrors: string[] = [];
    if (!row.station_name) rowErrors.push('station_name is empty');
    if (!row.address) rowErrors.push('address is empty');
    if (!row.city) rowErrors.push('city is empty');

    const ac = Number(row.ac_points);
    if (isNaN(ac) || ac < 0) rowErrors.push('ac_points must be >= 0');
    const dc = Number(row.dc_points);
    if (isNaN(dc) || dc < 0) rowErrors.push('dc_points must be >= 0');

    if (rowErrors.length > 0) {
      errors.push({ row: i + 1, message: rowErrors.join('; ') });
    } else {
      valid.push({
        name: row.station_name,
        address: row.address,
        city: row.city,
        state: row.state || '',
        postalCode: row.postal_code || '',
        latitude: Number(row.latitude) || 0,
        longitude: Number(row.longitude) || 0,
        acPoints: ac,
        dcPoints: dc,
        type: row.type || 'public',
      });
    }
  }

  return { valid, errors };
}

function isValidCSVFile(f: File): boolean {
  return f.name.toLowerCase().endsWith('.csv') || f.type === 'text/csv';
}

function getFileExtension(name: string): string {
  const parts = name.split('.');
  return parts.length > 1 ? `.${parts[parts.length - 1]}` : 'unknown';
}

function ImportStationsModal({ open, onOpenChange }: { open: boolean; onOpenChange: (open: boolean) => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [parseResult, setParseResult] = useState<StationParseResult | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [fileError, setFileError] = useState<string | null>(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = async (selectedFile: File) => {
    setFileError(null);
    if (!isValidCSVFile(selectedFile)) {
      const ext = getFileExtension(selectedFile.name);
      setFileError(`Invalid file type (${ext}). Only .csv files are supported.`);
      setFile(null);
      setParseResult(null);
      return;
    }
    setFile(selectedFile);
    const text = await selectedFile.text();
    const result = parseStationCSV(text);
    setParseResult(result);
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragOver(false);
    const droppedFile = e.dataTransfer.files[0];
    if (droppedFile) handleFileSelect(droppedFile);
  };

  const handleDownloadTemplate = () => {
    const blob = new Blob([STATION_CSV_TEMPLATE], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'station_import_template.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImport = async () => {
    if (!parseResult || parseResult.valid.length === 0) return;
    setSubmitting(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setSubmitting(false);
    handleOpenChange(false);
  };

  const handleOpenChange = (nextOpen: boolean) => {
    if (!nextOpen) {
      setFile(null);
      setParseResult(null);
      setFileError(null);
      setIsDragOver(false);
    }
    onOpenChange(nextOpen);
  };

  const handleClearFile = () => {
    setFile(null);
    setParseResult(null);
    setFileError(null);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[680px] p-0 gap-0" data-testid="modal-import-stations">
        <DialogHeader className="px-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
          <Buildings weight="duotone" className="w-8 h-8 text-muted-foreground mb-3" />
          <DialogTitle className="text-base font-semibold font-heading">
            Import Stations
          </DialogTitle>
          <DialogDescription className="text-sm text-muted-foreground mt-2">
            Bulk import charging stations from a CSV file.
          </DialogDescription>
        </DialogHeader>

        <div className="px-6 py-5 space-y-4">
          <div className="flex items-center justify-between">
            <span className="text-sm text-muted-foreground">
              Required columns: station_name, address, city, ac_points, dc_points
            </span>
            <Button
              variant="ghost"
              size="sm"
              onClick={handleDownloadTemplate}
              className="text-eco-green-500 hover:text-eco-green-400 gap-1.5 h-8"
              data-testid="button-download-template"
            >
              <DownloadSimple weight="regular" className="w-4 h-4" />
              Template
            </Button>
          </div>

          {!file ? (
            <div>
              <div
                className={cn(
                  'border-2 border-dashed rounded-xl p-8',
                  'flex flex-col items-center justify-center gap-3 cursor-pointer transition-colors',
                  fileError
                    ? 'border-red-400/60 bg-red-400/5'
                    : isDragOver
                      ? 'border-eco-green-500/60 bg-eco-green-500/5'
                      : 'border-neutral-teal-700 hover:border-eco-green-500/50 hover:bg-eco-green-500/5'
                )}
                onClick={() => { setFileError(null); fileInputRef.current?.click(); }}
                onDragOver={(e) => { e.preventDefault(); setIsDragOver(true); }}
                onDragLeave={() => setIsDragOver(false)}
                onDrop={handleDrop}
                data-testid="dropzone-csv"
              >
                {fileError ? (
                  <PhWarning weight="duotone" className="w-8 h-8 text-red-400" />
                ) : (
                  <UploadSimple weight="regular" className="w-8 h-8 text-muted-foreground" />
                )}
                <p className="text-sm text-muted-foreground text-center">
                  Drop your CSV file here, or <span className="text-eco-green-500 font-medium">browse</span>
                </p>
                <p className="text-xs text-muted-foreground/60">Only .csv files are supported</p>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFileSelect(f);
                    if (fileInputRef.current) fileInputRef.current.value = '';
                  }}
                  data-testid="input-csv-file"
                />
              </div>
              {fileError && (
                <div className="flex items-center gap-2 mt-3 px-1" data-testid="file-error">
                  <PhWarning weight="duotone" className="w-4 h-4 text-red-400 shrink-0" />
                  <p className="text-sm text-red-400">{fileError}</p>
                </div>
              )}
            </div>
          ) : (
            <div className="space-y-3">
              <div className="flex items-center justify-between px-3 py-2.5 rounded-lg bg-neutral-teal-900/50 border border-neutral-teal-800/50">
                <div className="flex items-center gap-2.5">
                  <PhFileText weight="duotone" className="w-5 h-5 text-eco-green-500" />
                  <div>
                    <p className="text-sm font-medium truncate max-w-[280px]">{file.name}</p>
                    <p className="text-xs text-muted-foreground">
                      {(file.size / 1024).toFixed(1)} KB
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleClearFile}
                  className="p-1 rounded hover:bg-neutral-teal-800 transition-colors"
                  data-testid="button-clear-file"
                >
                  <PhTrash weight="duotone" className="w-4 h-4 text-muted-foreground" />
                </button>
              </div>

              {parseResult && (
                <div className="space-y-2">
                  {parseResult.valid.length > 0 && (
                    <div className="flex items-center gap-2 text-sm">
                      <PhCheckCircle weight="duotone" className="w-4 h-4 text-eco-green-500" />
                      <span className="text-eco-green-400">
                        {parseResult.valid.length} station{parseResult.valid.length !== 1 ? 's' : ''} ready to import
                      </span>
                    </div>
                  )}
                  {parseResult.errors.length > 0 && (
                    <div className="space-y-1">
                      <div className="flex items-center gap-2 text-sm">
                        <PhWarning weight="duotone" className="w-4 h-4 text-red-400" />
                        <span className="text-red-400">
                          {parseResult.errors.length} row{parseResult.errors.length !== 1 ? 's' : ''} with errors
                        </span>
                      </div>
                      <div className="max-h-24 overflow-y-auto rounded-md bg-neutral-teal-950/50 border border-neutral-teal-800/30 p-2.5">
                        {parseResult.errors.map((err, i) => (
                          <p key={i} className="text-xs text-red-400/80 leading-relaxed">
                            Row {err.row}: {err.message}
                          </p>
                        ))}
                      </div>
                    </div>
                  )}

                  {parseResult.valid.length > 0 && (
                    <div className="rounded-lg border border-neutral-teal-800/30 overflow-hidden">
                      <div className="max-h-[180px] overflow-y-auto">
                        <table className="w-full text-xs">
                          <thead>
                            <tr className="border-b border-neutral-teal-800/30 bg-neutral-teal-900/30">
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Name</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">City</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">AC</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">DC</th>
                              <th className="px-3 py-2 text-left font-semibold text-muted-foreground">Type</th>
                            </tr>
                          </thead>
                          <tbody>
                            {parseResult.valid.map((s, i) => (
                              <tr key={i} className="border-b border-neutral-teal-800/20 last:border-0">
                                <td className="px-3 py-1.5">{s.name}</td>
                                <td className="px-3 py-1.5">{s.city}</td>
                                <td className="px-3 py-1.5 font-display">{s.acPoints}</td>
                                <td className="px-3 py-1.5 font-display">{s.dcPoints}</td>
                                <td className="px-3 py-1.5 capitalize">{s.type}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>

        <DialogFooter className="px-6 py-4 border-t border-neutral-teal-800/50 flex-row gap-3 sm:justify-between">
          <Button
            variant="outline"
            onClick={() => handleOpenChange(false)}
            data-testid="button-cancel-import"
          >
            Cancel
          </Button>
          <Button
            onClick={handleImport}
            disabled={submitting || !parseResult || parseResult.valid.length === 0}
            data-testid="button-submit-import"
          >
            {submitting ? (
              <>
                <PhSpinner weight="bold" className="w-4 h-4 animate-spin" />
                Importing...
              </>
            ) : (
              <>
                Import {parseResult?.valid.length || 0} Station{(parseResult?.valid.length || 0) !== 1 ? 's' : ''}
              </>
            )}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
