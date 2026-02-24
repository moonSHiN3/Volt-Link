import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Card } from "@/components/ui/card";
import { Search, Users, Phone, Mail, Shield, Star, MapPin, Clock } from "lucide-react";
import { cn } from "@/lib/utils";

const mockDrivers = [
  { id: "DRV-001", name: "Erik Lindström", phone: "+46 70 123 4567", email: "erik.l@voltlink.io", license: "CE", status: "active", rating: 4.8, assignedVehicle: "VEH-B159", zone: "Zone A-12", totalTrips: 342, lastActive: "10m ago" },
  { id: "DRV-002", name: "Anna Johansson", phone: "+46 70 234 5678", email: "anna.j@voltlink.io", license: "C", status: "active", rating: 4.9, assignedVehicle: "VEH-G456", zone: "Zone B-04", totalTrips: 518, lastActive: "25m ago" },
  { id: "DRV-003", name: "Lars Petersson", phone: "+46 70 345 6789", email: "lars.p@voltlink.io", license: "CE", status: "on_break", rating: 4.6, assignedVehicle: "VEH-H234", zone: "Zone C-18", totalTrips: 287, lastActive: "1h ago" },
  { id: "DRV-004", name: "Sofia Bergman", phone: "+46 70 456 7890", email: "sofia.b@voltlink.io", license: "C", status: "active", rating: 4.7, assignedVehicle: "VEH-J567", zone: "Zone A-12", totalTrips: 401, lastActive: "5m ago" },
  { id: "DRV-005", name: "Oskar Nilsson", phone: "+46 70 567 8901", email: "oskar.n@voltlink.io", license: "CE", status: "off_duty", rating: 4.5, assignedVehicle: "VEH-D523", zone: "Zone B-04", totalTrips: 195, lastActive: "3h ago" },
  { id: "DRV-006", name: "Maja Eriksson", phone: "+46 70 678 9012", email: "maja.e@voltlink.io", license: "C", status: "active", rating: 4.9, assignedVehicle: "VEH-C992", zone: "Zone C-18", totalTrips: 623, lastActive: "2m ago" },
  { id: "DRV-007", name: "Gustav Svensson", phone: "+46 70 789 0123", email: "gustav.s@voltlink.io", license: "CE", status: "on_break", rating: 4.4, assignedVehicle: "VEH-F789", zone: "Zone A-12", totalTrips: 156, lastActive: "45m ago" },
  { id: "DRV-008", name: "Ella Andersson", phone: "+46 70 890 1234", email: "ella.a@voltlink.io", license: "C", status: "active", rating: 4.8, assignedVehicle: "VEH-K890", zone: "Zone B-04", totalTrips: 478, lastActive: "15m ago" },
];

const statusConfig: Record<string, { label: string; className: string }> = {
  active: { label: "Active", className: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30" },
  on_break: { label: "On Break", className: "bg-amber-500/15 text-amber-500 border-amber-500/30" },
  off_duty: { label: "Off Duty", className: "bg-muted text-muted-foreground border-border" },
};

export default function Drivers() {
  useDocumentTitle("Drivers");
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("all");

  const filteredDrivers = mockDrivers.filter((d) => {
    const matchesSearch =
      d.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      d.id.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesStatus = statusFilter === "all" || d.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const activeCount = mockDrivers.filter((d) => d.status === "active").length;
  const onBreakCount = mockDrivers.filter((d) => d.status === "on_break").length;
  const offDutyCount = mockDrivers.filter((d) => d.status === "off_duty").length;

  return (
    <div className="px-6 pb-8 space-y-6">
      <div className="page-header-content flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-black tracking-tight" data-testid="text-page-title">Drivers</h1>
          <p className="text-sm text-muted-foreground mt-1">Manage driver assignments and performance</p>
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
            All ({mockDrivers.length})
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
        {filteredDrivers.map((driver) => {
          const status = statusConfig[driver.status];
          return (
            <Card key={driver.id} className="p-5 rounded-xl cursor-pointer" data-testid={`card-driver-${driver.id}`}>
              <div className="flex items-center justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-muted flex items-center justify-center">
                    <span className="text-sm font-bold text-muted-foreground">
                      {driver.name.split(" ").map(n => n[0]).join("")}
                    </span>
                  </div>
                  <div>
                    <div className="font-semibold text-sm" data-testid={`text-driver-name-${driver.id}`}>{driver.name}</div>
                    <div className="text-[11px] text-muted-foreground font-mono">{driver.id}</div>
                  </div>
                </div>
                <span className={cn(
                  "px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border",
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
                  <span className="font-mono">{driver.assignedVehicle}</span>
                  <span className="text-[10px]">assigned</span>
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
