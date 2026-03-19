import { useState, useMemo, useCallback, useEffect } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { VehiclePagination } from "@/components/ui/VehiclePagination";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  LayoutGrid,
  List,
  Loader2,
} from "lucide-react";
import {
  MapTrifold,
  Car,
  Path,
  UserPlus,
  Star,
  Faders as PhFaders,
  X as PhX,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowsDownUp as PhArrowsDownUp,
  UserCircle as PhUserCircle,
  Check as PhCheck,
  MagnifyingGlass,
} from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import { useDrivers, useVehicles } from "@/hooks/useApi";

const ITEMS_PER_PAGE = 20;

const RATINGS = [4.8, 4.5, 3.6, 4.2, 4.7, 2.8, 4.1, 3.9, 4.6, 4.3, 3.2, 4.4, 4.9, 3.5, 4.0, 2.5, 4.7, 3.8, 4.5, 4.1];

const driverStatusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20" },
  on_break: { label: "On Break", className: "bg-volt-warning/15 text-volt-warning border-volt-warning/20" },
  off_duty: { label: "Off Duty", className: "bg-muted text-muted-foreground border-border" },
};

function getRatingColor(rating: number): string {
  if (rating >= 4.0) return "text-eco-green-500";
  if (rating >= 3.0) return "text-volt-warning";
  return "text-red-500";
}

function getRatingColorHex(rating: number): string {
  if (rating >= 4.0) return "#04eaaa";
  if (rating >= 3.0) return "#f59e0b";
  return "#ef4444";
}

type RatingTier = "high" | "average" | "low";

interface DriverFilters {
  statuses: string[];
  ratingTiers: RatingTier[];
  zones: string[];
  tripsRange: [number, number];
}

const TRIPS_MIN = 0;
const TRIPS_MAX = 2000;

const DEFAULT_DRIVER_FILTERS: DriverFilters = {
  statuses: [],
  ratingTiers: [],
  zones: [],
  tripsRange: [TRIPS_MIN, TRIPS_MAX],
};

function hasActiveDriverFilters(filters: DriverFilters): boolean {
  const tr = filters.tripsRange || [TRIPS_MIN, TRIPS_MAX];
  return filters.statuses.length > 0 || filters.ratingTiers.length > 0 || filters.zones.length > 0 || tr[0] > TRIPS_MIN || tr[1] < TRIPS_MAX;
}

function getDriverFilterPills(filters: DriverFilters) {
  const pills: { key: string; label: string; field: keyof DriverFilters; value: string }[] = [];
  const statusLabels: Record<string, string> = { active: "Active", on_break: "On Break", off_duty: "Off Duty" };
  filters.statuses.forEach((s) => pills.push({ key: `status-${s}`, label: statusLabels[s] || s, field: "statuses", value: s }));
  const tierLabels: Record<RatingTier, string> = { high: "High (4+)", average: "Average (3–4)", low: "Low (<3)" };
  filters.ratingTiers.forEach((t) => pills.push({ key: `rating-${t}`, label: tierLabels[t], field: "ratingTiers", value: t }));
  filters.zones.forEach((z) => pills.push({ key: `zone-${z}`, label: z, field: "zones", value: z }));
  const tr = filters.tripsRange || [TRIPS_MIN, TRIPS_MAX];
  if (tr[0] > TRIPS_MIN || tr[1] < TRIPS_MAX) {
    pills.push({ key: "trips-range", label: `${tr[0]}–${tr[1]} trips`, field: "tripsRange", value: "" });
  }
  return pills;
}

function removeDriverFilterPill(filters: DriverFilters, field: keyof DriverFilters, value: string): DriverFilters {
  const next = { ...filters };
  if (field === "statuses") next.statuses = filters.statuses.filter((s) => s !== value);
  if (field === "ratingTiers") next.ratingTiers = filters.ratingTiers.filter((t) => t !== value);
  if (field === "zones") next.zones = filters.zones.filter((z) => z !== value);
  if (field === "tripsRange") next.tripsRange = [TRIPS_MIN, TRIPS_MAX];
  return next;
}

function getRatingTier(rating: number): RatingTier {
  if (rating >= 4.0) return "high";
  if (rating >= 3.0) return "average";
  return "low";
}

interface DriverData {
  id: string;
  name: string;
  email: string;
  license: string;
  status: string;
  rating: string;
  assignedVehicle: string;
  zone: string;
  totalTrips: number;
}

