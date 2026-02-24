import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { VehicleCard } from "@/components/data-display/VehicleCard";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { RecommendationCard } from "@/components/data-display/RecommendationCard";
import { Card } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Search, Car, Filter, Zap, MapPin, Navigation, Loader2 } from "lucide-react";
import { useVehicles, useRecommendations } from "@/hooks/useApi";
import type { Vehicle } from "@/shared/types";

export default function Fleet() {
  useDocumentTitle("Fleet Management");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");
  const [selectedVehicle, setSelectedVehicle] = useState<Vehicle | null>(null);

  const { data: vehicles = [], isLoading } = useVehicles();
  const { data: recommendations = [] } = useRecommendations();

  const filteredVehicles = vehicles.filter((v) => {
    const matchesSearch = v.vehicleIdentifier
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchesStatus =
      statusFilter === "all" || v.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const vehicleRecs = selectedVehicle
    ? recommendations.filter((r) => r.vehicleId === selectedVehicle.id)
    : [];

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="p-8 space-y-8 max-w-[1600px] mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight" data-testid="text-fleet-title">
            Fleet Management
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Monitor and manage your entire EV fleet
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-4">
          <div className="relative flex-1 min-w-[200px] max-w-sm">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none z-10" />
            <input
              placeholder="Search vehicles..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="search-input"
              data-testid="input-search-vehicles"
            />
          </div>
          <Select value={statusFilter} onValueChange={setStatusFilter}>
            <SelectTrigger className="w-[160px] rounded-xl" data-testid="select-status-filter">
              <Filter className="w-3 h-3 mr-1.5" />
              <SelectValue placeholder="Status" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Status</SelectItem>
              <SelectItem value="active">Active</SelectItem>
              <SelectItem value="charging">Charging</SelectItem>
              <SelectItem value="idle">Idle</SelectItem>
              <SelectItem value="maintenance">Maintenance</SelectItem>
            </SelectContent>
          </Select>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            <div className="flex items-center justify-between gap-2 mb-5">
              <div className="flex items-center gap-2.5">
                <Car className="w-4 h-4 text-muted-foreground" />
                <span className="text-base font-semibold">
                  {filteredVehicles.length} Vehicles
                </span>
              </div>
            </div>
            {filteredVehicles.length > 0 ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {filteredVehicles.map((vehicle, i) => (
                  <VehicleCard
                    key={vehicle.id}
                    vehicle={vehicle}
                    index={i}
                    isSelected={selectedVehicle?.id === vehicle.id}
                    onClick={() =>
                      setSelectedVehicle(
                        selectedVehicle?.id === vehicle.id ? null : vehicle
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="text-center py-20">
                <Car className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-20" />
                <p className="text-sm text-muted-foreground">No vehicles found</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Try adjusting your search or filters
                </p>
              </div>
            )}
          </div>

          <div className="space-y-6">
            {selectedVehicle ? (
              <>
                <Card className="p-6 rounded-xl" data-testid="card-vehicle-detail">
                  <div className="flex items-center gap-3.5 mb-5">
                    <div className="w-11 h-11 rounded-xl bg-eco-green-500/10 flex items-center justify-center">
                      <Car className="w-5 h-5 text-eco-green-500" />
                    </div>
                    <div>
                      <p className="text-sm font-bold font-mono tracking-wide">
                        {selectedVehicle.vehicleIdentifier}
                      </p>
                      <StatusBadge status={selectedVehicle.status} />
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Battery</span>
                      <BatteryIndicator soc={selectedVehicle.currentSoc} size="md" />
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Capacity</span>
                      <span className="text-xs font-mono">{selectedVehicle.batteryCapacityKwh} kWh</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Efficiency</span>
                      <span className="text-xs font-mono">{selectedVehicle.efficiencyKmPerKwh} km/kWh</span>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs text-muted-foreground">Est. Range</span>
                      <span className="text-xs font-mono font-semibold">
                        ~{Math.round(selectedVehicle.currentSoc / 100 * selectedVehicle.batteryCapacityKwh * selectedVehicle.efficiencyKmPerKwh)} km
                      </span>
                    </div>
                    {selectedVehicle.latitude && selectedVehicle.longitude && (
                      <div className="flex items-center gap-1.5 pt-2 border-t border-border/30">
                        <Navigation className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {selectedVehicle.latitude.toFixed(4)}, {selectedVehicle.longitude.toFixed(4)}
                        </span>
                      </div>
                    )}
                  </div>
                </Card>

                {vehicleRecs.length > 0 && (
                  <div className="space-y-4">
                    <div className="flex items-center gap-2.5">
                      <Zap className="w-4 h-4 text-eco-green-500" />
                      <h3 className="text-base font-semibold">Charging Recommendations</h3>
                    </div>
                    {vehicleRecs.map((rec) => (
                      <RecommendationCard key={rec.id} recommendation={rec} />
                    ))}
                  </div>
                )}
              </>
            ) : (
              <div className="text-center py-20">
                <MapPin className="w-10 h-10 mx-auto mb-4 text-muted-foreground opacity-20" />
                <p className="text-sm text-muted-foreground">Select a vehicle</p>
                <p className="text-xs text-muted-foreground mt-1.5">
                  Click on a vehicle card to see details and recommendations
                </p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
