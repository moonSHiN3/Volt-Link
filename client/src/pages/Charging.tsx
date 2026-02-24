import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { MetricCard } from "@/components/data-display/MetricCard";
import {
  BatteryCharging,
  Zap,
  Clock,
  Activity,
  MapPin,
  Loader2,
} from "lucide-react";
import { useVehicles, useSessions } from "@/hooks/useApi";
import { cn } from "@/lib/utils";

const fallbackSessions = [
  {
    id: "SES001",
    vehicleId: "VH002",
    vehicleIdentifier: "KA01AB5678",
    stationName: "Statiq Koramangala Hub",
    startTime: new Date(Date.now() - 3600000).toISOString(),
    currentSoc: 85,
    startSoc: 42,
    chargingRateKw: 7.4,
    estimatedCompletion: "25 min",
    status: "active" as const,
    cost: 180,
  },
  {
    id: "SES002",
    vehicleId: "VH004",
    vehicleIdentifier: "KA01CD2233",
    stationName: "Tata Power HSR Layout",
    startTime: new Date(Date.now() - 7200000).toISOString(),
    currentSoc: 95,
    startSoc: 30,
    chargingRateKw: 0,
    estimatedCompletion: "Complete",
    status: "completed" as const,
    cost: 420,
  },
  {
    id: "SES003",
    vehicleId: "VH003",
    vehicleIdentifier: "KA01AB9999",
    stationName: "Ather Grid Indiranagar",
    startTime: new Date(Date.now() - 1800000).toISOString(),
    currentSoc: 55,
    startSoc: 45,
    chargingRateKw: 22,
    estimatedCompletion: "45 min",
    status: "active" as const,
    cost: 85,
  },
];

export default function Charging() {
  useDocumentTitle("Charging Sessions");

  const { data: vehicles = [] } = useVehicles();
  const { data: apiSessions } = useSessions();

  const chargingVehicles = vehicles.filter(v => v.status === 'charging');

  const sessions = (apiSessions && apiSessions.length > 0)
    ? apiSessions.map((s: any) => ({
        id: s.id || s.ID,
        vehicleId: s.vehicle_id || s.vehicleId,
        vehicleIdentifier: s.vehicle_identifier || s.vehicleIdentifier || "Unknown",
        stationName: s.station_name || s.stationName || "Station",
        startTime: s.start_time || s.startTime,
        currentSoc: s.current_soc || s.currentSoc || 0,
        startSoc: s.start_soc || s.startSoc || 0,
        chargingRateKw: s.charging_rate_kw || s.chargingRateKw || 0,
        estimatedCompletion: s.estimated_completion || s.estimatedCompletion || "—",
        status: s.status || "active",
        cost: s.total_cost || s.totalCost || 0,
      }))
    : fallbackSessions;

  const activeSessions = sessions.filter((s: any) => s.status === "active");

  return (
    <div>
      <div className="p-8 space-y-8 max-w-[1600px] mx-auto">
        <div>
          <h1 className="text-3xl font-extrabold tracking-tight" data-testid="text-charging-title">
            Charging Sessions
          </h1>
          <p className="text-sm text-muted-foreground mt-2">
            Monitor active and recent charging sessions
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          <MetricCard
            title="Active Sessions"
            value={activeSessions.length || chargingVehicles.length}
            icon={BatteryCharging}
            animateValue
            testId="metric-active-sessions"
          />
          <MetricCard
            title="Total Energy Today"
            value="342 kWh"
            icon={Zap}
            iconColor="text-eco-green-500"
            testId="metric-energy-today"
          />
          <MetricCard
            title="Avg Session Time"
            value="1h 24m"
            icon={Clock}
            testId="metric-avg-session"
          />
        </div>

        <div className="space-y-5">
          <div className="flex items-center gap-2.5">
            <Activity className="w-4 h-4 text-muted-foreground" />
            <h2 className="text-base font-semibold">Sessions</h2>
          </div>

          <div className="space-y-4">
            {sessions.map((session: any) => (
              <Card key={session.id} className="p-6 rounded-xl transition-all duration-300 hover-elevate" data-testid={`card-session-${session.id}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                  <div className="flex items-center gap-4">
                    <div
                      className={cn(
                        "w-11 h-11 rounded-xl flex items-center justify-center",
                        session.status === "active"
                          ? "bg-eco-green-500/10"
                          : "bg-muted"
                      )}
                    >
                      <BatteryCharging
                        className={cn(
                          "w-5 h-5",
                          session.status === "active" ? "text-eco-green-500" : "text-muted-foreground"
                        )}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2.5">
                        <span className="text-sm font-semibold font-mono">
                          {session.vehicleIdentifier}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[9px] border-transparent",
                            session.status === "active"
                              ? "bg-eco-green-500/10 text-eco-green-600 dark:text-eco-green-300"
                              : "bg-eco-green-500/10 text-eco-green-600 dark:text-eco-green-300"
                          )}
                        >
                          {session.status === "active" ? "Charging" : "Completed"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1.5 mt-1">
                        <MapPin className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[11px] text-muted-foreground">
                          {session.stationName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-8">
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                        SoC
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {session.startSoc}%
                        </span>
                        <span className="text-[10px] text-muted-foreground">→</span>
                        <BatteryIndicator soc={session.currentSoc} size="sm" />
                      </div>
                    </div>

                    {session.chargingRateKw > 0 && (
                      <div className="text-center">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                          Rate
                        </p>
                        <span className="text-xs font-mono font-semibold">
                          {session.chargingRateKw} kW
                        </span>
                      </div>
                    )}

                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                        ETA
                      </p>
                      <span className="text-xs font-mono font-semibold">
                        {session.estimatedCompletion}
                      </span>
                    </div>

                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-1">
                        Cost
                      </p>
                      <span className="text-xs font-mono font-semibold">
                        Rs.{session.cost}
                      </span>
                    </div>
                  </div>
                </div>

                {session.status === "active" && (
                  <div className="mt-4 pt-4 border-t border-border/30">
                    <div className="w-full h-1.5 bg-muted rounded-full">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-eco-green-600 to-eco-green-400 transition-all duration-1000"
                        style={{
                          width: `${((session.currentSoc - session.startSoc) / (100 - session.startSoc)) * 100}%`,
                        }}
                      />
                    </div>
                  </div>
                )}
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
