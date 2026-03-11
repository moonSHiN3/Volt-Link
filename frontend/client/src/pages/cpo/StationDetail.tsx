import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useParams, useLocation } from "wouter";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Edit,
  MoreVertical,
  Download,
  Copy,
  Trash,
  Activity,
} from "lucide-react";
import {
  Buildings,
  MapPin as PhMapPin,
  Lightning,
  CheckCircle,
  WarningCircle,
  Wrench,
  Leaf,
  Calendar,
  Clock,
} from "@phosphor-icons/react";
import type { CPOStation } from "@/shared/types";
import { useChargingStationDetail } from "@/hooks/useApi";
import type { APIConnector } from "@/hooks/useApi";

type TabType = "details" | "performance" | "pricing" | "bookings";

interface StationConnector {
  id: string;
  type: string;
  status: "available" | "occupied" | "offline";
  power: string;
}

interface StationExtras {
  operatingHours: string;
  operator: string;
  installationDate: string;
  lastMaintenance: string;
  nextMaintenance: string;
  powerSource: { grid: number; solar: number };
  connectors: StationConnector[];
}

function deriveStationExtras(station: CPOStation): StationExtras {
  const idNum = parseInt(station.id.replace(/[^0-9]/g, ""), 10) || 1;
  const connectors: StationConnector[] = [];
  const types = station.connectorTypes?.length ? station.connectorTypes : ["CCS2"];
  let cpIdx = 1;

  const getConnectorType = (idx: number) => {
    const baseType = types[idx % types.length];
    const suffix = baseType.includes("Type") ? " AC" : " DC";
    return baseType + suffix;
  };

  const getConnectorPower = (idx: number) => {
    const baseType = types[idx % types.length];
    return baseType.includes("Type") ? "22 kW" : "50 kW";
  };

  for (let i = 0; i < station.availability.available; i++) {
    connectors.push({
      id: `CP-${String(cpIdx++).padStart(3, "0")}`,
      type: getConnectorType(i),
      status: "available",
      power: getConnectorPower(i),
    });
  }
  for (let i = 0; i < station.availability.occupied; i++) {
    connectors.push({
      id: `CP-${String(cpIdx++).padStart(3, "0")}`,
      type: getConnectorType(i),
      status: "occupied",
      power: getConnectorPower(i),
    });
  }
  for (let i = 0; i < station.availability.offline; i++) {
    connectors.push({
      id: `CP-${String(cpIdx++).padStart(3, "0")}`,
      type: getConnectorType(i),
      status: "offline",
      power: getConnectorPower(i),
    });
  }

  return {
    operatingHours: "24/7",
    operator: "VoltLink Network",
    installationDate: `2023-${String((idNum % 12) + 1).padStart(2, "0")}-15`,
    lastMaintenance: "2026-01-15",
    nextMaintenance: "2026-04-15",
    powerSource: { grid: 70, solar: 30 },
    connectors,
  };
}

const statusConfig = {
  online: {
    label: "Online",
    badgeClass: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30",
  },
  offline: {
    label: "Offline",
    badgeClass: "bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/30",
  },
  maintenance: {
    label: "Maintenance",
    badgeClass: "bg-volt-warning/15 text-volt-warning border-volt-warning/30",
  },
};

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold text-right max-w-[60%]">{value}</span>
    </div>
  );
}

function ChargingPointCard({ connector }: { connector: StationConnector }) {
  const configs = {
    available: {
      Icon: CheckCircle,
      label: "Available",
      color: "text-green-500",
      bgColor: "bg-green-500/15",
      borderColor: "border-green-500/30",
    },
    occupied: {
      Icon: Lightning,
      label: "Occupied",
      color: "text-eco-blue-500",
      bgColor: "bg-eco-blue-500/15",
      borderColor: "border-eco-blue-500/30",
    },
    offline: {
      Icon: WarningCircle,
      label: "Offline",
      color: "text-volt-warning-red",
      bgColor: "bg-volt-warning-red/15",
      borderColor: "border-volt-warning-red/30",
    },
  };

  const config = configs[connector.status];
  const StatusIcon = config.Icon;

  return (
    <div className="card-with-corners p-6" data-testid={`card-connector-${connector.id}`}>
      <div className="corner-accents" />
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center", config.bgColor)}>
            <Lightning className={cn("w-5 h-5", config.color)} weight="duotone" />
          </div>
          <div>
            <div className="font-bold font-display tabular-nums">{connector.id}</div>
            <div className="text-xs text-muted-foreground">{connector.type}</div>
          </div>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-micro font-semibold uppercase tracking-wide border",
            config.bgColor,
            config.color,
            config.borderColor
          )}
        >
          <StatusIcon className="w-3 h-3" weight="bold" />
          {config.label}
        </span>
      </div>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted-foreground">Power</span>
        <span className="font-semibold font-display tabular-nums">{connector.power}</span>
      </div>
    </div>
  );
}

