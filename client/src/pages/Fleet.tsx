import { useState, useEffect, useMemo } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { FilterDropdown } from "@/components/ui/FilterDropdown";
import { VehiclePagination } from "@/components/ui/VehiclePagination";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import {
  Search,
  Car,
  MapPin,
  Clock,
  Zap,
  Navigation,
  Upload,
  Plus,
  LayoutGrid,
  List,
} from "lucide-react";
import {
  mockVehiclesExtended,
  filterVehiclesExtended,
  getExtendedFilterCounts,
} from "@/shared/mock-data";
import type { ExtendedVehicle } from "@/shared/mock-data";

const ITEMS_PER_PAGE = 8;

const statusConfig = {
  critical: { label: "CRITICAL", class: "badge-critical", color: "#ef4444" },
  low: { label: "LOW", class: "badge-warning", color: "#f97316" },
  healthy: { label: "GOOD", class: "badge-success", color: "#04eaaa" },
};

function VehicleCardItem({ vehicle, onClick }: { vehicle: ExtendedVehicle; onClick?: () => void }) {
  const { battery, range, location, driver, status, lastUpdate } = vehicle;
  const config = statusConfig[battery.status];

  return (
    <div
      className="card-with-corners cursor-pointer transition-all duration-300 hover:shadow-card-hover"
      onClick={onClick}
      data-testid={`card-vehicle-${vehicle.id}`}
    >
      <div className="corner-accents" />

      <div className="flex items-center justify-between mb-4">
        <div className="flex items-center gap-2">
          <Car className="w-5 h-5 text-muted-foreground" />
          <span className="font-bold text-lg" data-testid={`text-vehicle-id-${vehicle.id}`}>{vehicle.id}</span>
        </div>
        <span className={config.class} data-testid={`badge-status-${vehicle.id}`}>
          {config.label}
        </span>
      </div>

      <div className="mb-6">
        <div className="text-xs text-muted-foreground mb-1">Battery</div>
        <div
          className="text-5xl font-black"
          style={{ color: config.color }}
          data-testid={`text-battery-${vehicle.id}`}
        >
          {battery.percentage}%
        </div>
      </div>

      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-sm">
          <MapPin className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground">{location.zone}</span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Zap className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground">
            Range: ~{range.estimated} {range.unit}
          </span>
        </div>

        <div className="flex items-center gap-2 text-sm">
          <Navigation className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground font-mono text-xs">
            {location.coordinates.lat.toFixed(4)}, {location.coordinates.lng.toFixed(4)}
          </span>
        </div>

        {driver && (
          <div className="flex items-center gap-2 text-sm">
            <span className="text-muted-foreground">Driver: {driver.name}</span>
          </div>
        )}

        <div className="flex items-center gap-2 text-sm">
          <Clock className="w-4 h-4 text-muted-foreground flex-shrink-0" />
          <span className="text-muted-foreground">Last update: {lastUpdate}</span>
        </div>

        <div className="flex items-center gap-2 text-sm pt-2">
          <div
            className={`w-2 h-2 rounded-full ${
              status === "in-service"
                ? "bg-green-500"
                : status === "maintenance"
                ? "bg-orange-500"
                : "bg-gray-500"
            }`}
          />
          <span
            className={
              status === "in-service"
                ? "text-green-500"
                : status === "maintenance"
                ? "text-orange-500"
                : "text-gray-500"
            }
          >
            {status === "in-service"
              ? "In Service"
              : status === "maintenance"
              ? "Maintenance"
              : "Offline"}
          </span>
        </div>
      </div>
    </div>
  );
}

