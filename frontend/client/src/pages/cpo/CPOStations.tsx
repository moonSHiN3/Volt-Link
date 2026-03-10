import { useState, useMemo, useEffect, useCallback } from 'react';
import { usePageEnter } from '@/hooks/usePageEnter';
import { useLocation } from 'wouter';
import { Search, LayoutGrid, List } from 'lucide-react';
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
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { cn } from '@/lib/utils';
import { mockCPOStations, filterCPOStations } from '@/shared/mock-data-stations';
import type { CPOStation } from '@/shared/mock-data-stations';

type ViewMode = 'grid' | 'list';
type StatusFilter = 'all' | 'online' | 'offline' | 'maintenance';

const ITEMS_PER_PAGE = 20;

const statusBadgeConfig: Record<string, { label: string; className: string }> = {
  online: { label: 'Online', className: 'bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20' },
  offline: { label: 'Offline', className: 'bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/20' },
  maintenance: { label: 'Maintenance', className: 'bg-volt-warning/15 text-volt-warning border-volt-warning/20' },
};

function getRatingColor(rating: number): string {
  if (rating >= 4.0) return 'text-eco-green-500';
  if (rating >= 3.0) return 'text-volt-warning';
  return 'text-volt-warning-red';
}

function getRatingColorHex(rating: number): string {
  if (rating >= 4.0) return '#04eaaa';
  if (rating >= 3.0) return '#f97316';
  return '#ff4444';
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
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [showImportModal, setShowImportModal] = useState(false);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>('asc');
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const locations = useMemo(() => {
    const uniqueLocations = new Set(mockCPOStations.map(s => s.location.city));
    return ['all', ...Array.from(uniqueLocations).sort()];
  }, []);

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
    let result = filterCPOStations(mockCPOStations, {
      search: searchQuery,
      status: statusFilter,
      location: locationFilter,
    });
    if (sortColumn) {
      result = sortStations(result, sortColumn, sortDirection);
    }
    return result;
  }, [searchQuery, statusFilter, locationFilter, sortColumn, sortDirection]);

  const totalPages = Math.ceil(filteredStations.length / ITEMS_PER_PAGE);
  const paginatedStations = filteredStations.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter, locationFilter]);

  const handleStationClick = (stationId: string) => {
    navigate(`/stations/${stationId}`);
  };

  const hasActiveStationFilters = statusFilter !== 'all' || locationFilter !== 'all';

  const filterPills = useMemo(() => {
    const pills: { key: string; label: string; field: string; value: string }[] = [];
    if (statusFilter !== 'all') {
      pills.push({ key: `status-${statusFilter}`, label: statusBadgeConfig[statusFilter]?.label || statusFilter, field: 'status', value: statusFilter });
    }
    if (locationFilter !== 'all') {
      pills.push({ key: `location-${locationFilter}`, label: locationFilter, field: 'location', value: locationFilter });
    }
    return pills;
  }, [statusFilter, locationFilter]);

  const removeFilterPill = (field: string) => {
    if (field === 'status') setStatusFilter('all');
    if (field === 'location') setLocationFilter('all');
  };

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
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                placeholder="Search stations..."
                className="search-input w-full h-10 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-stations"
              />
            </div>

            <div className="relative">
              <Button
                variant="outline"
                size="icon"
                onClick={() => setFilterModalOpen(!filterModalOpen)}
                className={cn(
                  "relative",
                  hasActiveStationFilters && "border-eco-green-500/50 text-eco-green-500"
                )}
                data-testid="button-station-filters"
              >
                <PhFaders weight="duotone" className="h-4 w-4" />
                {hasActiveStationFilters && (
                  <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-eco-green-500" />
                )}
              </Button>

              {filterModalOpen && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setFilterModalOpen(false)} />
                  <div className="absolute top-full mt-2 right-0 w-72 z-[1000]">
                    <Card className="p-4">
                      <div className="flex items-center justify-between mb-4">
                        <span className="text-sm font-semibold font-heading">Filters</span>
                        <Button variant="ghost" size="icon" onClick={() => setFilterModalOpen(false)} className="h-7 w-7" aria-label="Close filters">
                          <X className="w-4 h-4" weight="bold" />
                        </Button>
                      </div>
                      <div className="space-y-4">
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Status</span>
                          <div className="flex flex-wrap gap-2">
                            {(['all', 'online', 'offline', 'maintenance'] as StatusFilter[]).map(s => (
                              <button
                                key={s}
                                className={cn(
                                  "px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                                  statusFilter === s
                                    ? "bg-eco-green-500/15 text-eco-green-500 border border-eco-green-500/30"
                                    : "bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60"
                                )}
                                onClick={() => setStatusFilter(s)}
                                data-testid={`button-filter-status-${s}`}
                              >
                                {s === 'all' ? 'All' : statusBadgeConfig[s]?.label || s}
                              </button>
                            ))}
                          </div>
                        </div>
                        <div>
                          <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2 block">Location</span>
                          <div className="flex flex-wrap gap-2 max-h-40 overflow-y-auto">
                            {locations.map(loc => (
                              <button
                                key={loc}
                                className={cn(
                                  "px-2.5 py-1 rounded-full text-xs font-medium transition-colors",
                                  locationFilter === loc
                                    ? "bg-eco-green-500/15 text-eco-green-500 border border-eco-green-500/30"
                                    : "bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60"
                                )}
                                onClick={() => setLocationFilter(loc)}
                                data-testid={`button-filter-location-${loc}`}
                              >
                                {loc === 'all' ? 'All' : loc}
                              </button>
                            ))}
                          </div>
                        </div>
                      </div>
                    </Card>
                  </div>
                </>
              )}
            </div>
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
              onClick={() => removeFilterPill(pill.field)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60 hover:text-foreground transition-colors"
              data-testid={`pill-${pill.key}`}
            >
              {pill.label}
              <X weight="bold" className="w-3 h-3 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => { setStatusFilter('all'); setLocationFilter('all'); }}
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
          {(searchQuery || hasActiveStationFilters) && (
            <Button
              variant="outline"
              onClick={() => { setSearchQuery(''); setStatusFilter('all'); setLocationFilter('all'); }}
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
                    <span className="text-sm text-neutral-teal-300">Rating</span>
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
                    <SortableHeader label="Status" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="City" column="city" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Points" column="points" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Available" column="available" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    <SortableHeader label="Rating" column="rating" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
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
                        <td className="p-4">
                          <span
                            className="inline-flex items-center gap-1 font-bold font-display tabular-nums"
                            style={{ color: getRatingColorHex(parseFloat(station.rating)) }}
                            data-testid={`text-rating-${station.id}`}
                          >
                            {station.rating}
                            <Star className="w-3.5 h-3.5 relative top-[-1px]" weight="duotone" />
                          </span>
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

      {showImportModal && (
        <ImportStationsModal onClose={() => setShowImportModal(false)} />
      )}
    </div>
  );
}

function ImportStationsModal({ onClose }: { onClose: () => void }) {
  const [file, setFile] = useState<File | null>(null);
  const [isUploading, setIsUploading] = useState(false);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFile(e.target.files[0]);
    }
  };

  const handleUpload = async () => {
    if (!file) return;
    setIsUploading(true);
    await new Promise(resolve => setTimeout(resolve, 2000));
    setIsUploading(false);
    onClose();
  };

  const handleDownloadTemplate = () => {
    const csvContent = `Station Name,Address,City,State,Postal Code,Latitude,Longitude,AC Points,DC Points,Public/Private,Amenities
Tech Park Station,123 Tech Park Rd,Bangalore,Karnataka,560001,12.9716,77.5946,4,2,Public,"WiFi,Cafe,Restroom"
Mall Road Station,456 Mall Rd,Mumbai,Maharashtra,400001,19.0760,72.8777,6,3,Public,"WiFi,Shopping"`;
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'station-import-template.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  return (
    <>
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[9998]" onClick={onClose} />
      <div className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full max-w-2xl z-[9999]">
        <div className="card-with-corners p-8">
          <div className="corner-accents" />

          <div className="flex items-center justify-between mb-6">
            <h2 className="text-xl font-bold font-heading">Import Stations</h2>
            <Button variant="ghost" size="icon" onClick={onClose} aria-label="Close" data-testid="button-close-import">
              <X className="w-5 h-5" weight="bold" />
            </Button>
          </div>

          <div className="space-y-6">
            <div className="p-4 rounded-lg bg-eco-blue-500/10 border border-eco-blue-500/30">
              <h3 className="text-sm font-semibold mb-2 text-eco-blue-500">Import Instructions</h3>
              <ul className="text-sm text-muted-foreground space-y-1">
                <li>Download the CSV template below</li>
                <li>Fill in your station data</li>
                <li>Upload the completed CSV file</li>
                <li>Required: Station Name, Address, City, Charging Points</li>
              </ul>
            </div>

            <Button variant="outline" className="w-full" onClick={handleDownloadTemplate} data-testid="button-download-template">
              <DownloadSimple className="w-4 h-4" weight="bold" />
              Download CSV Template
            </Button>

            <div>
              <label className="block text-sm font-semibold mb-3">Upload CSV File</label>
              <div className="border-2 border-dashed border-border rounded-lg p-8 text-center hover:border-muted-foreground/50 transition-colors">
                <input
                  type="file"
                  accept=".csv"
                  onChange={handleFileChange}
                  className="hidden"
                  id="station-file-upload"
                  data-testid="input-file-upload"
                />
                {!file ? (
                  <label htmlFor="station-file-upload" className="cursor-pointer">
                    <UploadSimple className="w-12 h-12 mx-auto mb-4 text-muted-foreground" weight="duotone" />
                    <p className="text-sm font-medium mb-1">Click to upload or drag and drop</p>
                    <p className="text-sm text-muted-foreground">CSV file only (max 10MB)</p>
                  </label>
                ) : (
                  <div className="flex items-center justify-center gap-3">
                    <PhFileText className="w-8 h-8 text-eco-green-500" weight="duotone" />
                    <div className="text-left">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-sm text-muted-foreground font-display tabular-nums">
                        {(file.size / 1024).toFixed(2)} KB
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" onClick={() => setFile(null)} data-testid="button-clear-file">
                      <X className="w-4 h-4" weight="bold" />
                    </Button>
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center gap-3 pt-4">
              <Button variant="outline" className="flex-1" onClick={onClose} data-testid="button-cancel-import">
                Cancel
              </Button>
              <Button
                className="flex-1"
                onClick={handleUpload}
                disabled={!file || isUploading}
                data-testid="button-confirm-import"
              >
                {isUploading ? (
                  <>
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Importing...
                  </>
                ) : (
                  <>
                    <UploadSimple className="w-4 h-4" weight="bold" />
                    Import Stations
                  </>
                )}
              </Button>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