function DetailsTab({ station, extras }: { station: CPOStation; extras: StationExtras }) {
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-5">
          <div className="card-with-corners overflow-hidden flex items-center justify-center" style={{ aspectRatio: "16/9" }}>
            <div className="corner-accents" />
            <div className="text-center p-8">
              <PhMapPin className="w-24 h-24 mx-auto mb-4 text-muted-foreground opacity-20" weight="duotone" />
              <p className="text-sm text-muted-foreground">Station Location Map</p>
              <p className="text-xs text-muted-foreground mt-1 font-display tabular-nums">
                {station.location.coordinates.lat.toFixed(4)}, {station.location.coordinates.lng.toFixed(4)}
              </p>
            </div>
          </div>
        </div>

        <div className="lg:col-span-4">
          <div className="card-with-corners p-6">
            <div className="corner-accents" />
            <h3 className="text-base font-bold mb-5">Station Information</h3>
            <div className="space-y-0">
              <InfoRow label="Station ID" value={station.id} />
              <InfoRow label="Type" value={station.type === "public" ? "Public" : "Private"} />
              <InfoRow label="Operator" value={extras.operator} />
              <InfoRow label="Operating Hours" value={extras.operatingHours} />
              <InfoRow
                label="Installation Date"
                value={new Date(extras.installationDate).toLocaleDateString("en-IN", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                })}
              />
              <InfoRow
                label="Address"
                value={`${station.location.address}, ${station.location.city}, ${station.location.state} ${station.location.postalCode}`}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-3">
          <div className="card-with-corners p-6">
            <div className="corner-accents" />
            <h3 className="text-base font-bold mb-5">Current Status</h3>
            <div className="space-y-5">
              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Utilization</div>
                <div className="text-3xl font-bold font-display tabular-nums mb-2">{station.utilization}%</div>
                <div className="relative h-2.5 bg-muted/60 rounded-full overflow-hidden">
                  <div
                    className="absolute top-0 left-0 h-full bg-gradient-to-r from-eco-green-500 to-eco-blue-500 transition-all duration-500 rounded-full"
                    style={{ width: `${station.utilization}%` }}
                  />
                </div>
              </div>

              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Availability</div>
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl font-bold font-display tabular-nums text-eco-green-500">
                    {station.availability.available}
                  </span>
                  <span className="text-muted-foreground font-display tabular-nums">/ {station.chargingPoints.total}</span>
                </div>
              </div>

              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Power Source</div>
                <div className="flex items-center gap-2 text-sm mt-2">
                  <Lightning className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span>Grid: <span className="font-display tabular-nums">{extras.powerSource.grid}%</span></span>
                </div>
                <div className="flex items-center gap-2 text-sm mt-1">
                  <Leaf className="w-4 h-4 text-eco-green-500" weight="duotone" />
                  <span>Solar: <span className="font-display tabular-nums">{extras.powerSource.solar}%</span></span>
                </div>
              </div>

              <div>
                <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1">Next Maintenance</div>
                <div className="flex items-center gap-2 text-sm">
                  <Calendar className="w-4 h-4 text-muted-foreground" weight="duotone" />
                  <span>
                    {new Date(extras.nextMaintenance).toLocaleDateString("en-IN", {
                      month: "short",
                      day: "numeric",
                      year: "numeric",
                    })}
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-5">Charging Points</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {extras.connectors.map((connector) => (
            <ChargingPointCard key={connector.id} connector={connector} />
          ))}
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-5">Supported Connectors</h2>
        <div className="card-with-corners p-6">
          <div className="corner-accents" />
          <div className="flex flex-wrap gap-3">
            {station.connectorTypes.map((type) => (
              <span
                key={type}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-muted/60 border border-border"
                data-testid={`connector-type-${type.toLowerCase().replace(/\s+/g, "-")}`}
              >
                <Lightning className="w-4 h-4 text-eco-green-500" weight="duotone" />
                <span className="text-sm font-medium">{type}</span>
              </span>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

function EmptyTabPlaceholder({ title, description }: { title: string; description: string }) {
  return (
    <div className="card-with-corners p-16 text-center">
      <div className="corner-accents" />
      <div className="max-w-md mx-auto">
        <div className="w-16 h-16 rounded-full bg-white/5 flex items-center justify-center mx-auto mb-4">
          <Activity className="w-8 h-8 text-muted-foreground" />
        </div>
        <h3 className="text-xl font-bold mb-2">{title}</h3>
        <p className="text-sm text-muted-foreground mb-4">{description}</p>
        <span className="inline-flex px-3 py-1 rounded-full text-micro font-semibold uppercase tracking-wide bg-white/5 text-muted-foreground border border-white/10">
          Coming Soon
        </span>
      </div>
    </div>
  );
}

export default function StationDetail() {
  usePageEnter();
  const { stationId } = useParams<{ stationId: string }>();
  const [, navigate] = useLocation();
  const { data: detailData, isLoading } = useChargingStationDetail(stationId);
  const [activeTab, setActiveTab] = useState<TabType>("details");
  const [showActionsMenu, setShowActionsMenu] = useState(false);

  const station: CPOStation | undefined = useMemo(() => {
    if (!detailData || !stationId) return undefined;

    const evses = detailData.evses || [];
    const allConnectors: APIConnector[] = evses.flatMap((e) => e.connectors || []);
    const total = allConnectors.length;
    const available = allConnectors.filter((c) => c.status === "available").length;
    const occupied = allConnectors.filter((c) => c.status === "occupied").length;
    const offline = allConnectors.filter((c) => c.status === "out_of_service").length;
    const utilization = total > 0 ? Math.round(((total - available) / total) * 100) : 0;

    const connectorTypeSet = new Set(allConnectors.map((c) => c.connector_type).filter(Boolean));
    const connectorTypes = Array.from(connectorTypeSet);
    const ac = allConnectors.filter((c) => c.connector_type === "Type2").length;
    const dc = total - ac;

    const status: "online" | "offline" | "maintenance" =
      total === 0 ? "offline" : available === 0 && occupied === 0 ? "maintenance" : "online";

    return {
      id: String(detailData.id),
      name: detailData.name,
      location: {
        address: "",
        city: detailData.city,
        state: "",
        postalCode: "",
        coordinates: { lat: detailData.latitude, lng: detailData.longitude },
      },
      chargingPoints: { total, ac, dc },
      availability: { available, occupied, offline },
      utilization,
      rating: "4.0",
      status,
      type: "public",
      amenities: [],
      connectorTypes,
    };
  }, [detailData, stationId]);

  const extras = useMemo(() => {
    if (!station || !detailData) return null;
    const base = deriveStationExtras(station);
    const evses = detailData.evses || [];
    const apiConnectors = evses.flatMap((e) => e.connectors || []);
    if (apiConnectors.length > 0) {
      base.connectors = apiConnectors.map((c) => ({
        id: c.id,
        type: c.connector_type + (c.connector_type === "Type2" ? " AC" : " DC"),
        status: (c.status === "out_of_service" ? "offline" : c.status) as "available" | "occupied" | "offline",
        power: c.power_kw >= 1 ? `${c.power_kw} kW` : `${(c.power_kw * 1000).toFixed(0)} W`,
      }));
    }
    return base;
  }, [station, detailData]);

  if (isLoading) {
    return (
      <div className="page-container flex items-center justify-center min-h-[400px]">
        <div className="text-muted-foreground">Loading station...</div>
      </div>
    );
  }

  if (!station || !extras) {
    return (
      <div className="page-container">
        <div className="card-with-corners p-12 text-center">
          <div className="corner-accents" />
          <Buildings className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-30" weight="duotone" />
          <h2 className="text-2xl font-bold mb-2">Station Not Found</h2>
          <p className="text-sm text-muted-foreground mb-6">
            The station <span className="font-heading font-semibold">{stationId}</span> could not be found.
          </p>
          <button className="btn-primary" onClick={() => navigate("/")} data-testid="button-back-to-stations">
            Back to Stations
          </button>
        </div>
      </div>
    );
  }

  const config = statusConfig[station.status];

  const TABS: { key: TabType; label: string }[] = [
    { key: "details", label: "Details" },
    { key: "performance", label: "Performance" },
    { key: "pricing", label: "Pricing" },
    { key: "bookings", label: "Bookings" },
  ];

  return (
    <div className="page-container">
      <nav className="flex items-center gap-2 text-sm mb-6" aria-label="Breadcrumb">
        <button
          onClick={() => navigate("/")}
          className="text-muted-foreground hover:text-foreground transition-colors font-medium"
          data-testid="link-breadcrumb-stations"
        >
          Stations
        </button>
        <ChevronRight className="w-4 h-4 text-muted-foreground" />
        <span className="font-semibold">{station.name}</span>
      </nav>

      <header className="flex items-start justify-between mb-8 gap-4 flex-wrap">
        <div className="flex items-center gap-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-eco-green-500 to-eco-blue-500 flex items-center justify-center flex-shrink-0">
            <Buildings className="w-5 h-5 text-black" weight="duotone" />
          </div>
          <div>
            <div className="flex items-center gap-3 mb-1 flex-wrap">
              <h1 className="text-heading-2xl font-heading" data-testid="text-station-name">{station.name}</h1>
              <span
                className={cn(
                  "inline-flex items-center px-2.5 py-1 rounded-full text-micro font-semibold uppercase tracking-wide border",
                  config.badgeClass
                )}
                data-testid="badge-station-status"
              >
                {config.label}
              </span>
            </div>
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <PhMapPin className="w-4 h-4" weight="duotone" />
              <span>{station.location.address}, {station.location.city}</span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Button onClick={() => console.log("Edit station:", station.id)} data-testid="button-edit-station">
            <Edit className="w-4 h-4" />
            Edit Details
          </Button>

          <div className="relative">
            <Button
              variant="outline"
              onClick={() => setShowActionsMenu(!showActionsMenu)}
              data-testid="button-actions-menu"
            >
              <MoreVertical className="w-4 h-4" />
              Actions
            </Button>

            {showActionsMenu && (
              <>
                <div className="fixed inset-0 z-[999]" onClick={() => setShowActionsMenu(false)} />
                <div className="absolute top-full right-0 mt-2 w-52 z-[1000]">
                  <div className="card-with-corners p-1.5">
                    <div className="corner-accents" />
                    <button
                      className="action-menu-item"
                      onClick={() => {
                        console.log("Export data:", station.id);
                        setShowActionsMenu(false);
                      }}
                      data-testid="action-export"
                    >
                      <Download className="w-4 h-4" />
                      Export Data
                    </button>
                    <button
                      className="action-menu-item"
                      onClick={() => {
                        console.log("Duplicate station:", station.id);
                        setShowActionsMenu(false);
                      }}
                      data-testid="action-duplicate"
                    >
                      <Copy className="w-4 h-4" />
                      Duplicate Station
                    </button>
                    <div className="my-1.5 h-px bg-white/10" />
                    <button
                      className="action-menu-item action-menu-item--danger"
                      onClick={() => {
                        console.log("Remove station:", station.id);
                        setShowActionsMenu(false);
                      }}
                      data-testid="action-remove"
                    >
                      <Trash className="w-4 h-4" />
                      Remove Station
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </header>

      <div className="tab-group mb-8">
        {TABS.map((tab) => (
          <button
            key={tab.key}
            className={cn("tab-button", activeTab === tab.key && "active")}
            onClick={() => setActiveTab(tab.key)}
            data-testid={`tab-${tab.key}`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "details" && <DetailsTab station={station} extras={extras} />}
      {activeTab === "performance" && (
        <EmptyTabPlaceholder title="Station Performance" description="Performance metrics, utilization charts, and analytics will appear here." />
      )}
      {activeTab === "pricing" && (
        <EmptyTabPlaceholder title="Pricing Configuration" description="Station-specific pricing rules and rates will appear here." />
      )}
      {activeTab === "bookings" && (
        <EmptyTabPlaceholder title="Booking History" description="Station booking records and session logs will appear here." />
      )}
    </div>
  );
}
