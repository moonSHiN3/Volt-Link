import { useEffect, useRef, useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { MetricCard } from "@/components/data-display/MetricCard";
import { VehicleCard } from "@/components/data-display/VehicleCard";
import { StationCard } from "@/components/data-display/StationCard";
import { AlertBanner } from "@/components/data-display/AlertBanner";
import { RecommendationCard } from "@/components/data-display/RecommendationCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { ScrollArea } from "@/components/ui/scroll-area";
import {
  Battery,
  Zap,
  TrendingDown,
  AlertTriangle,
  Car,
  MapPin,
} from "lucide-react";
import gsap from "gsap";
import {
  mockVehicles,
  mockStations,
  mockRecommendations,
  mockAnalytics,
  mockCostData,
  mockUsageData,
  mockAlerts,
} from "@/shared/mock-data";

export default function Dashboard() {
  useDocumentTitle("Fleet Dashboard");
  const headerRef = useRef<HTMLDivElement>(null);
  const [alerts, setAlerts] = useState(mockAlerts);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);

  useEffect(() => {
    if (!headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
    );
  }, []);

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const lowBatteryVehicles = mockVehicles.filter((v) => v.currentSoc <= 20);
  const activeAlerts = alerts.filter((a) => !a.isRead);
  const vehicleRecs = selectedVehicle
    ? mockRecommendations.filter((r) => r.vehicleId === selectedVehicle)
    : mockRecommendations;

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
        <div ref={headerRef} className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-dashboard-title">
            Fleet Dashboard
          </h1>
          <p className="text-sm text-muted-foreground">
            Real-time fleet intelligence and charging optimization
          </p>
        </div>

        {activeAlerts.length > 0 && (
          <div className="space-y-2" data-testid="section-alerts">
            {activeAlerts.map((alert) => (
              <AlertBanner
                key={alert.id}
                alert={alert}
                onDismiss={dismissAlert}
              />
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <MetricCard
            title="Total Vehicles"
            value={mockAnalytics.totalVehicles}
            icon={Car}
            iconColor="text-volt-cyan-500"
            trend={{ value: 12, label: "vs last month" }}
            animateValue
            testId="metric-total-vehicles"
          />
          <MetricCard
            title="Charging Now"
            value={mockAnalytics.chargingVehicles}
            icon={Zap}
            iconColor="text-volt-success"
            animateValue
            testId="metric-charging"
          />
          <MetricCard
            title="Cost Savings"
            value={`Rs.${(mockAnalytics.costSavingsVsPeak / 1000).toFixed(1)}K`}
            icon={TrendingDown}
            iconColor="text-volt-cyan-400"
            trend={{ value: 23, label: "this month" }}
            testId="metric-savings"
          />
          <MetricCard
            title="Low Battery"
            value={mockAnalytics.lowBatteryVehicles}
            icon={AlertTriangle}
            iconColor="text-volt-warning-red"
            glowClass={mockAnalytics.lowBatteryVehicles > 0 ? "ring-1 ring-volt-warning-red/20" : ""}
            animateValue
            testId="metric-low-battery"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <CostChart data={mockCostData} />
          <UsageChart data={mockUsageData} />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="flex items-center justify-between gap-1">
              <div className="flex items-center gap-2">
                <Car className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-sm font-semibold">Fleet Vehicles</h2>
                <span className="text-[10px] text-muted-foreground font-mono">
                  ({mockVehicles.length})
                </span>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {mockVehicles.map((vehicle, i) => (
                <VehicleCard
                  key={vehicle.id}
                  vehicle={vehicle}
                  index={i}
                  isSelected={selectedVehicle === vehicle.id}
                  onClick={() =>
                    setSelectedVehicle(
                      selectedVehicle === vehicle.id ? null : vehicle.id
                    )
                  }
                />
              ))}
            </div>
          </div>

          <div className="space-y-4">
            <div className="space-y-4">
              <div className="flex items-center gap-2">
                <Zap className="w-4 h-4 text-volt-cyan-500" />
                <h2 className="text-sm font-semibold">Recommendations</h2>
              </div>
              {vehicleRecs.length > 0 ? (
                <div className="space-y-3">
                  {vehicleRecs.map((rec) => (
                    <RecommendationCard key={rec.id} recommendation={rec} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-8 text-muted-foreground">
                  <Zap className="w-8 h-8 mx-auto mb-2 opacity-30" />
                  <p className="text-xs">No recommendations for selected vehicle</p>
                </div>
              )}
            </div>

            {lowBatteryVehicles.length > 0 && (
              <div className="space-y-3">
                <div className="flex items-center gap-2">
                  <Battery className="w-4 h-4 text-volt-warning-red" />
                  <h2 className="text-sm font-semibold">Low Battery Alerts</h2>
                </div>
                {lowBatteryVehicles.map((v) => (
                  <div
                    key={v.id}
                    className="flex items-center justify-between gap-1 p-3 rounded-md bg-volt-warning-red/5 dark:bg-volt-warning-red/10 border border-volt-warning-red/10"
                    data-testid={`low-battery-${v.id}`}
                  >
                    <div>
                      <p className="text-xs font-semibold font-mono">{v.vehicleIdentifier}</p>
                      <p className="text-[10px] text-muted-foreground">Needs immediate charging</p>
                    </div>
                    <BatteryIndicator soc={v.currentSoc} size="sm" />
                  </div>
                ))}
              </div>
            )}

            <div className="space-y-3">
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-volt-success" />
                <h2 className="text-sm font-semibold">Nearby Stations</h2>
              </div>
              {mockStations.slice(0, 3).map((station, i) => (
                <StationCard key={station.id} station={station} index={i} />
              ))}
            </div>
          </div>
        </div>
      </div>
    </ScrollArea>
  );
}
