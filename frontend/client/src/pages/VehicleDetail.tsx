import { useState, useRef, useEffect } from "react";
import { useParams, useLocation } from "wouter";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useExtendedVehicle } from "@/hooks/useApi";
import { useSidebar } from "@/components/ui/sidebar";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import {
  ChevronRight,
  Edit,
  MoreVertical,
  Download,
  Copy,
  Trash,
  Zap,
  Clock,
  TrendingUp,
  TrendingDown,
  Minus,
  Activity,
} from "lucide-react";
import {
  Car as PhCar,
  MapPin as PhMapPin,
  UserCircle as PhUserCircle,
  PencilSimple,
} from "@phosphor-icons/react";
import {
  Sheet,
  SheetContent,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { getVehicleImageUrl } from "@/lib/vehicleImages";
import type { ExtendedVehicle } from "@/shared/types";

type TabType = "details" | "maintenance" | "logs" | "documents";

function getBatteryColors(status: ExtendedVehicle["battery"]["status"]) {
  if (status === "critical") {
    return {
      value: "text-volt-warning-red",
      bar: "from-volt-warning-red to-volt-warning",
      badge: "bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/30",
      label: "CRITICAL",
    };
  }
  if (status === "low") {
    return {
      value: "text-volt-warning",
      bar: "from-volt-warning to-yellow-400",
      badge: "bg-volt-warning/15 text-volt-warning border-volt-warning/30",
      label: "LOW",
    };
  }
  return {
    value: "text-eco-green-500",
    bar: "from-eco-green-500 to-eco-blue-500",
    badge: "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30",
    label: "HEALTHY",
  };
}

function getBadgeStyles(status: ExtendedVehicle["battery"]["status"]) {
  if (status === "critical") return "bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/20";
  if (status === "low") return "bg-volt-warning/15 text-volt-warning border-volt-warning/20";
  return "bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/20";
}

function getBadgeLabel(status: ExtendedVehicle["battery"]["status"]) {
  if (status === "critical") return "Critical";
  if (status === "low") return "Low";
  return "Healthy";
}

function deriveVehicleExtras(vehicle: ExtendedVehicle) {
  const idSuffix = vehicle.id.replace(/[^0-9]/g, "").slice(0, 4) || "0001";
  const licensePlate = vehicle.licensePlate || "";
  return {
    vin: `1N4AZ1CP${idSuffix}LC${Math.abs(vehicle.id.split("").reduce((a, c) => a + c.charCodeAt(0), 0) % 100000).toString().padStart(5, "0")}`,
    year: 2022 + (parseInt(idSuffix[0] || "1", 10) % 3),
    batteryCapacityKwh: vehicle.type === "long-range" ? 100 : vehicle.type === "compact" ? 40 : 62,
    epaRangeKm: vehicle.range.estimated,
    licensePlate,
    color: ["Pearl White", "Midnight Black", "Deep Blue", "Solid Red", "Silver"][parseInt(idSuffix, 10) % 5],
    fleetGroup: "Delivery Fleet",
    lastChargedLocation: `Station A-${(parseInt(idSuffix, 10) % 20) + 1}`,
    nextServiceDistance: 50 + (parseInt(idSuffix, 10) % 350),
    nextServiceType: ["Brake Inspection", "Tyre Rotation", "Battery Check", "General Service"][parseInt(idSuffix, 10) % 4],
    monthlyStats: {
      utilization: { percentage: 60 + (parseInt(idSuffix, 10) % 35), vsAverage: -5 + (parseInt(idSuffix, 10) % 15) },
      chargingCost: { amount: 1800 + (parseInt(idSuffix, 10) % 1200), vsAverage: -20 + (parseInt(idSuffix, 10) % 30) },
      efficiency: {
        value: parseFloat((3.5 + (parseInt(idSuffix, 10) % 15) / 10).toFixed(1)),
        rating: (parseInt(idSuffix, 10) % 3 === 0 ? "excellent" : parseInt(idSuffix, 10) % 3 === 1 ? "good" : "fair") as "excellent" | "good" | "fair",
      },
      distance: { value: 800 + (parseInt(idSuffix, 10) % 800), period: "This month" },
    },
    imageUrl: getVehicleImageUrl(vehicle.id, vehicle.type),
  };
}

function InfoRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between items-center py-2.5 border-b border-white/5 last:border-0">
      <span className="text-xs text-muted-foreground">{label}</span>
      <span className="text-sm font-semibold">{value}</span>
    </div>
  );
}