function VehicleListRow({ vehicle, onClick }: { vehicle: ExtendedVehicle; onClick?: () => void }) {
  const { battery, range, location, driver, status, lastUpdate } = vehicle;
  const config = statusConfig[battery.status];

  return (
    <tr
      className="border-b border-border/30 hover:bg-muted/30 transition-colors cursor-pointer"
      onClick={onClick}
      data-testid={`row-vehicle-${vehicle.id}`}
    >
      <td className="p-4 font-semibold font-mono text-sm">
        <div className="flex items-center gap-2">
          <Car className="w-4 h-4 text-muted-foreground" />
          {vehicle.id}
        </div>
      </td>
      <td className="p-4">
        <span className={config.class}>{config.label}</span>
      </td>
      <td className="p-4">
        <span className="font-bold" style={{ color: config.color }}>
          {battery.percentage}%
        </span>
      </td>
      <td className="p-4 text-muted-foreground text-xs">
        ~{range.estimated} {range.unit}
      </td>
      <td className="p-4 text-muted-foreground text-xs">{location.zone}</td>
      <td className="p-4 text-muted-foreground text-xs">{driver?.name || "—"}</td>
      <td className="p-4">
        <div className="flex items-center gap-2 text-xs">
          <div
            className={`w-1.5 h-1.5 rounded-full ${
              status === "in-service" ? "bg-green-500" : status === "maintenance" ? "bg-orange-500" : "bg-gray-500"
            }`}
          />
          <span className="text-muted-foreground">
            {status === "in-service" ? "In Service" : status === "maintenance" ? "Maintenance" : "Offline"}
          </span>
        </div>
      </td>
      <td className="p-4 text-muted-foreground text-xs font-mono">{lastUpdate}</td>
    </tr>
  );
}

export default function Fleet() {
  useDocumentTitle("Vehicle Management");
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilter, setActiveFilter] = useState<"all" | "critical" | "low" | "healthy">("all");
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [currentPage, setCurrentPage] = useState(1);

  const filteredVehicles = useMemo(() => {
    return filterVehiclesExtended(mockVehiclesExtended, activeFilter, searchQuery);
  }, [activeFilter, searchQuery]);

  const filterCounts = useMemo(() => getExtendedFilterCounts(mockVehiclesExtended), []);

  const totalPages = Math.ceil(filteredVehicles.length / ITEMS_PER_PAGE);
  const paginatedVehicles = filteredVehicles.slice(
    (currentPage - 1) * ITEMS_PER_PAGE,
    currentPage * ITEMS_PER_PAGE
  );

  useEffect(() => {
    setCurrentPage(1);
  }, [activeFilter, searchQuery]);

  const handleVehicleClick = (vehicleId: string) => {
    console.log("Vehicle clicked:", vehicleId);
  };

  return (
    <div className="page-container">
      <header className="mb-8">
        <h1 className="text-4xl font-black mb-2" data-testid="text-fleet-title">
          Vehicle Management
        </h1>
        <p className="text-sm text-muted-foreground">
          Manage fleet vehicles, assignments, and maintenance
        </p>
      </header>

      <div className="flex items-center justify-between mb-6 flex-wrap gap-4">
        <div className="flex items-center gap-3">
          <div className="relative w-96 max-w-full">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
            <input
              type="search"
              placeholder="Search vehicles..."
              className="search-input w-full"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              data-testid="input-search-vehicles"
            />
          </div>

          <FilterDropdown
            activeFilter={activeFilter}
            onFilterChange={setActiveFilter}
            counts={filterCounts}
          />
        </div>

        <div className="flex items-center gap-3">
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

          <button className="btn-secondary" data-testid="button-import">
            <Upload className="w-4 h-4" />
            Import
          </button>

          <button className="btn-primary" data-testid="button-add-vehicle">
            <Plus className="w-4 h-4" />
            Add Vehicle
          </button>
        </div>
      </div>

      <div className="flex items-center gap-2 mb-6">
        <Car className="w-5 h-5 text-muted-foreground" />
        <span className="text-lg font-bold" data-testid="text-vehicle-count">
          {filteredVehicles.length} Vehicle{filteredVehicles.length !== 1 ? "s" : ""}
        </span>
        {activeFilter !== "all" && (
          <span className="text-sm text-muted-foreground">({activeFilter})</span>
        )}
      </div>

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
        <Card className="rounded-xl overflow-hidden mb-8">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border/50">
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Vehicle</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Status</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Battery</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Range</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Zone</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Driver</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Service</th>
                  <th className="text-left p-4 text-xs font-semibold uppercase tracking-wider text-muted-foreground">Last Update</th>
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
          <Car className="w-16 h-16 text-muted-foreground mx-auto mb-4 opacity-50" />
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
    </div>
  );
}
