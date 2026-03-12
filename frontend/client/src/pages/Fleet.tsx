import { useState, useEffect, useMemo, useCallback } from "react";
import { useLocation } from "wouter";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { VehiclePagination } from "@/components/ui/VehiclePagination";
import {
  FleetFilterModal,
  hasActiveFilters,
  applyFleetFilters,
  getActiveFilterPills,
  removeFilterPill,
  DEFAULT_FILTERS,
  type FleetFilters,
} from "@/components/fleet/FleetFilterModal";
import { AddVehicleModal } from "@/components/fleet/AddVehicleModal";
import { ImportVehiclesModal } from "@/components/fleet/ImportVehiclesModal";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  Search,
  LayoutGrid,
  List,
} from "lucide-react";
import {
  Car as PhCar,
  MapTrifold,
  UserCircle as PhUserCircle,
  UploadSimple,
  Plus as PhPlus,
  Info as PhInfo,
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowsDownUp as PhArrowsDownUp,
  Faders as PhFaders,
  X as PhX,
  Sparkle as PhSparkle,
} from "@phosphor-icons/react";
import {
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@/components/ui/tooltip";
import { getVehicleImageUrl } from "@/lib/vehicleImages";
import { useVehicles } from "@/hooks/useApi";
import type { Vehicle } from "@/shared/types";

export function formatRelativeTime(dateString?: string): string {
  if (!dateString) return "Unknown";
  const diff = Date.now() - new Date(dateString).getTime();
  const hours = diff / (1000 * 60 * 60);
  if (hours > 24) {
    return `${Math.floor(hours / 24)}d ago`;
  }
  if (hours >= 1) {
    return `${Math.floor(hours)}h ago`;
  }
  const mins = Math.floor(hours * 60);
  return `${Math.max(0, mins)}m ago`;
}

function searchVehicles(vehicles: Vehicle[], searchQuery: string): Vehicle[] {
  if (!searchQuery.trim()) return vehicles;
  const query = searchQuery.toLowerCase();
  return vehicles.filter(v =>
    (v.licensePlate || '').toLowerCase().includes(query) ||
    (v.zone || '').toLowerCase().includes(query)
  );
}

const ITEMS_PER_PAGE = 20;

function getBatteryColor(percentage: number): string {
  if (percentage <= 20) return "#ef4444";
  if (percentage <= 40) return "#f59e0b";
  return "#04eaaa";
}

function getStatusBadge(vehicle: Vehicle) {
  if (vehicle.currentSoc <= 20) return { label: "Critical", variant: "critical" as const };
  if (vehicle.currentSoc <= 40) return { label: "Low", variant: "low" as const };
  return { label: "Healthy", variant: "healthy" as const };
}

const badgeStyles = {
  critical: "bg-red-500/10 text-red-500 border-red-500/25",
  low: "bg-volt-warning/15 text-volt-warning border-volt-warning/20",
  healthy: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20",
};

const serviceItems = [
  "Brake inspection",
  "Tire rotation",
  "Battery health check",
  "Coolant flush",
  "Cabin air filter",
  "Wiper blade replacement",
  "Suspension check",
  "Wheel alignment",
];

function getServiceStatus(vehicle: Vehicle) {
  const hash = String(vehicle.id).split("").reduce((a, c) => a + c.charCodeAt(0), 0);
  const daysSince = (hash * 7 + 3) % 120;
  const lastServiceItem = serviceItems[hash % serviceItems.length];

  const lastServiceDate = new Date();
  lastServiceDate.setDate(lastServiceDate.getDate() - daysSince);

  let status: "up-to-date" | "due-soon" | "overdue";
  let label: string;
  let color: string;
  let description: string;
  let dueDate: string | null = null;
  let servicesRequired: string[] = [];

  if (vehicle.status === "maintenance") {
    status = "overdue";
    label = "Overdue";
    color = "#ef4444";
    const overdueDate = new Date();
    overdueDate.setDate(overdueDate.getDate() - (daysSince - 90));
    dueDate = overdueDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    const numServices = 1 + (hash % 3);
    for (let i = 0; i < numServices; i++) {
      servicesRequired.push(serviceItems[(hash + i * 3) % serviceItems.length]);
    }
    description = `${servicesRequired.length} service${servicesRequired.length > 1 ? "s" : ""} overdue`;
  } else if (daysSince > 90) {
    status = "due-soon";
    label = "Due Soon";
    color = "#f59e0b";
    const dueSoonDate = new Date();
    dueSoonDate.setDate(dueSoonDate.getDate() + (120 - daysSince));
    dueDate = dueSoonDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });
    const numServices = 1 + ((hash + 1) % 3);
    for (let i = 0; i < numServices; i++) {
      servicesRequired.push(serviceItems[(hash + i * 3 + 1) % serviceItems.length]);
    }
    description = `Service due in ${120 - daysSince} days`;
  } else {
    status = "up-to-date";
    label = "Up to Date";
    color = "";
    description = "No service needed";
  }

  return {
    status,
    label,
    color,
    description,
    lastServiceDate: lastServiceDate.toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" }),
    lastServiceItem,
    dueDate,
    servicesRequired,
    daysSince,
  };
}