interface StatCardProps {
  label: string;
  value: string;
  comparison?: number;
  comparisonLabel?: string;
  badge?: { text: string; color: "green" | "orange" | "red" };
  subtitle?: string;
}

function StatCard({ label, value, comparison, comparisonLabel, badge, subtitle }: StatCardProps) {
  return (
    <div className="card-with-corners p-6">
      <div className="corner-accents" />
      <div className="text-xs text-muted-foreground mb-2 uppercase tracking-wide">{label}</div>
      <div className="text-3xl font-bold font-display tabular-nums mb-2">{value}</div>
      {comparison !== undefined && (
        <div
          className={cn(
            "flex items-center gap-1 text-sm font-semibold",
            comparison > 0 ? "text-eco-green-500" : comparison < 0 ? "text-volt-warning-red" : "text-muted-foreground"
          )}
        >
          {comparison > 0 ? (
            <TrendingUp className="w-4 h-4" />
          ) : comparison < 0 ? (
            <TrendingDown className="w-4 h-4" />
          ) : (
            <Minus className="w-4 h-4" />
          )}
          <span className="font-display tabular-nums">
            {comparison > 0 ? "+" : ""}
            {comparison}%
          </span>
          {comparisonLabel && <span className="text-muted-foreground ml-1">{comparisonLabel}</span>}
        </div>
      )}
      {badge && (
        <div
          className={cn(
            "inline-flex px-2 py-1 rounded-full text-micro font-semibold mt-2 capitalize uppercase tracking-wide",
            badge.color === "green"
              ? "bg-eco-green-500/15 text-eco-green-500"
              : badge.color === "orange"
                ? "bg-volt-warning/15 text-volt-warning"
                : "bg-volt-warning-red/15 text-volt-warning-red"
          )}
        >
          {badge.text}
        </div>
      )}
      {subtitle && <div className="text-xs text-muted-foreground mt-2">{subtitle}</div>}
    </div>
  );
}

