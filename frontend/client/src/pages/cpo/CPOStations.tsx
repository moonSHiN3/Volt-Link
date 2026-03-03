import { useState, useMemo, useEffect } from 'react';
import { usePageEnter } from '@/hooks/usePageEnter';
import { useLocation } from 'wouter';
import { Search, LayoutGrid, List } from 'lucide-react';
import {
  Buildings,
  UploadSimple,
  DownloadSimple,
  X,
  FileText as PhFileText,
  CaretDown,
} from '@phosphor-icons/react';
import { Button } from '@/components/ui/button';
import { VehiclePagination } from '@/components/ui/VehiclePagination';
import { StationCard } from '@/components/cpo/StationCard';
import { cn } from '@/lib/utils';
import { mockCPOStations, filterCPOStations } from '@/shared/mock-data-stations';

type ViewMode = 'grid' | 'list';
type StatusFilter = 'all' | 'online' | 'offline' | 'maintenance';

const ITEMS_PER_PAGE = 12;

const STATUS_OPTIONS: { value: StatusFilter; label: string }[] = [
  { value: 'all', label: 'All Status' },
  { value: 'online', label: 'Online' },
  { value: 'offline', label: 'Offline' },
  { value: 'maintenance', label: 'Maintenance' },
];

export default function CPOStations() {
  usePageEnter();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('all');
  const [locationFilter, setLocationFilter] = useState('all');
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [currentPage, setCurrentPage] = useState(1);
  const [showImportModal, setShowImportModal] = useState(false);
  const [showStatusMenu, setShowStatusMenu] = useState(false);
  const [showLocationMenu, setShowLocationMenu] = useState(false);

  const locations = useMemo(() => {
    const uniqueLocations = new Set(mockCPOStations.map(s => s.location.city));
    return ['all', ...Array.from(uniqueLocations).sort()];
  }, []);

  const filteredStations = useMemo(() => {
    return filterCPOStations(mockCPOStations, {
      search: searchQuery,
      status: statusFilter,
      location: locationFilter,
    });
  }, [searchQuery, statusFilter, locationFilter]);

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

      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="flex items-center gap-2">
          <Buildings className="w-5 h-5 text-muted-foreground" weight="duotone" />
          <span className="text-lg font-bold" data-testid="text-station-count">
            {filteredStations.length} Station{filteredStations.length !== 1 ? 's' : ''}
          </span>
          {statusFilter !== 'all' && (
            <span className="text-sm text-muted-foreground">({statusFilter})</span>
          )}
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
              <button
                className="search-input h-10 flex items-center gap-2 min-w-[140px] cursor-pointer"
                onClick={() => { setShowStatusMenu(v => !v); setShowLocationMenu(false); }}
                data-testid="button-filter-status"
              >
                <span className="text-sm">{STATUS_OPTIONS.find(o => o.value === statusFilter)?.label}</span>
                <CaretDown className="w-4 h-4 text-muted-foreground shrink-0 ml-auto" weight="bold" />
              </button>
              {showStatusMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowStatusMenu(false)} />
                  <div className="absolute top-full mt-2 right-0 w-48 z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" />
                      {STATUS_OPTIONS.map(opt => (
                        <button
                          key={opt.value}
                          className="action-menu-item"
                          onClick={() => { setStatusFilter(opt.value); setShowStatusMenu(false); }}
                          data-testid={`button-filter-status-${opt.value}`}
                        >
                          {opt.label}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>

            <div className="relative">
              <button
                className="search-input h-10 flex items-center gap-2 min-w-[140px] cursor-pointer"
                onClick={() => { setShowLocationMenu(v => !v); setShowStatusMenu(false); }}
                data-testid="button-filter-location"
              >
                <span className="text-sm truncate">{locationFilter === 'all' ? 'All Locations' : locationFilter}</span>
                <CaretDown className="w-4 h-4 text-muted-foreground shrink-0 ml-auto" weight="bold" />
              </button>
              {showLocationMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowLocationMenu(false)} />
                  <div className="absolute top-full mt-2 right-0 w-48 max-h-64 overflow-y-auto z-[1000]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" />
                      {locations.map(loc => (
                        <button
                          key={loc}
                          className="action-menu-item"
                          onClick={() => { setLocationFilter(loc); setShowLocationMenu(false); }}
                          data-testid={`button-filter-location-${loc}`}
                        >
                          {loc === 'all' ? 'All Locations' : loc}
                        </button>
                      ))}
                    </div>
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
          {(searchQuery || statusFilter !== 'all' || locationFilter !== 'all') && (
            <Button
              variant="outline"
              onClick={() => { setSearchQuery(''); setStatusFilter('all'); setLocationFilter('all'); }}
              data-testid="button-clear-filters"
            >
              Clear Filters
            </Button>
          )}
        </div>
      ) : (
        <>
          <div className={cn(
            'grid gap-6 mb-8',
            viewMode === 'grid'
              ? 'grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
              : 'grid-cols-1'
          )}>
            {paginatedStations.map(station => (
              <StationCard
                key={station.id}
                station={station}
                viewMode={viewMode}
                onClick={() => handleStationClick(station.id)}
              />
            ))}
          </div>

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
            <h2 className="text-heading-xl font-heading">Import Stations</h2>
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
                    <p className="text-xs text-muted-foreground">CSV file only (max 10MB)</p>
                  </label>
                ) : (
                  <div className="flex items-center justify-center gap-3">
                    <PhFileText className="w-8 h-8 text-eco-green-500" weight="duotone" />
                    <div className="text-left">
                      <p className="text-sm font-medium">{file.name}</p>
                      <p className="text-xs text-muted-foreground font-display tabular-nums">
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