export function VehicleCardItem({ vehicle, onClick }: { vehicle: Vehicle; onClick?: () => void }) {
  const { currentSoc, zone, driver } = vehicle;
  const badge = getStatusBadge(vehicle);
  const serviceInfo = getServiceStatus(vehicle);

  return (
    <Card
      className="p-5 rounded-lg cursor-pointer"
      onClick={onClick}
      data-testid={`card-vehicle-${vehicle.id}`}
    >
      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2.5 font-semibold text-sm">
          <div className="w-16 h-10 rounded-sm overflow-hidden shrink-0">
            <img
              src={getVehicleImageUrl(vehicle.id)}
              alt={vehicle.vehicleIdentifier}
              className="w-full h-full object-cover"
              loading="lazy"
              data-testid={`img-vehicle-${vehicle.id}`}
            />
          </div>
          <span data-testid={`text-vehicle-id-${vehicle.id}`}>{vehicle.vehicleIdentifier}</span>
        </div>
        <span
          className="text-2xl font-bold font-display tabular-nums"
          style={{ color: getBatteryColor(currentSoc) }}
          data-testid={`text-battery-${vehicle.id}`}
        >
          {Math.round(currentSoc)}%
        </span>
      </div>
      <div className="flex items-baseline justify-between mb-4 pb-4 border-b border-border/50">
        <span className="text-sm text-neutral-teal-300">Charge Status</span>
        <span
          className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
            badgeStyles[badge.variant]
          )}
          data-testid={`badge-status-${vehicle.id}`}
        >
          {badge.label}
        </span>
      </div>
      <div className="space-y-2.5">
        <div className="card-meta-row">
          <span className="card-meta-icon">
            <MapTrifold className="w-3.5 h-3.5" weight="duotone" />
          </span>
          <span className="card-meta-label">Zone</span>
          <span className="card-meta-value">{zone || "Unknown"}</span>
        </div>
        <div className="card-meta-row">
          <span className="card-meta-icon">
            <PhUserCircle className="w-3.5 h-3.5" weight="duotone" />
          </span>
          <span className="card-meta-label">Driver</span>
          <span className="card-meta-value">{driver?.name || "Unassigned"}</span>
        </div>
        <Tooltip>
          <TooltipTrigger asChild>
            <div className="card-meta-row cursor-default">
              <span className="card-meta-icon">
                <span
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: serviceInfo.color || "currentColor" }}
                />
              </span>
              <span className="card-meta-label">Service</span>
              <span
                className="card-meta-value"
                style={serviceInfo.color ? { color: serviceInfo.color } : undefined}
              >
                {serviceInfo.label}
              </span>
            </div>
          </TooltipTrigger>
          <TooltipContent side="top" className="voltlink-data-tooltip min-w-[220px] !p-0 !rounded-sm">
            <div className="px-3 pt-2.5 pb-2.5">
              <span className="vdt-emphasis text-sm font-bold font-heading" style={{ color: serviceInfo.color }}>{serviceInfo.description}</span>
              <div className="vdt-divider pt-2.5 mt-2.5">
                {serviceInfo.status === "up-to-date" ? (
                  <div className="grid gap-y-1.5" style={{ gridTemplateColumns: "auto 1fr" }}>
                    <span className="vdt-muted text-sm pr-6">Last Serviced</span>
                    <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.lastServiceDate}</span>
                    <span className="vdt-muted text-sm pr-6">Service Done</span>
                    <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.lastServiceItem}</span>
                  </div>
                ) : (
                  <div className="grid gap-y-1.5" style={{ gridTemplateColumns: "auto 1fr" }}>
                    <span className="vdt-muted text-sm pr-6">Due Date</span>
                    <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.dueDate}</span>
                    <span className="vdt-muted text-sm pr-6 self-start">Service Required</span>
                    <div className="flex flex-col gap-0.5">
                      {serviceInfo.servicesRequired.map((svc, i) => (
                        <span key={i} className="vdt-value text-sm font-semibold font-heading">{svc}</span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="vdt-divider pt-2 mt-2 flex items-center gap-1.5">
                <PhSparkle weight="duotone" className="w-3.5 h-3.5 text-eco-green-500 shrink-0" />
                <span className="text-sm text-eco-green-500/80 font-semibold tracking-wide">Recommended by Smart AI Engine</span>
              </div>
            </div>
          </TooltipContent>
        </Tooltip>
      </div>
    </Card>
  );
}

function VehicleListRow({ vehicle, onClick }: { vehicle: Vehicle; onClick?: () => void }) {
  const { currentSoc, zone, driver, status, lastLocationUpdate, batteryCapacityKwh, efficiencyKmPerKwh } = vehicle;
  const badge = getStatusBadge(vehicle);
  const estimatedRange = Math.round((currentSoc * batteryCapacityKwh * efficiencyKmPerKwh) / 100);
  const lastCharged = formatRelativeTime(lastLocationUpdate);
  const serviceInfo = getServiceStatus(vehicle);

  return (
    <tr
      className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
      onClick={onClick}
      data-testid={`row-vehicle-${vehicle.id}`}
    >
      <td className="p-4 font-semibold text-sm">
        <div className="flex items-center gap-2">
          <div className="w-16 h-10 rounded-sm overflow-hidden shrink-0">
            <img
              src={getVehicleImageUrl(vehicle.id)}
              alt={vehicle.vehicleIdentifier}
              className="w-full h-full object-cover"
              loading="lazy"
            />
          </div>
          {vehicle.vehicleIdentifier}
        </div>
      </td>
      <td className="p-4">
        <div className="flex items-center gap-2">
          <span className="font-bold font-display tabular-nums" style={{ color: getBatteryColor(currentSoc) }}>
            {Math.round(currentSoc)}%
          </span>
          <span className={cn(
            "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
            badgeStyles[badge.variant]
          )}>
            {badge.label}
          </span>
        </div>
      </td>
      <td className="p-4 text-neutral-teal-300 text-sm tabular-nums">
        ~{estimatedRange} km
      </td>
      <td className="p-4 text-neutral-teal-300 text-sm">{zone || "Unknown"}</td>
      <td className="p-4 text-neutral-teal-300 text-sm">{driver?.name || "Unassigned"}</td>
      <td className="p-4">
        <div className="flex items-center gap-2 text-sm">
          <span className="w-6 h-6 rounded-md bg-muted/50 flex items-center justify-center flex-shrink-0">
            <span
              className="w-2 h-2 rounded-full"
              style={{ backgroundColor: serviceInfo.color || "currentColor" }}
            />
          </span>
          <span
            className="font-medium"
            style={serviceInfo.color ? { color: serviceInfo.color } : undefined}
          >
            {serviceInfo.label}
          </span>
          <Tooltip>
            <TooltipTrigger asChild>
              <button
                className="text-muted-foreground hover:text-foreground transition-colors"
                onClick={(e) => e.stopPropagation()}
                data-testid={`button-service-info-${vehicle.id}`}
              >
                <PhInfo className="w-4 h-4" weight="duotone" />
              </button>
            </TooltipTrigger>
            <TooltipContent side="top" className="voltlink-data-tooltip min-w-[220px] !p-0 !rounded-sm">
              <div className="px-3 pt-2.5 pb-2.5">
                <span className="vdt-emphasis text-sm font-bold font-heading" style={{ color: serviceInfo.color }}>{serviceInfo.description}</span>
                <div className="vdt-divider pt-2.5 mt-2.5">
                  {serviceInfo.status === "up-to-date" ? (
                    <div className="grid gap-y-1.5" style={{ gridTemplateColumns: "auto 1fr" }}>
                      <span className="vdt-muted text-sm pr-6">Last Serviced</span>
                      <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.lastServiceDate}</span>
                      <span className="vdt-muted text-sm pr-6">Service Done</span>
                      <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.lastServiceItem}</span>
                    </div>
                  ) : (
                    <div className="grid gap-y-1.5" style={{ gridTemplateColumns: "auto 1fr" }}>
                      <span className="vdt-muted text-sm pr-6">Due Date</span>
                      <span className="vdt-value text-sm font-semibold font-heading">{serviceInfo.dueDate}</span>
                      <span className="vdt-muted text-sm pr-6 self-start">Service Required</span>
                      <div className="flex flex-col gap-0.5">
                        {serviceInfo.servicesRequired.map((svc, i) => (
                          <span key={i} className="vdt-value text-sm font-semibold font-heading">{svc}</span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
                <div className="vdt-divider pt-2 mt-2 flex items-center gap-1.5">
                  <PhSparkle weight="duotone" className="w-3.5 h-3.5 text-eco-green-500 shrink-0" />
                  <span className="text-sm text-eco-green-500/80 font-semibold tracking-wide">Recommended by Smart AI Engine</span>
                </div>
              </div>
            </TooltipContent>
          </Tooltip>
        </div>
      </td>
      <td className="p-4 text-neutral-teal-300 text-sm">{lastCharged}</td>
    </tr>
  );
}

type SortColumn = "vehicle" | "battery" | "range" | "zone" | "driver" | "service" | "lastCharged";
type SortDirection = "asc" | "desc";

const serviceStatusOrder = { "overdue": 0, "due-soon": 1, "up-to-date": 2 };

function sortVehicles(vehicles: Vehicle[], column: SortColumn, direction: SortDirection): Vehicle[] {
  return [...vehicles].sort((a, b) => {
    let cmp = 0;
    switch (column) {
      case "vehicle":
        cmp = String(a.id).localeCompare(String(b.id));
        break;
      case "battery":
        cmp = a.currentSoc - b.currentSoc;
        break;
      case "range": {
        const rangeA = (a.currentSoc * a.batteryCapacityKwh * a.efficiencyKmPerKwh) / 100;
        const rangeB = (b.currentSoc * b.batteryCapacityKwh * b.efficiencyKmPerKwh) / 100;
        cmp = rangeA - rangeB;
        break;
      }
      case "zone":
        cmp = (a.zone || "").localeCompare(b.zone || "");
        break;
      case "driver":
        cmp = (a.driver?.name || "").localeCompare(b.driver?.name || "");
        break;
      case "service": {
        const sA = getServiceStatus(a);
        const sB = getServiceStatus(b);
        cmp = serviceStatusOrder[sA.status] - serviceStatusOrder[sB.status];
        break;
      }
      case "lastCharged": {
        const tA = a.lastLocationUpdate ? new Date(a.lastLocationUpdate).getTime() : 0;
        const tB = b.lastLocationUpdate ? new Date(b.lastLocationUpdate).getTime() : 0;
        cmp = tA - tB;
        break;
      }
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

function getInitialFilters(): FleetFilters {
  const params = new URLSearchParams(window.location.search);
  const filter = params.get("filter");
  if (filter === "battery-critical") {
    return { ...DEFAULT_FILTERS, batteryStatuses: ["critical"] };
  }
  if (filter === "attention-required") {
    return { ...DEFAULT_FILTERS, serviceStatuses: ["due-soon", "overdue"] };
  }
  return DEFAULT_FILTERS;
}

export default function Fleet() {
  useDocumentTitle("Vehicle Management");
  usePageEnter();
  const [, navigate] = useLocation();
  const [searchQuery, setSearchQuery] = useState("");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [activeTab, setActiveTab] = useState<"active" | "inactive">("active");
  const [currentPage, setCurrentPage] = useState(1);
  const [sortColumn, setSortColumn] = useState<SortColumn | null>("battery");
  const [sortDirection, setSortDirection] = useState<SortDirection>("asc");
  const [fleetFilters, setFleetFilters] = useState<FleetFilters>(getInitialFilters);
  const [filterModalOpen, setFilterModalOpen] = useState(false);
  const [addVehicleOpen, setAddVehicleOpen] = useState(false);
  const [importVehiclesOpen, setImportVehiclesOpen] = useState(false);
  const { data: allResponse } = useVehicles('FLEET001', 1, 200);

  const allVehicles = allResponse?.data || [];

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

  const filteredVehicles = useMemo(() => {
    let filtered = searchVehicles(allVehicles, searchQuery);
    filtered = applyFleetFilters(filtered, fleetFilters);
    if (sortColumn) {
      return sortVehicles(filtered, sortColumn, sortDirection);
    }
    return filtered;
  }, [allVehicles, searchQuery, fleetFilters, sortColumn, sortDirection]);

  const filterPills = useMemo(() => getActiveFilterPills(fleetFilters), [fleetFilters]);

  const totalPages = Math.max(1, Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE));
  const paginatedVehicles = filteredVehicles.slice((currentPage - 1) * ITEMS_PER_PAGE, currentPage * ITEMS_PER_PAGE);

  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, fleetFilters]);

  const handleVehicleClick = (vehicleId: string) => {
    navigate(`/fleet/${vehicleId}`);
  };

  return (
    <div className="page-container">
      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-fleet-title">
            Vehicle Management
          </h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
            Manage fleet vehicles, assignments, and maintenance
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="outline" onClick={() => setImportVehiclesOpen(true)} data-testid="button-import">
            <UploadSimple className="w-4 h-4" weight="bold" />
            Import
          </Button>
          <Button onClick={() => setAddVehicleOpen(true)} data-testid="button-add-vehicle">
            <PhPlus className="w-4 h-4" weight="bold" />
            Add Vehicle
          </Button>
        </div>
      </header>

      <div className="flex items-center justify-between mb-6 gap-3">
        <div className="tab-group">
          <button
            className={cn("tab-button", activeTab === "active" && "active")}
            onClick={() => setActiveTab("active")}
            data-testid="tab-active"
          >
            <span className="inline-flex items-center gap-1">In Fleet <span className="font-display tabular-nums">({allVehicles.length})</span></span>
          </button>
          <button
            className={cn("tab-button", activeTab === "inactive" && "active")}
            onClick={() => setActiveTab("inactive")}
            data-testid="tab-inactive"
          >
            <span className="inline-flex items-center gap-1">Decommissioned <span className="font-display tabular-nums">(0)</span></span>
          </button>
        </div>

        <div className="flex items-center gap-6">
          <div className="flex items-center gap-2">
            <div className="relative w-[22rem]">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
              <input
                type="search"
                placeholder="Search by Number Plate or Driver"
                className="search-input w-full h-10 text-sm"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                data-testid="input-search-vehicles"
                aria-label="Search vehicles by number plate or zone"
              />
            </div>

            <Button
              variant="outline"
              size="icon"
              onClick={() => setFilterModalOpen(true)}
              className={cn(
                "relative",
                hasActiveFilters(fleetFilters) && "border-eco-green-500/50 text-eco-green-500"
              )}
              data-testid="button-fleet-filters"
              aria-label={hasActiveFilters(fleetFilters) ? "Filters (active)" : "Filters"}
            >
              <PhFaders weight="duotone" className="h-4 w-4" aria-hidden="true" />
              {hasActiveFilters(fleetFilters) && (
                <span className="absolute -top-1 -right-1 w-2 h-2 rounded-full bg-eco-green-500" aria-hidden="true" />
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
              onClick={() => setFleetFilters(removeFilterPill(fleetFilters, pill.field, pill.value))}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium bg-neutral-teal-800/60 text-neutral-teal-300 hover:bg-neutral-teal-700/60 hover:text-foreground transition-colors"
              data-testid={`pill-${pill.key}`}
            >
              {pill.label}
              <PhX weight="bold" className="w-3 h-3 opacity-60" />
            </button>
          ))}
          <button
            type="button"
            onClick={() => setFleetFilters(DEFAULT_FILTERS)}
            className="text-xs text-muted-foreground hover:text-foreground transition-colors ml-1"
            data-testid="button-clear-all-filters"
          >
            Clear all
          </button>
        </div>
      )}

      {activeTab === "active" ? (
        <>
          {viewMode === "grid" ? (
            <div className="vehicles-grid mb-8">
              {paginatedVehicles.map((vehicle) => (
                <VehicleCardItem
                  key={vehicle.id}
                  vehicle={vehicle}
                  onClick={() => handleVehicleClick(vehicle.id)}
                />
              ))}
            </div>
          ) : (
            <Card className="rounded-lg overflow-hidden mb-8">
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-border/50">
                      <SortableHeader label="Vehicle" column="vehicle" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Charge Status" column="battery" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Range" column="range" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Zone" column="zone" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Driver" column="driver" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Service" column="service" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                      <SortableHeader label="Last Charged" column="lastCharged" activeColumn={sortColumn} direction={sortDirection} onSort={handleSort} />
                    </tr>
                  </thead>
                  <tbody>
                    {paginatedVehicles.map((vehicle) => (
                      <VehicleListRow
                        key={vehicle.id}
                        vehicle={vehicle}
                        onClick={() => handleVehicleClick(vehicle.id)}
                      />
                    ))}
                  </tbody>
                </table>
              </div>
            </Card>
          )}

          {filteredVehicles.length === 0 && (
            <div className="text-center py-12">
              <PhCar className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" weight="duotone" />
              <h3 className="text-xl font-bold mb-2">No vehicles found</h3>
              <p className="text-muted-foreground">
                {searchQuery
                  ? `No vehicles match "${searchQuery}"`
                  : "No vehicles in this status"}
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
        </>
      ) : (
        <div className="text-center py-16" data-testid="inactive-tab-empty">
          <PhCar className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" weight="duotone" />
          <h3 className="text-xl font-bold mb-2">No decommissioned vehicles</h3>
          <p className="text-muted-foreground">
            All vehicles are currently in the fleet
          </p>
        </div>
      )}
      <FleetFilterModal
        open={filterModalOpen}
        onOpenChange={setFilterModalOpen}
        vehicles={allVehicles}
        filters={fleetFilters}
        onApply={setFleetFilters}
      />
      <AddVehicleModal open={addVehicleOpen} onOpenChange={setAddVehicleOpen} existingPlates={allVehicles.map((v) => v.licensePlate || "")} />
      <ImportVehiclesModal open={importVehiclesOpen} onOpenChange={setImportVehiclesOpen} />
    </div>
  );
}