function DetailsTab({ vehicle, extras }: { vehicle: ExtendedVehicle; extras: ReturnType<typeof deriveVehicleExtras> }) {
  const batteryColors = getBatteryColors(vehicle.battery?.status || "healthy");
  const [infoDrawerOpen, setInfoDrawerOpen] = useState(false);
  const [assignmentDrawerOpen, setAssignmentDrawerOpen] = useState(false);

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="card-with-corners rounded-lg p-2" style={{ aspectRatio: "16/9" }}>
          <div className="corner-accents" />
          <img
            src={extras.imageUrl}
            alt={`${vehicle.id} vehicle photo`}
            className="w-full h-full object-cover rounded-md"
            loading="eager"
            data-testid="img-vehicle-detail-hero"
          />
        </div>

        <div className="grid grid-cols-2 gap-6">
          <div className="card-with-corners p-4">
            <div className="corner-accents" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Vehicle Information</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setInfoDrawerOpen(true)}
                className="bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground rounded-lg border-0"
                data-testid="btn-edit-vehicle-info"
              >
                <PencilSimple className="w-4 h-4" weight="duotone" />
              </Button>
            </div>
            <div className="space-y-0">
              <InfoRow label="VIN" value={extras.vin} />
              <InfoRow label="Year" value={extras.year.toString()} />
              <InfoRow label="Battery Capacity" value={`${extras.batteryCapacityKwh} kWh`} />
              <InfoRow label="EPA Range" value={`${extras.epaRangeKm} km`} />
              <InfoRow label="License Plate" value={extras.licensePlate} />
              <InfoRow label="Color" value={extras.color} />
            </div>
          </div>

          <div className="card-with-corners p-4">
            <div className="corner-accents" />
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-base font-bold">Current Assignment</h3>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setAssignmentDrawerOpen(true)}
                className="bg-muted text-muted-foreground hover:bg-muted/80 hover:text-foreground rounded-lg border-0"
                data-testid="btn-edit-assignment"
              >
                <PencilSimple className="w-4 h-4" weight="duotone" />
              </Button>
            </div>
            <div className="space-y-0">
              <InfoRow label="Driver" value={vehicle.driver?.name ?? "Unassigned"} />
              <InfoRow label="Fleet Group" value={extras.fleetGroup} />
              <InfoRow label="Operational Zone" value={vehicle.location.zone} />
            </div>
          </div>
        </div>
      </div>

      <Sheet open={infoDrawerOpen} onOpenChange={setInfoDrawerOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Edit Vehicle Information</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>

      <Sheet open={assignmentDrawerOpen} onOpenChange={setAssignmentDrawerOpen}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>Edit Current Assignment</SheetTitle>
          </SheetHeader>
        </SheetContent>
      </Sheet>

      <div>
        <h2 className="text-xl font-bold mb-5">Current Status</h2>
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div className="card-with-corners p-6 flex flex-col justify-between gap-6">
            <div className="corner-accents" />
            <span className="text-xs text-muted-foreground uppercase tracking-wide">Battery Level</span>
            <div>
              <div className="flex items-center gap-3 mb-4">
                <span className={cn("text-heading-2xl font-bold font-display tabular-nums", batteryColors.value)}>
                  {vehicle.battery?.percentage || 0}%
                </span>
                <span
                  className={cn(
                    "inline-flex items-center px-2.5 py-1 rounded-full text-micro font-semibold uppercase tracking-wide border",
                    batteryColors.badge
                  )}
                >
                  {batteryColors.label}
                </span>
              </div>
              <div className="relative h-2.5 bg-white/10 rounded-full overflow-hidden">
                <div
                  className={cn("absolute top-0 left-0 h-full transition-all duration-500 bg-gradient-to-r rounded-full", batteryColors.bar)}
                  style={{ width: `${vehicle.battery?.percentage || 0}%` }}
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-5">
            <div className="card-with-corners p-6">
              <div className="corner-accents" />
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-eco-blue-500/15 flex items-center justify-center flex-shrink-0">
                  <Zap className="w-5 h-5 text-eco-blue-500" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1.5">Last Charged</div>
                  <div className="font-bold text-base mb-1">{vehicle.battery?.lastCharged || "Unknown"}</div>
                  <div className="text-xs text-muted-foreground">at {extras.lastChargedLocation}</div>
                </div>
              </div>
            </div>

            <div className="card-with-corners p-6">
              <div className="corner-accents" />
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 rounded-lg bg-volt-warning/15 flex items-center justify-center flex-shrink-0">
                  <Clock className="w-5 h-5 text-volt-warning" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="text-xs text-muted-foreground uppercase tracking-wide mb-1.5">Next Service Due</div>
                  <div className="font-bold text-base mb-1">in {extras.nextServiceDistance} km</div>
                  <div className="text-xs text-muted-foreground">{extras.nextServiceType}</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h2 className="text-xl font-bold mb-5">This Month</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <StatCard
            label="Utilization"
            value={`${extras.monthlyStats.utilization.percentage}%`}
            comparison={extras.monthlyStats.utilization.vsAverage}
            comparisonLabel="vs avg"
          />
          <StatCard
            label="Charging Cost"
            value={`₹${extras.monthlyStats.chargingCost.amount.toLocaleString()}`}
            comparison={extras.monthlyStats.chargingCost.vsAverage}
            comparisonLabel="vs avg"
          />
          <StatCard
            label="Efficiency"
            value={`${extras.monthlyStats.efficiency.value} kWh/100km`}
            badge={{
              text: extras.monthlyStats.efficiency.rating,
              color:
                extras.monthlyStats.efficiency.rating === "excellent"
                  ? "green"
                  : extras.monthlyStats.efficiency.rating === "good"
                    ? "orange"
                    : "red",
            }}
          />
          <StatCard
            label="Distance"
            value={`${extras.monthlyStats.distance.value.toLocaleString()} km`}
            subtitle={extras.monthlyStats.distance.period}
          />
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

export default function VehicleDetail() {
  const { vehicleId } = useParams<{ vehicleId: string }>();
  const [, navigate] = useLocation();
  const [activeTab, setActiveTab] = useState<TabType>("details");
  const [showActionsMenu, setShowActionsMenu] = useState(false);
  const [showStickyActionsMenu, setShowStickyActionsMenu] = useState(false);
  const [stickyVisible, setStickyVisible] = useState(false);
  const headerRef = useRef<HTMLElement>(null);
  const { state: sidebarState } = useSidebar();

  const { data: vehicle, isLoading } = useExtendedVehicle(vehicleId);
  const extras = vehicle ? deriveVehicleExtras(vehicle) : null;

  useDocumentTitle(vehicle ? `${vehicle.licensePlate || vehicle.id} — Vehicle Detail` : "Vehicle Detail");
  usePageEnter();

  useEffect(() => {
    setStickyVisible(false);
    const scrollRoot = document.querySelector(".overflow-y-auto") as HTMLElement | null;
    if (scrollRoot) scrollRoot.scrollTop = 0;
  }, [vehicleId]);

  useEffect(() => {
    const scrollRoot = document.querySelector(".overflow-y-auto") as HTMLElement | null;
    if (!scrollRoot) return;

    let threshold = 0;

    const computeThreshold = () => {
      const el = headerRef.current;
      if (!el) return;
      const headerBottom = el.offsetTop + el.offsetHeight;
      const pageHeaderHeight = 60;
      threshold = Math.max(0, headerBottom - pageHeaderHeight);
    };

    const tid = setTimeout(computeThreshold, 100);

    const handleScroll = () => {
      if (threshold <= 0) computeThreshold();
      setStickyVisible(scrollRoot.scrollTop > threshold && threshold > 0);
    };

    scrollRoot.addEventListener("scroll", handleScroll, { passive: true });
    return () => {
      clearTimeout(tid);
      scrollRoot.removeEventListener("scroll", handleScroll);
    };
  }, [vehicleId, vehicle]);

  if (isLoading) {
    return (
      <div className="page-container">
        <div className="card-with-corners p-12 text-center animate-pulse">
          <div className="corner-accents" />
          <div className="w-16 h-16 rounded-full bg-white/5 mx-auto mb-4" />
          <div className="h-6 bg-white/5 rounded-lg w-48 mx-auto mb-2" />
          <div className="h-4 bg-white/5 rounded-lg w-72 mx-auto" />
        </div>
      </div>
    );
  }

  if (!vehicle || !extras) {
    return (
      <div className="page-container">
        <div className="card-with-corners p-12 text-center">
          <div className="corner-accents" />
          <PhCar className="w-16 h-16 mx-auto mb-4 text-muted-foreground opacity-30" weight="duotone" />
          <h2 className="text-2xl font-bold mb-2">Vehicle Not Found</h2>
          <p className="text-sm text-muted-foreground mb-6">
            The vehicle <span className="font-heading font-semibold">{vehicleId}</span> could not be found in the fleet.
          </p>
          <button className="btn-primary" onClick={() => navigate("/fleet")}>
            Back to Vehicle Management
          </button>
        </div>
      </div>
    );
  }

  const badgeStyleClass = getBadgeStyles(vehicle.battery?.status || "healthy");
  const badgeLabel = getBadgeLabel(vehicle.battery?.status || "healthy");

  const TABS: { key: TabType; label: string }[] = [
    { key: "details", label: "Details" },
    { key: "maintenance", label: "Maintenance" },
    { key: "logs", label: "Logs" },
    { key: "documents", label: "Documents" },
  ];

  const sidebarPaddingLeft = sidebarState === "collapsed" ? "var(--sidebar-width-icon)" : "var(--sidebar-width)";

  return (
    <>
      {/* ── Sticky bar (fixed, slides in on scroll) ─────────────────── */}
      <div
        className={cn(
          "fixed left-0 right-0 z-[9]",
          "transition-all duration-200",
          stickyVisible
            ? "opacity-100 translate-y-0 pointer-events-auto"
            : "opacity-0 -translate-y-1 pointer-events-none"
        )}
        style={{ top: "60px", paddingLeft: sidebarPaddingLeft }}
        aria-hidden={!stickyVisible}
      >
        <div
          className="flex items-center justify-between gap-4 px-8 py-2.5 border-b"
          style={{
            backdropFilter: "blur(24px) saturate(180%)",
            WebkitBackdropFilter: "blur(24px) saturate(180%)",
            background: "hsl(var(--background) / 0.88)",
            borderColor: "hsl(var(--border) / 0.3)",
          }}
        >
          {/* Left: breadcrumb + vehicle chip */}
          <div className="flex items-center gap-2 text-sm min-w-0">
            <button
              onClick={() => navigate("/fleet")}
              className="text-muted-foreground hover:text-foreground transition-colors font-medium shrink-0"
              tabIndex={stickyVisible ? 0 : -1}
            >
              Vehicle Management
            </button>
            <ChevronRight className="w-3.5 h-3.5 text-muted-foreground shrink-0" />
            <span className="font-semibold truncate">{extras.licensePlate}</span>
            <span className="hidden sm:inline mx-1 text-muted-foreground">·</span>
            <span className="hidden sm:inline font-heading text-xs text-muted-foreground truncate">{vehicle.id}</span>
            <span
              className={cn(
                "inline-flex px-2 py-0.5 rounded-full text-micro font-semibold uppercase tracking-wide border shrink-0",
                badgeStyleClass
              )}
            >
              {badgeLabel}
            </span>
          </div>

          {/* Right: icon-only action buttons */}
          <div className="flex items-center gap-2 shrink-0">
            {/* Edit — icon-only gradient button */}
            <button
              className="w-9 h-9 rounded-md flex items-center justify-center transition-all duration-200"
              style={{
                backgroundImage: "linear-gradient(135deg, #04eaaa 0%, #10a6de 100%)",
                boxShadow: "0 1px 2px rgba(0,0,0,0.1), 0 4px 12px rgba(4,234,170,0.2)",
              }}
              onClick={() => console.log("Edit vehicle:", vehicle.id)}
              aria-label="Edit vehicle details"
              title="Edit Details"
              tabIndex={stickyVisible ? 0 : -1}
              data-testid="button-sticky-edit"
            >
              <Edit className="w-4 h-4 text-[#0a0a0a]" />
            </button>

            {/* Actions — icon-only outlined button */}
            <div className="relative">
              <button
                className="w-9 h-9 rounded-md flex items-center justify-center border transition-all duration-200"
                style={{
                  background: "transparent",
                  borderColor: "hsl(var(--border) / 0.5)",
                  color: "hsl(var(--foreground))",
                }}
                onClick={() => setShowStickyActionsMenu(!showStickyActionsMenu)}
                aria-label="More actions"
                title="Actions"
                tabIndex={stickyVisible ? 0 : -1}
                data-testid="button-sticky-actions"
              >
                <MoreVertical className="w-4 h-4" />
              </button>

              {showStickyActionsMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowStickyActionsMenu(false)} />
                  <div className="absolute top-full right-0 mt-2 w-52 z-[1000]">
                    <div className="card-with-corners p-1.5">
                      <div className="corner-accents" />
                      <button className="action-menu-item" onClick={() => { console.log("Export:", vehicle.id); setShowStickyActionsMenu(false); }}>
                        <Download className="w-4 h-4" />Export Data
                      </button>
                      <button className="action-menu-item" onClick={() => { console.log("Duplicate:", vehicle.id); setShowStickyActionsMenu(false); }}>
                        <Copy className="w-4 h-4" />Duplicate Vehicle
                      </button>
                      <div className="my-1.5 h-px bg-white/10" />
                      <button className="action-menu-item action-menu-item--danger" onClick={() => { console.log("Remove:", vehicle.id); setShowStickyActionsMenu(false); }}>
                        <Trash className="w-4 h-4" />Remove from Fleet
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>

      <div className="page-container">
        <nav className="flex items-center gap-2 text-sm mb-6" aria-label="Breadcrumb">
          <button
            onClick={() => navigate("/fleet")}
            className="text-muted-foreground hover:text-foreground transition-colors font-medium"
            data-testid="link-breadcrumb-fleet"
          >
            Vehicle Management
          </button>
          <ChevronRight className="w-4 h-4 text-muted-foreground" />
          <span className="font-semibold">{extras.licensePlate}</span>
        </nav>

        <header ref={headerRef} className="flex items-center justify-between mb-8 gap-4 flex-wrap">
          <div className="flex items-center gap-4">
            <div>
              <div className="flex items-center gap-3 mb-1 flex-wrap">
                <h1 className="text-heading-2xl font-heading" data-testid="text-vehicle-id">
                  {extras.licensePlate}
                </h1>
                <span
                  className={cn(
                    "inline-flex px-3 py-1 rounded-full text-micro font-semibold uppercase tracking-wide border",
                    badgeStyleClass
                  )}
                  data-testid="badge-vehicle-status"
                >
                  {badgeLabel}
                </span>
              </div>
              <p className="text-sm text-muted-foreground tracking-[0.02em]">
                {extras.year} · {extras.licensePlate} · {extras.color}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <button
              className="btn-primary"
              onClick={() => console.log("Edit vehicle:", vehicle.id)}
              data-testid="button-edit-vehicle"
            >
              <Edit className="w-4 h-4" />
              Edit Details
            </button>

            <div className="relative">
              <button
                className="btn-secondary"
                onClick={() => setShowActionsMenu(!showActionsMenu)}
                data-testid="button-actions-menu"
              >
                <MoreVertical className="w-4 h-4" />
                Actions
              </button>

              {showActionsMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowActionsMenu(false)} />
                  <div className="absolute top-full right-0 mt-2 w-52 z-[1000]">
                    <div className="card-with-corners p-1.5">
                      <div className="corner-accents" />
                      <button
                        className="action-menu-item"
                        onClick={() => { console.log("Export data:", vehicle.id); setShowActionsMenu(false); }}
                        data-testid="button-export-vehicle"
                      >
                        <Download className="w-4 h-4" />
                        Export Data
                      </button>
                      <button
                        className="action-menu-item"
                        onClick={() => { console.log("Duplicate vehicle:", vehicle.id); setShowActionsMenu(false); }}
                        data-testid="button-duplicate-vehicle"
                      >
                        <Copy className="w-4 h-4" />
                        Duplicate Vehicle
                      </button>
                      <div className="my-1.5 h-px bg-white/10 dark:bg-white/10" />
                      <button
                        className="action-menu-item action-menu-item--danger"
                        onClick={() => { console.log("Remove vehicle:", vehicle.id); setShowActionsMenu(false); }}
                        data-testid="button-remove-vehicle"
                      >
                        <Trash className="w-4 h-4" />
                        Remove from Fleet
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

        {activeTab === "details" && <DetailsTab vehicle={vehicle} extras={extras} />}
        {activeTab === "maintenance" && (
          <EmptyTabPlaceholder
            title="Maintenance"
            description="Maintenance history and service records will appear here."
          />
        )}
        {activeTab === "logs" && (
          <EmptyTabPlaceholder
            title="Activity Logs"
            description="Vehicle activity logs and events will appear here."
          />
        )}
        {activeTab === "documents" && (
          <EmptyTabPlaceholder
            title="Documents"
            description="Vehicle documents and files will appear here."
          />
        )}
      </div>
    </>
  );
}
