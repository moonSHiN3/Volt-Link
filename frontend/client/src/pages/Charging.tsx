import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { SummaryStatCard } from "@/components/ui/SummaryStatCard";
import { ChargingSessionItem } from "@/components/fleet/ChargingSessionItem";
import {
  BatteryCharging,
  Lightning,
  Timer,
  SpinnerGap,
  CurrencyInr,
  Pulse,
  CheckCircle,
} from "@phosphor-icons/react";
import { useVehicles, useSessions } from "@/hooks/useApi";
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

            <div className="space-y-8">
              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <Pulse weight="duotone" className="w-4 h-4 text-eco-green-500" />
                  <h2 className="text-xl !font-bold flex items-baseline gap-2">
                    Active Charging Sessions
                    <span className="text-sm text-muted-foreground font-heading font-normal">
                      ({activeSessions.length})
                    </span>
                  </h2>
                </div>

                <div className="card-with-corners p-6">
                  <div className="corner-accents" />
                  <div className="space-y-4">
                    {activeSessions.length > 0 ? (
                      activeSessions.map((session: any, idx: number) => (
                        <ChargingSessionItem
                          key={session.id}
                          session={session}
                          index={idx}
                          showBadge={true}
                          showCost={true}
                          animated={true}
                        />
                      ))
                    ) : (
                      <div className="text-center py-6 text-muted-foreground text-sm">
                        No active charging sessions
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <div className="flex items-center gap-2.5 mb-4">
                  <CheckCircle weight="duotone" className="w-4 h-4 text-muted-foreground" />
                  <h2 className="text-xl !font-bold flex items-baseline gap-2">
                    Completed Sessions
                    <span className="text-sm text-muted-foreground font-heading font-normal">
                      ({completedSessions.length})
                    </span>
                  </h2>
                </div>

                <div className="card-with-corners p-6">
                  <div className="corner-accents" />
                  <div className="space-y-4">
                    {completedSessions.length > 0 ? (
                      completedSessions.map((session: any, idx: number) => (
                        <ChargingSessionItem
                          key={session.id}
                          session={session}
                          index={idx}
                          showBadge={true}
                          showCost={true}
                          animated={false}
                        />
                      ))
                    ) : (
                      <div className="text-center py-6 text-muted-foreground text-sm">
                        No completed sessions today
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