type SortColumn = "name" | "rating" | "status" | "zone" | "vehicle" | "trips";
type SortDirection = "asc" | "desc";

function sortDrivers(drivers: DriverData[], column: SortColumn, direction: SortDirection): DriverData[] {
  return [...drivers].sort((a, b) => {
    let cmp = 0;
    switch (column) {
      case "name": cmp = a.name.localeCompare(b.name); break;
      case "rating": cmp = parseFloat(a.rating) - parseFloat(b.rating); break;
      case "status": cmp = a.status.localeCompare(b.status); break;
      case "zone": cmp = a.zone.localeCompare(b.zone); break;
      case "vehicle": cmp = a.assignedVehicle.localeCompare(b.assignedVehicle); break;
      case "trips": cmp = a.totalTrips - b.totalTrips; break;
    }
    return direction === "asc" ? cmp : -cmp;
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
          direction === "asc" ? (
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

const RATING_TIER_OPTIONS: { value: RatingTier; label: string; color: string }[] = [
  { value: "high", label: "High (4.0+)", color: "#04eaaa" },
  { value: "average", label: "Average (3.0–3.9)", color: "#f59e0b" },
  { value: "low", label: "Low (< 3.0)", color: "#ef4444" },
];

const STATUS_OPTIONS: { value: string; label: string; color: string }[] = [
  { value: "active", label: "Active", color: "#04eaaa" },
  { value: "on_break", label: "On Break", color: "#f59e0b" },
  { value: "off_duty", label: "Off Duty", color: "#7A8D9A" },
];

export default function Drivers() {
  useDocumentTitle("Drivers");
  usePageEnter();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>(null);
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [filters, setFilters] = useState<DriverFilters>(DEFAULT_DRIVER_FILTERS);
  const [filterModalOpen, setFilterModalOpen] = useState(false);

  const { data: apiDrivers = [], isLoading: driversLoading } = useDrivers();
  const { data: response } = useVehicles('FLEET001', 1, 1000);
  const vehicles = response?.data || [];

  const drivers: DriverData[] = useMemo(() => apiDrivers.map((d: any, index: number) => {
    const assignedVehicle = vehicles.length > 0 ? vehicles[index % vehicles.length] : null;
    const zones = ["Zone A-12", "Zone B-04", "Zone C-18", "Zone D-05", "Zone E-15", "Zone F-11"];
    const statuses = ["active", "active", "active", "on_break", "off_duty"];

    return {
      id: `DRV-${String(d.id).padStart(3, '0')}`,
      name: d.name,
      email: d.email,
      license: index % 2 === 0 ? "CE" : "C",
      status: statuses[index % statuses.length],
      rating: (RATINGS[index % RATINGS.length]).toFixed(1),
      assignedVehicle: assignedVehicle?.vehicleIdentifier || `VEH-${String(index + 1).padStart(3, '0')}`,
      zone: zones[index % zones.length],
      totalTrips: 150 + index * 67,
    };
  }), [apiDrivers, vehicles]);

  const handleSort = useCallback((col: SortColumn) => {
    if (sortColumn === col) {
      if (sortDirection === "asc") {
        setSortDirection("desc");
      } else {
        setSortColumn(null);
        setSortDirection("asc");
      }
    } else {
      setSortColumn(col);
      setSortDirection("asc");
    }
  }, [sortColumn, sortDirection]);

  const filteredDrivers = useMemo(() => {
    let result = drivers;
    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter((d) =>
        d.name.toLowerCase().includes(q) || d.id.toLowerCase().includes(q)
      );
    }
    if (filters.statuses.length > 0) {
      result = result.filter((d) => filters.statuses.includes(d.status));
    }
    if (filters.ratingTiers.length > 0) {
      result = result.filter((d) => filters.ratingTiers.includes(getRatingTier(parseFloat(d.rating))));
    }
    if (filters.zones.length > 0) {
      result = result.filter((d) => filters.zones.includes(d.zone));
    }
    if (filters.tripsRange[0] > TRIPS_MIN || filters.tripsRange[1] < TRIPS_MAX) {
      result = result.filter((d) => d.totalTrips >= filters.tripsRange[0] && d.totalTrips <= filters.tripsRange[1]);
    }
    if (sortColumn) {
      result = sortDrivers(result, sortColumn, sortDirection);
    }
    return result;
  }, [drivers, searchQuery, filters, sortColumn, sortDirection]);

  const filterPills = useMemo(() => getDriverFilterPills(filters), [filters]);

  const totalPages = Math.ceil(filteredDrivers.length / ITEMS_PER_PAGE);
  const paginatedDrivers = filteredDrivers.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filters]);

  const zoneCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    drivers.forEach((d) => { counts[d.zone] = (counts[d.zone] || 0) + 1; });
    return counts;
  }, [drivers]);

  const statusCounts = useMemo(() => {
    const counts: Record<string, number> = { active: 0, on_break: 0, off_duty: 0 };
    drivers.forEach((d) => { counts[d.status] = (counts[d.status] || 0) + 1; });
    return counts;
  }, [drivers]);

  const ratingTierCounts = useMemo(() => {
    const counts: Record<RatingTier, number> = { high: 0, average: 0, low: 0 };
    drivers.forEach((d) => { counts[getRatingTier(parseFloat(d.rating))]++; });
    return counts;
  }, [drivers]);

  if (driversLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">Drivers</h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">Manage driver assignments and performance</p>
        </div>
        <Button data-testid="button-add-driver">
          <UserPlus className="w-4 h-4" weight="duotone" />
          Add Driver
        </Button>
      </header>

      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="tab-group">
          <button
            className={cn("tab-button", "active")}
            data-testid="tab-all-drivers"
          >
            <span className="inline-flex items-center gap-1">All Drivers <span className="font-display tabular-nums">({drivers.length})</span></span>
          </button>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="relative w-[22rem]">
              <MagnifyingGlass className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" weight="duotone" />
              <input
                type="search"
                placeholder="Search by Driver Name or ID"
                className="search-input w-full h-10 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-drivers"
                aria-label="Search drivers"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setFilterModalOpen(true)}
              className={cn(
                "relative",
                hasActiveDriverFilters(filters) && "border-eco-green-500/50 text-eco-green-500"
              )}
              data-testid="button-driver-filters"
            >
              <PhFaders weight="duotone" className="h-4 w-4" />
              {hasActiveDriverFilters(filters) && (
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
              onClick={() => setFilters(removeDriverFilterPill(filters, pill.field, pill.value))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60 hover:text-foreground transition-colors"
              data-testid={`pill-${pill.key}`}
            >
              {pill.label}
              <PhX weight="bold" className="w-3 h-3 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFilters(DEFAULT_DRIVER_FILTERS)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-1"
            data-testid="button-clear-all-filters"
          >
            Clear all
          </button>
        </div>
      )}

      {viewMode === "grid" ? (
        <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5 mb-8">
          {paginatedDrivers.map((driver) => {
            const status = driverStatusConfig[driver.status] || driverStatusConfig.active;
            return (
              <Card
                key={driver.id}
                className="p-5 rounded-lg cursor-pointer"
                data-testid={`card-driver-${driver.id}`}
              >
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2.5 font-semibold text-sm">
                    <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center shrink-0">
                      <span className="text-sm font-bold text-muted-foreground">
                        {driver.name.split(" ").map((n: string) => n[0]).join("")}
                      </span>
                    </div>
                    <div>
                      <span data-testid={`text-driver-name-${driver.id}`}>{driver.name}</span>
                      <p className="text-sm text-neutral-teal-300 mt-0.5">{driver.id}</p>
                    </div>
                  </div>
                  <span
                    className={cn("flex items-center gap-1 text-2xl font-bold font-display tabular-nums", getRatingColor(parseFloat(driver.rating)))}
                    data-testid={`text-rating-${driver.id}`}
                  >
                    {driver.rating}
                    <Star className="w-4 h-4" weight="duotone" />
                  </span>
                </div>

                <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-border/50">
                  <span className="text-sm text-neutral-teal-300">Status</span>
                  <span
                    className={cn(
                      "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
                      status.className
                    )}
                    data-testid={`badge-status-${driver.id}`}
                  >
                    {status.label}
                  </span>
                </div>

                <div className="space-y-2.5">
                  <div className="card-meta-row">
                    <span className="card-meta-icon">
                      <MapTrifold className="w-3.5 h-3.5" weight="duotone" />
                    </span>
                    <span className="card-meta-label">Zone</span>
                    <span className="card-meta-value">{driver.zone}</span>
                  </div>
                  <div className="card-meta-row">
                    <span className="card-meta-icon">
                      <Car className="w-3.5 h-3.5" weight="duotone" />
                    </span>
                    <span className="card-meta-label">Vehicle</span>
                    <span className="card-meta-value">{driver.assignedVehicle}</span>
                  </div>
                  <div className="card-meta-row">
                    <span className="card-meta-icon">
                      <Path className="w-3.5 h-3.5" weight="duotone" />
                    </span>
                    <span className="card-meta-label">Trips</span>
                    <span className="card-meta-value">{driver.totalTrips}</span>
                  </div>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card className="rounded-lg overflow-hidden mb-8">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <SortableHeader label="Driver" column="name" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Rating" column="rating" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Status" column="status" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Zone" column="zone" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Vehicle" column="vehicle" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                  <SortableHeader label="Trips" column="trips" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                </tr>
              </thead>
              <tbody>
                {paginatedDrivers.map((driver) => {
                  const status = driverStatusConfig[driver.status] || driverStatusConfig.active;
                  const ratingVal = parseFloat(driver.rating);
                  return (
                    <tr
                      key={driver.id}
                      className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
                      data-testid={`row-driver-${driver.id}`}
                    >
                      <td className="p-4 font-semibold text-sm">
                        <div className="flex items-center gap-2.5">
                          <div className="w-8 h-8 rounded-full bg-muted flex items-center justify-center shrink-0">
                            <span className="text-xs font-bold text-muted-foreground">
                              {driver.name.split(" ").map((n: string) => n[0]).join("")}
                            </span>
                          </div>
                          <div>
                            <span data-testid={`text-driver-name-${driver.id}`}>{driver.name}</span>
                            <p className="text-sm text-neutral-teal-300 font-normal">{driver.id}</p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span
                          className="inline-flex items-center gap-1 font-bold font-display tabular-nums"
                          style={{ color: getRatingColorHex(ratingVal) }}
                          data-testid={`text-rating-${driver.id}`}
                        >
                          {driver.rating}
                          <Star className="w-3.5 h-3.5 relative top-[-1px]" weight="duotone" />
                        </span>
                      </td>
                      <td className="p-4">
                        <span className={cn(
                          "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
                          status.className
                        )}>
                          {status.label}
                        </span>
                      </td>
                      <td className="p-4 text-neutral-teal-300 text-sm">{driver.zone}</td>
                      <td className="p-4 text-neutral-teal-300 text-sm">{driver.assignedVehicle}</td>
                      <td className="p-4 text-neutral-teal-300 text-sm tabular-nums">{driver.totalTrips}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {filteredDrivers.length === 0 && (
        <div className="text-center py-12">
          <PhUserCircle className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" weight="duotone" />
          <h3 className="text-xl font-bold mb-2">No drivers found</h3>
          <p className="text-muted-foreground">
            {searchQuery
              ? `No drivers match "${searchQuery}"`
              : "No drivers match the current filters"}
          </p>
        </div>
      )}

      {totalPages > 1 && (
        <VehiclePagination
          currentPage={currentPage}
          totalPages={totalPages}
          onPageChange={setCurrentPage}
        />
      )}

      <Dialog open={filterModalOpen} onOpenChange={(nextOpen) => { setFilterModalOpen(nextOpen); }}>
        <DialogContent className="sm:max-w-[640px] p-0 gap-0">
          <DialogHeader className="pl-6 pt-6 pb-4 border-b border-neutral-teal-800/50">
            <DialogTitle className="flex items-center gap-2 text-base font-semibold">
              <PhFaders weight="duotone" className="w-5 h-5 text-eco-green-500" />
              Filter Drivers
            </DialogTitle>
            <DialogDescription className="text-sm text-muted-foreground mt-2">
              Narrow down the driver list by status, rating, or zone.
            </DialogDescription>
          </DialogHeader>

          <DriverFilterBody
            drivers={drivers}
            filters={filters}
            statusCounts={statusCounts}
            ratingTierCounts={ratingTierCounts}
            zoneCounts={zoneCounts}
            onApply={(f) => { setFilters(f); setFilterModalOpen(false); }}
            onReset={() => setFilters(DEFAULT_DRIVER_FILTERS)}
          />
        </DialogContent>
      </Dialog>
    </div>
  );
}

function DriverFilterBody({
  drivers,
  filters,
  statusCounts,
  ratingTierCounts,
  zoneCounts,
  onApply,
  onReset,
}: {
  drivers: DriverData[];
  filters: DriverFilters;
  statusCounts: Record<string, number>;
  ratingTierCounts: Record<RatingTier, number>;
  zoneCounts: Record<string, number>;
  onApply: (f: DriverFilters) => void;
  onReset: () => void;
}) {
  const [draft, setDraft] = useState<DriverFilters>(filters);

  useEffect(() => {
    setDraft(filters);
  }, [filters]);

  const matchCount = useMemo(() => {
    let result = drivers;
    if (draft.statuses.length > 0) result = result.filter((d) => draft.statuses.includes(d.status));
    if (draft.ratingTiers.length > 0) result = result.filter((d) => draft.ratingTiers.includes(getRatingTier(parseFloat(d.rating))));
    if (draft.zones.length > 0) result = result.filter((d) => draft.zones.includes(d.zone));
    if (draft.tripsRange[0] > TRIPS_MIN || draft.tripsRange[1] < TRIPS_MAX) {
      result = result.filter((d) => d.totalTrips >= draft.tripsRange[0] && d.totalTrips <= draft.tripsRange[1]);
    }
    return result.length;
  }, [drivers, draft]);

  const zoneOptions = useMemo(() =>
    Object.entries(zoneCounts)
      .sort((a, b) => a[0].localeCompare(b[0]))
      .map(([value, count]) => ({ value, count })),
    [zoneCounts]
  );

  const toggleArray = <T extends string>(arr: T[], val: T): T[] =>
    arr.includes(val) ? arr.filter((v) => v !== val) : [...arr, val];

  return (
    <>
      <div>
        <div className="grid grid-cols-[160px_1fr] border-b border-neutral-teal-800/30">
          <div className="pl-6 pr-4 py-4 flex items-start">
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Status</span>
          </div>
          <div className="px-4 py-3">
            <div className="space-y-1">
              {STATUS_OPTIONS.map((opt) => {
                const isChecked = draft.statuses.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, statuses: toggleArray(prev.statuses, opt.value) }))}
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
              {RATING_TIER_OPTIONS.map((opt) => {
                const isChecked = draft.ratingTiers.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, ratingTiers: toggleArray(prev.ratingTiers, opt.value) }))}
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
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Zone</span>
          </div>
          <div className="px-4 py-3 max-h-[176px] overflow-y-auto scrollbar-thin">
            <div className="space-y-1">
              {zoneOptions.map((opt) => {
                const isChecked = draft.zones.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setDraft((prev) => ({ ...prev, zones: toggleArray(prev.zones, opt.value) }))}
                    className={cn(
                      "w-full flex items-center gap-3 px-3 py-2 rounded-md text-sm transition-colors",
                      isChecked ? "bg-eco-green-500/10 text-foreground" : "text-foreground hover:bg-muted/50"
                    )}
                    data-testid={`filter-zone-${opt.value}`}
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
            <span className="text-sm font-semibold text-muted-foreground tracking-[0.02em] pt-1.5">Trips</span>
          </div>
          <div className="px-4 py-3">
            <div className="flex items-center justify-end mb-3">
              <span className="font-display tabular-nums text-base text-muted-foreground">
                {draft.tripsRange[0]} — {draft.tripsRange[1]}
              </span>
            </div>
            <div className="relative h-10 flex items-center">
              <div className="absolute w-full h-1 rounded-full bg-neutral-teal-800" />
              <div
                className="absolute h-1 rounded-full"
                style={{
                  left: `${((draft.tripsRange[0] - TRIPS_MIN) / (TRIPS_MAX - TRIPS_MIN)) * 100}%`,
                  right: `${100 - ((draft.tripsRange[1] - TRIPS_MIN) / (TRIPS_MAX - TRIPS_MIN)) * 100}%`,
                  background: "linear-gradient(90deg, #04eaaa, #10a6de)",
                }}
              />
              <input
                type="range"
                min={TRIPS_MIN}
                max={TRIPS_MAX}
                step={10}
                value={draft.tripsRange[0]}
                onChange={(e) => {
                  const val = Math.min(Number(e.target.value), draft.tripsRange[1]);
                  setDraft((prev) => ({ ...prev, tripsRange: [val, prev.tripsRange[1]] }));
                }}
                className="range-thumb absolute w-full"
                data-testid="slider-trips-min"
              />
              <input
                type="range"
                min={TRIPS_MIN}
                max={TRIPS_MAX}
                step={10}
                value={draft.tripsRange[1]}
                onChange={(e) => {
                  const val = Math.max(Number(e.target.value), draft.tripsRange[0]);
                  setDraft((prev) => ({ ...prev, tripsRange: [prev.tripsRange[0], val] }));
                }}
                className="range-thumb absolute w-full"
                data-testid="slider-trips-max"
              />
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
            {matchCount} driver{matchCount !== 1 ? "s" : ""}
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
