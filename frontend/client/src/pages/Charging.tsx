import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { BatteryIndicator } from "@/components/data-display/BatteryIndicator";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import {
  BatteryCharging,
  Lightning,
  Timer,
  Pulse,
  MapPin,
  SpinnerGap,
  CurrencyInr,
} from "@phosphor-icons/react";
import { useVehicles, useSessions } from "@/hooks/useApi";
import { cn } from "@/lib/utils";
import { useMemo } from "react";

export default function Charging() {
  useDocumentTitle("Charging Sessions");
  usePageEnter();

  const { data: response } = useVehicles('FLEET001', 1, 1000);
  const vehicles = response?.data || [];
  const { data: sessions = [], isLoading } = useSessions();

  const chargingVehicles = vehicles.filter(v => v.status === 'charging');
  const activeSessions = sessions.filter((s: any) => s.status === "active");
  const completedSessions = sessions.filter((s: any) => s.status === "completed");

  const totalEnergyToday = useMemo(() => {
    const total = completedSessions.reduce((acc: number, s: any) => acc + (s.kwh || 0), 0) +
      activeSessions.reduce((acc: number, s: any) => acc + (s.kwh || 0), 0);
    return Math.round(total);
  }, [completedSessions, activeSessions]);

  const avgSessionTime = useMemo(() => {
    const sessionsWithTime = completedSessions.filter((s: any) => s.startTime && s.endTime);
    if (sessionsWithTime.length === 0) return "—";
    const totalMinutes = sessionsWithTime.reduce((acc: number, s: any) => {
      const start = new Date(s.startTime).getTime();
      const end = new Date(s.endTime).getTime();
      return acc + (end - start) / 60000;
    }, 0);
    const avg = totalMinutes / sessionsWithTime.length;
    const hours = Math.floor(avg / 60);
    const mins = Math.round(avg % 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  }, [completedSessions]);

  const totalCostToday = useMemo(() => {
    const total = completedSessions.reduce((acc: number, s: any) => acc + (s.totalCost || s.cost || 0), 0) +
      activeSessions.reduce((acc: number, s: any) => acc + (s.totalCost || s.cost || 0), 0);
    return Math.round(total);
  }, [completedSessions, activeSessions]);

  return (
    <div>
      <div className="page-container space-y-8">
        <div>
          <h1 className="text-heading-2xl font-heading" data-testid="text-charging-title">
            Charging Sessions
          </h1>
          <p className="text-base text-neutral-teal-300 mt-2 tracking-[0.02em]">
            Monitor active and recent charging sessions
          </p>
        </div>

        {isLoading ? (
          <div className="flex items-center justify-center p-20">
            <SpinnerGap weight="duotone" className="w-8 h-8 animate-spin text-eco-green-500" />
          </div>
        ) : sessions.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-20 text-center space-y-4">
            <BatteryCharging weight="duotone" className="w-12 h-12 text-muted-foreground/30" />
            <p className="text-muted-foreground">No charging sessions found</p>
          </div>
        ) : (
          <>
            <div className="dashboard-grid">
              <div className="card-span-3">
                <SummaryStatCard
                  label="Active Sessions"
                  value={String(activeSessions.length || chargingVehicles.length)}
                  icon={<BatteryCharging weight="duotone" className="w-5 h-5" />}
                  testId="metric-active-sessions"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Total Energy Today"
                  value={String(totalEnergyToday)}
                  suffix="kWh"
                  icon={<Lightning weight="duotone" className="w-5 h-5" />}
                  testId="metric-energy-today"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Avg Session Time"
                  value={avgSessionTime}
                  icon={<Timer weight="duotone" className="w-5 h-5" />}
                  testId="metric-avg-session"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Total Cost Today"
                  value={`₹${totalCostToday.toLocaleString()}`}
                  icon={<CurrencyInr weight="duotone" className="w-5 h-5" />}
                  testId="metric-cost-today"
                />
              </div>
            </div>

            <div className="space-y-5">
              <div className="flex items-center gap-2.5">
                <Pulse weight="duotone" className="w-4 h-4 text-muted-foreground" />
                <h2 className="text-xl !font-bold">Sessions</h2>
              </div>

              <div className="space-y-4">
                {sessions.map((session: any) => (
                  <Card key={session.id} className="p-6 rounded-lg transition-all duration-300 hover-elevate" data-testid={`card-session-${session.id}`}>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-5">
                      <div className="flex items-center gap-4">
                        <div
                          className={cn(
                            "w-11 h-11 rounded-lg flex items-center justify-center",
                            session.status === "active"
                              ? "bg-eco-green-500/10"
                              : "bg-muted"
                          )}
                        >
                          <BatteryCharging
                            weight="duotone"
                            className={cn(
                              "w-5 h-5",
                              session.status === "active" ? "text-eco-green-500" : "text-muted-foreground"
                            )}
                          />
                        </div>
                        <div>
                          <div className="flex items-center gap-2.5">
                            <span className="text-sm font-semibold font-display tabular-nums">
                              {session.licensePlate || session.license_plate || session.vehicleIdentifier || "Unknown"}
                            </span>
                            <Badge
                              variant="outline"
                              className={cn(
                                "text-micro border-transparent",
                                session.status === "active"
                                  ? "bg-eco-green-500/10 text-eco-green-600 dark:text-eco-green-300"
                                  : "bg-eco-green-500/10 text-eco-green-600 dark:text-eco-green-300"
                              )}
                            >
                              {session.status === "active" ? "Charging" : "Completed"}
                            </Badge>
                          </div>
                          <div className="flex items-center gap-1.5 mt-1">
                            <MapPin weight="duotone" className="w-3 h-3 text-muted-foreground" />
                            <span className="text-micro text-muted-foreground">
                              {session.stationName}
                            </span>
                          </div>
                        </div>
                      </div>

                      <div className="flex items-center gap-8">
                        <div className="text-center">
                          <p className="text-micro text-muted-foreground uppercase tracking-wider mb-1">
                            SoC
                          </p>
                          <div className="flex items-center gap-1.5">
                            <span className="text-micro text-muted-foreground font-display tabular-nums">
                              {session.startSoc}%
                            </span>
                            <span className="text-micro text-muted-foreground">→</span>
                            <BatteryIndicator soc={session.currentSoc} size="sm" />
                          </div>
                        </div>

                        {session.chargingRateKw > 0 && (
                          <div className="text-center">
                            <p className="text-micro text-muted-foreground uppercase tracking-wider mb-1">
                              Rate
                            </p>
                            <span className="text-xs font-display tabular-nums font-semibold">
                              {session.chargingRateKw} kW
                            </span>
                          </div>
                        )}

                        <div className="text-center">
                          <p className="text-micro text-muted-foreground uppercase tracking-wider mb-1">
                            ETA
                          </p>
                          <span className="text-xs font-display tabular-nums font-semibold">
                            {session.estimatedCompletion}
                          </span>
                        </div>

                        <div className="text-center">
                          <p className="text-micro text-muted-foreground uppercase tracking-wider mb-1">
                            Cost
                          </p>
                          <span className="text-xs font-display tabular-nums font-semibold">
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
          </>
        )}
      </div>
    </div>
  );
}
