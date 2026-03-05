import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card } from "@/components/ui/card";
import { Search, Users, Shield, Star, MapPin, Clock, Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import { useDrivers, useVehicles } from "@/hooks/useApi";

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30" },
  on_break: { label: "On Break", className: "bg-amber-500/15 text-amber-500 border-amber-500/30" },
  off_duty: { label: "Off Duty", className: "bg-muted text-muted-foreground border-border" },
};

export default function Drivers() {
  useDocumentTitle("Drivers");
  usePageEnter();
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const { data: apiDrivers = [], isLoading: driversLoading } = useDrivers();
  const { data: response } = useVehicles(1, 1000);
  const vehicles = response?.data || [];

  const drivers = apiDrivers.map((d: any, index: number) => {
    const assignedVehicle = vehicles.length > 0 ? vehicles[index % vehicles.length] : null;
    const zones = ["Zone A-12", "Zone B-04", "Zone C-18", "Zone D-05", "Zone E-15", "Zone F-11"];
    const statuses = ["active", "active", "active", "on_break", "off_duty"];
    const lastActiveOptions = ["2m ago", "5m ago", "10m ago", "25m ago", "45m ago", "1h ago", "3h ago"];

    return {
      id: `DRV-${String(d.id).padStart(3, '0')}`,
      name: d.name,
      phone: `+91 ${Math.floor(7000000000 + Math.random() * 3000000000)}`,
      email: d.email,
      license: index % 2 === 0 ? "CE" : "C",
      status: statuses[index % statuses.length],
      rating: (4.4 + (index % 6) * 0.1).toFixed(1),
      assignedVehicle: assignedVehicle?.vehicleIdentifier || `VEH-${String(index + 1).padStart(3, '0')}`,
      zone: zones[index % zones.length],
      totalTrips: 150 + index * 67,
      lastActive: lastActiveOptions[index % lastActiveOptions.length],
    };
  });

  const filteredDrivers = drivers.filter((d: any) => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeCount = drivers.filter((d: any) => d.status === "active").length;
  const onBreakCount = drivers.filter((d: any) => d.status === "on_break").length;
  const offDutyCount = drivers.filter((d: any) => d.status === "off_duty").length;

  if (driversLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div className="page-container space-y-6">
      <div className="page-header-content flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-page-title">Drivers</h1>
          <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">Manage driver assignments and performance</p>
        </div>
        <button className="btn-primary" data-testid="button-add-driver">
          <Users className="w-4 h-4" />
          Add Driver
        </button>
      </div>

      <div className="flex items-center gap-3 flex-wrap">
        <div className="relative flex-1 min-w-[200px] max-w-[320px]">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
          <input
            type="search"
            placeholder="Search drivers..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="search-input w-full"
            data-testid="input-search-drivers"
          />
        </div>
        <div className="tab-group" data-testid="filter-status">
          <button
            className={cn("tab-button", statusFilter === "all" && "active")}
            onClick={() => setStatusFilter("all")}
            data-testid="filter-all"
          >
            All ({drivers.length})
          </button>
          <button
            className={cn("tab-button", statusFilter === "active" && "active")}
            onClick={() => setStatusFilter("active")}
            data-testid="filter-active"
          >
            Active ({activeCount})
          </button>
          <button
            className={cn("tab-button", statusFilter === "on_break" && "active")}
            onClick={() => setStatusFilter("on_break")}
            data-testid="filter-on-break"
          >
            On Break ({onBreakCount})
          </button>
          <button
            className={cn("tab-button", statusFilter === "off_duty" && "active")}
            onClick={() => setStatusFilter("off_duty")}
            data-testid="filter-off-duty"
          >
            Off Duty ({offDutyCount})
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4 gap-5">
        {filteredDrivers.map((driver: any) => {
          const status = statusConfig[driver.status] || statusConfig.active;
          return (
            <Card key={driver.id} className="p-5 rounded-lg cursor-pointer" data-testid={`card-driver-${driver.id}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <span className="text-sm font-bold text-muted-foreground">
                      {driver.name.split(" ").map((n: string) => n[0]).join("")}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-sm" data-testid={`text-driver-name-${driver.id}`}>{driver.name}</div>
                    <div className="text-micro text-muted-foreground font-heading tabular-nums">{driver.id}</div>
                  </div>
                </div>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-micro font-semibold uppercase tracking-wider border",
                  status.className
                )}>
                  {status.label}
                </span>
              </div>

              <div className="space-y-2.5 mb-4 pb-4 border-b border-border/50">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Shield className="w-3 h-3" /> License
                  </span>
                  <span className="font-semibold">{driver.license}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <Star className="w-3 h-3" /> Rating
                  </span>
                  <span className="font-semibold text-eco-green-500">{driver.rating}</span>
                </div>
                <div className="flex items-center justify-between text-xs">
                  <span className="text-muted-foreground flex items-center gap-1.5">
                    <MapPin className="w-3 h-3" /> Zone
                  </span>
                  <span className="font-semibold">{driver.zone}</span>
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2 text-xs text-muted-foreground">
                  <span className="font-heading tabular-nums">{driver.assignedVehicle}</span>
                  <span className="text-micro">assigned</span>
                </div>
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{driver.totalTrips} trips</span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {driver.lastActive}
                  </span>
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </div>
  );
}
