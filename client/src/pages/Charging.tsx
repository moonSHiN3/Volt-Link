import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { StatusBadge } from "@/components/data-display/StatusBadge";
import { MetricCard } from "@/components/data-display/MetricCard";
import {
  BatteryCharging,
  Zap,
  Clock,
  Activity,
  Car,
  MapPin,
} from "lucide-react";
import { mockVehicles, mockStations } from "@/shared/mock-data";
import { cn } from "@/lib/utils";

const mockSessions = [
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
  const activeSessions = mockSessions.filter((s) => s.status === "active");
  const chargingVehicles = mockVehicles.filter((v) => v.status === "charging");

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6 max-w-[1400px] mx-auto">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold tracking-tight" data-testid="text-charging-title">
            Charging Sessions
          </h1>
          <p className="text-sm text-muted-foreground">
            Monitor active and recent charging sessions
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <MetricCard
            title="Active Sessions"
            value={activeSessions.length}
            icon={BatteryCharging}
            iconColor="text-volt-cyan-500"
            animateValue
            testId="metric-active-sessions"
          />
          <MetricCard
            title="Total Energy Today"
            value="342 kWh"
            icon={Zap}
            iconColor="text-volt-success"
            testId="metric-energy-today"
          />
          <MetricCard
            title="Avg Session Time"
            value="1h 24m"
            icon={Clock}
            iconColor="text-muted-foreground"
            testId="metric-avg-session"
          />
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-volt-cyan-500" />
            <h2 className="text-sm font-semibold">Sessions</h2>
          </div>

          <div className="space-y-3">
            {mockSessions.map((session) => (
              <Card key={session.id} className="p-4" data-testid={`card-session-${session.id}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={cn(
                        "w-10 h-10 rounded-md flex items-center justify-center",
                        session.status === "active"
                          ? "bg-volt-cyan-500/15 dark:bg-volt-cyan-500/20"
                          : "bg-muted"
                      )}
                    >
                      <BatteryCharging
                        className={cn(
                          "w-5 h-5",
                          session.status === "active" ? "text-volt-cyan-500" : "text-muted-foreground"
                        )}
                      />
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold font-mono">
                          {session.vehicleIdentifier}
                        </span>
                        <Badge
                          variant="outline"
                          className={cn(
                            "text-[9px] border-transparent",
                            session.status === "active"
                              ? "bg-volt-cyan-500/15 text-volt-cyan-600 dark:text-volt-cyan-300"
                              : "bg-volt-success/15 text-volt-success dark:text-volt-success-light"
                          )}
                        >
                          {session.status === "active" ? "Charging" : "Completed"}
                        </Badge>
                      </div>
                      <div className="flex items-center gap-1 mt-0.5">
                        <MapPin className="w-3 h-3 text-muted-foreground" />
                        <span className="text-[11px] text-muted-foreground">
                          {session.stationName}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-6">
                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                        SoC
                      </p>
                      <div className="flex items-center gap-1.5">
                        <span className="text-[10px] text-muted-foreground font-mono">
                          {session.startSoc}%
                        </span>
                        <span className="text-[10px] text-muted-foreground">to</span>
                        <BatteryIndicator soc={session.currentSoc} size="sm" />
                      </div>
                    </div>

                    {session.chargingRateKw > 0 && (
                      <div className="text-center">
                        <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                          Rate
                        </p>
                        <span className="text-xs font-mono font-semibold">
                          {session.chargingRateKw} kW
                        </span>
                      </div>
                    )}

                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                        ETA
                      </p>
                      <span className="text-xs font-mono font-semibold">
                        {session.estimatedCompletion}
                      </span>
                    </div>

                    <div className="text-center">
                      <p className="text-[10px] text-muted-foreground uppercase tracking-wider mb-0.5">
                        Cost
                      </p>
                      <span className="text-xs font-mono font-semibold">
                        Rs.{session.cost}
                      </span>
                    </div>
                  </div>
                </div>

                {session.status === "active" && (
                  <div className="mt-3 pt-3 border-t border-border/50">
                    <div className="w-full h-1.5 bg-muted rounded-full">
                      <div
                        className="h-full rounded-full bg-gradient-to-r from-volt-cyan-600 to-volt-cyan-400 transition-all duration-1000"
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
    </ScrollArea>
  );
}
