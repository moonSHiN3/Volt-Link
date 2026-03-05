import { useEffect, useRef, useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { MetricCard } from "@/components/data-display/MetricCard";
import { VehicleCard } from "@/components/data-display/VehicleCard";
import { StationCard } from "@/components/data-display/StationCard";
import { AlertBanner } from "@/components/data-display/AlertBanner";
import { RecommendationCard } from "@/components/data-display/RecommendationCard";
import { CostChart } from "@/components/charts/CostChart";
import { UsageChart } from "@/components/charts/UsageChart";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { Card } from "@/components/ui/card";
import {
  Battery,
  Zap,
  TrendingDown,
  AlertTriangle,
  Car,
  MapPin,
  Loader2,
} from "lucide-react";
import gsap from "gsap";
import { useVehicles, useChargingStations, useRecommendations, useFleetAnalytics, useCosts, useUsage, useAlerts, useMarkAlertRead } from "@/hooks/useApi";
import type { Alert } from "@/shared/types";

export default function Dashboard() {
  useDocumentTitle("Fleet Dashboard");
  const headerRef = useRef<HTMLDivElement>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [selectedVehicle, setSelectedVehicle] = useState<string | null>(null);

  const { data: response, isLoading: vehiclesLoading } = useVehicles(1, 1000);
  const vehicles = response?.data || [];
  const { data: stations = [], isLoading: stationsLoading } = useChargingStations();
  const { data: recommendations = [] } = useRecommendations(selectedVehicle || undefined);
  const { data: analytics } = useFleetAnalytics();
  const { data: costs = [] } = useCosts();
  const { data: usage = [] } = useUsage();
  const { data: initialAlerts = [] } = useAlerts();
  const markAlertRead = useMarkAlertRead();

  useEffect(() => {
    if (initialAlerts.length > 0 && alerts.length === 0) {
      setAlerts(initialAlerts);
    }
  }, [initialAlerts]);

  usePageEnter();

  useEffect(() => {
    if (!headerRef.current) return;
    gsap.fromTo(
      headerRef.current,
      { y: -30, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "power3.out" }
    );
  }, []);

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: true } : a)));
    markAlertRead.mutate(id);
  };

  const lowBatteryVehicles = vehicles.filter((v) => v.currentSoc <= 20);
  const activeAlerts = alerts.filter((a) => !a.isRead);
  const vehicleRecs = recommendations;

  const totalVehicles = analytics?.totalVehicles ?? vehicles.length;
  const chargingVehicles = analytics?.chargingVehicles ?? vehicles.filter(v => v.status === 'charging').length;
  const costSavings = analytics?.costSavingsVsPeak ?? 42000;
  const lowBatteryCount = analytics?.lowBatteryVehicles ?? lowBatteryVehicles.length;

  if (vehiclesLoading || stationsLoading) {
    return (
      <div className="flex items-center justify-center h-[60vh]">
        <Loader2 className="w-8 h-8 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div>
      <div className="page-container">
        <div ref={headerRef} className="mb-8">
          <h1 className="text-heading-2xl font-heading" data-testid="text-dashboard-title">
            Fleet Dashboard
          </h1>
          <p className="text-base text-neutral-teal-300 mt-2 tracking-[0.02em]">
            Real-time fleet intelligence and charging optimization
          </p>
        </div>

        <div className="dashboard-grid">
          {activeAlerts.length > 0 && (
            <div className="card-span-12 space-y-3">
              {activeAlerts.map((alert) => (
                <AlertBanner
                  key={alert.id}
                  alert={alert}
                  onDismiss={dismissAlert}
                />
              ))}
            </div>
          )}

          <div className="card-span-3" data-testid="section-metrics">
            <MetricCard
              title="Total Vehicles"
              value={totalVehicles}
              icon={Car}
              trend={{ value: 12, label: "vs last month" }}
              animateValue
              testId="metric-total-vehicles"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Charging Now"
              value={chargingVehicles}
              icon={Zap}
              iconColor="text-eco-green-500"
              animateValue
              testId="metric-charging"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Cost Savings"
              value={`Rs.${(costSavings / 1000).toFixed(1)}K`}
              icon={TrendingDown}
              trend={{ value: 23, label: "this month" }}
              testId="metric-savings"
            />
          </div>
          <div className="card-span-3">
            <MetricCard
              title="Low Battery"
              value={lowBatteryCount}
              icon={AlertTriangle}
              variant={lowBatteryCount > 0 ? "warning" : "default"}
              animateValue
              testId="metric-low-battery"
            />
          </div>

          <div className="card-span-8">
            <CostChart data={costs} />
          </div>
          <div className="card-span-4">
            <UsageChart data={usage} />
          </div>

          <div className="card-span-8">
            <Card className="p-6 rounded-lg">
              <div className="flex items-center justify-between gap-2 mb-5">
                <div className="flex items-center gap-2.5">
                  <Car className="w-4 h-4 text-muted-foreground" />
                  <h2 className="text-base font-semibold">Fleet Vehicles</h2>
                  <span className="text-micro text-muted-foreground font-heading tabular-nums">
                    ({vehicles.length})
                  </span>
                </div>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {vehicles.map((vehicle, i) => (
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
            </Card>
          </div>

          <div className="card-span-4 space-y-6">
            <Card className="p-6 rounded-lg">
              <div className="flex items-center gap-2.5 mb-5">
                <Zap className="w-4 h-4 text-eco-green-500" />
                <h2 className="text-base font-semibold">Recommendations</h2>
              </div>
              {vehicleRecs.length > 0 ? (
                <div className="space-y-4">
                  {vehicleRecs.map((rec) => (
                    <RecommendationCard key={rec.id} recommendation={rec} />
                  ))}
                </div>
              ) : (
                <div className="text-center py-10 text-muted-foreground">
                  <Zap className="w-8 h-8 mx-auto mb-3 opacity-20" />
                  <p className="text-xs">No recommendations for selected vehicle</p>
                </div>
              )}
            </Card>

            {lowBatteryVehicles.length > 0 && (
              <Card className="p-6 rounded-lg">
                <div className="flex items-center gap-2.5 mb-5">
                  <Battery className="w-4 h-4 text-volt-warning-red" />
                  <h2 className="text-base font-semibold">Low Battery</h2>
                </div>
                <div className="space-y-3">
                  {lowBatteryVehicles.map((v) => (
                    <div
                      key={v.id}
                      className="flex items-center justify-between gap-2 p-4 rounded-lg bg-volt-warning-red/5 border border-volt-warning-red/10"
                      data-testid={`low-battery-${v.id}`}
                    >
                      <div>
                        <p className="text-xs font-semibold font-heading tabular-nums">{v.vehicleIdentifier}</p>
                        <p className="text-micro text-muted-foreground mt-0.5">Needs immediate charging</p>
                      </div>
                      <BatteryIndicator soc={v.currentSoc} size="sm" />
                    </div>
                  ))}
                </div>
              </Card>
            )}

            <Card className="p-6 rounded-lg">
              <div className="flex items-center gap-2.5 mb-5">
                <MapPin className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-base font-semibold">Nearby Stations</h2>
              </div>
              <div className="space-y-4">
                {stations.slice(0, 3).map((station, i) => (
                  <StationCard key={station.id} station={station} index={i} />
                ))}
              </div>
            </Card>
          </div>
        </div>
      </div>
    </div>
  );
}
