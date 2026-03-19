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
  MapPin,
  CalendarBlank,
  CaretDown,
} from "@phosphor-icons/react";
import { useVehicles, useSessions, useFleetSessions } from "@/hooks/useApi";
import { useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function Charging() {
  useDocumentTitle("Charging Sessions");
  usePageEnter();

  const [selectedCity, setSelectedCity] = useState<string>("all");
  const [showCityMenu, setShowCityMenu] = useState(false);
  const [isStuck, setIsStuck] = useState(false);
  const sentinelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const sentinel = sentinelRef.current;
    const scrollArea = document.getElementById("main-scroll-area");
    if (!sentinel || !scrollArea) return;

    const observer = new IntersectionObserver(
      ([entry]) => setIsStuck(!entry.isIntersecting),
      { root: scrollArea, threshold: 0 }
    );
    observer.observe(sentinel);
    return () => observer.disconnect();
  }, []);

  const { data: response } = useVehicles('FLEET001', 1, 1000);
  const vehicles = response?.data || [];
  const { data: sessions = [], isLoading } = useSessions();

  const todayFilters = useMemo(() => {
    const now = new Date();
    const startOfToday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return { startDate: startOfToday.toISOString(), endDate: now.toISOString() };
  }, []);
  const { data: todaySessions = [] } = useFleetSessions('FLEET001', todayFilters);

  const yesterdayFilters = useMemo(() => {
    const now = new Date();
    const startOfYesterday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate() - 1));
    const endOfYesterday = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), now.getUTCDate()));
    return { startDate: startOfYesterday.toISOString(), endDate: endOfYesterday.toISOString() };
  }, []);
  const { data: yesterdaySessions = [], isSuccess: yesterdayLoaded } = useFleetSessions('FLEET001', yesterdayFilters);

  const cities = useMemo(() => {
    const citySet = new Set<string>();
    sessions.forEach((s: any) => {
      if (s.city) citySet.add(s.city);
    });
    return Array.from(citySet).sort();
  }, [sessions]);

  const filteredSessions = useMemo(() => {
    if (selectedCity === "all") return sessions;
    return sessions.filter((s: any) => s.city === selectedCity);
  }, [sessions, selectedCity]);

  const chargingVehicles = vehicles.filter(v => v.status === 'charging');
  const activeSessions = filteredSessions.filter((s: any) => s.status === "active");
  const completedSessions = filteredSessions.filter((s: any) => s.status === "completed");

  const totalEnergyToday = useMemo(() => {
    return Math.round(todaySessions.reduce((acc: number, s: any) => acc + (s.kwh || 0), 0));
  }, [todaySessions]);

  const totalCostToday = useMemo(() => {
    return Math.round(todaySessions.reduce((acc: number, s: any) => acc + (s.totalCost || 0), 0));
  }, [todaySessions]);

  const avgSessionTime = useMemo(() => {
    const completed = todaySessions.filter((s: any) => s.status !== 'active' && s.startTime && s.endTime);
    if (completed.length === 0) return "—";
    const totalMinutes = completed.reduce((acc: number, s: any) => {
      return acc + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000;
    }, 0);
    const avg = totalMinutes / completed.length;
    const hours = Math.floor(avg / 60);
    const mins = Math.round(avg % 60);
    return hours > 0 ? `${hours}h ${mins}m` : `${mins}m`;
  }, [todaySessions]);

  const prevTotalEnergy = useMemo(() => {
    return Math.round(yesterdaySessions.reduce((acc: number, s: any) => acc + (s.kwh || 0), 0));
  }, [yesterdaySessions]);

  const prevTotalCost = useMemo(() => {
    return Math.round(yesterdaySessions.reduce((acc: number, s: any) => acc + (s.totalCost || 0), 0));
  }, [yesterdaySessions]);

  const todayAvgTimeMinutes = useMemo(() => {
    const completed = todaySessions.filter((s: any) => s.status !== 'active' && s.startTime && s.endTime);
    if (completed.length === 0) return 0;
    return completed.reduce((acc: number, s: any) => {
      return acc + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000;
    }, 0) / completed.length;
  }, [todaySessions]);

  const prevAvgTimeMinutes = useMemo(() => {
    const completed = yesterdaySessions.filter((s: any) => s.status !== 'active' && s.startTime && s.endTime);
    if (completed.length === 0) return 0;
    return completed.reduce((acc: number, s: any) => {
      return acc + (new Date(s.endTime).getTime() - new Date(s.startTime).getTime()) / 60000;
    }, 0) / completed.length;
  }, [yesterdaySessions]);

  function calcComparison(current: number, previous: number): { percent: number; periodLabel: string } | null {
    if (!yesterdayLoaded) return null;
    if (previous === 0 && current === 0) return null;
    if (previous === 0) return null;
    const pct = ((current - previous) / previous) * 100;
    return { percent: pct, periodLabel: "vs yesterday" };
  }

  return (
    <div>
      <div ref={sentinelRef} aria-hidden="true" />
      <div className={`sticky top-[48px] z-20 px-12 pt-8 pb-4 transition-all duration-300 ${isStuck ? "bg-neutral-teal-950/80 backdrop-blur-xl border-b border-white/5" : "border-b border-transparent"}`} data-testid="section-charging-header">
        <div className="max-w-[1600px] mx-auto flex items-center justify-between gap-4 flex-wrap">
          <div>
            <h1 className="text-heading-2xl font-heading" data-testid="text-charging-title">
              Charging Sessions
            </h1>
            <p className="text-base text-neutral-teal-300 mt-1 tracking-[0.02em]">
              Monitor active and recent charging sessions
            </p>
          </div>
          <div className="flex items-center gap-3" data-testid="section-charging-filters">
            <div className="flex items-center gap-2 px-4 py-2 rounded-md border border-border bg-muted/30">
              <CalendarBlank weight="duotone" className="w-4 h-4 text-muted-foreground" />
              <span className="text-sm font-heading text-foreground">
                {new Date().toLocaleDateString('en-IN', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}
              </span>
            </div>
            <div className="relative">
              <Button
                variant="outline"
                onClick={() => setShowCityMenu(v => !v)}
                data-testid="select-city-filter"
              >
                <MapPin weight="duotone" className="w-4 h-4" />
                <span className="max-w-[200px] truncate">{selectedCity === "all" ? "All Cities" : selectedCity}</span>
                <CaretDown className="w-3.5 h-3.5" weight="bold" />
              </Button>
              {showCityMenu && (
                <>
                  <div className="fixed inset-0 z-[999]" onClick={() => setShowCityMenu(false)} />
                  <div className="absolute top-full right-0 mt-2 z-[1000] min-w-[180px]">
                    <div className="card-with-corners p-2">
                      <div className="corner-accents" aria-hidden="true" />
                      <button
                        className={cn("action-menu-item", selectedCity === "all" && "bg-white/10")}
                        onClick={() => { setSelectedCity("all"); setShowCityMenu(false); }}
                        data-testid="option-city-all"
                      >
                        All Cities
                      </button>
                      {cities.map((city) => (
                        <button
                          key={city}
                          className={cn("action-menu-item", selectedCity === city && "bg-white/10")}
                          onClick={() => { setSelectedCity(city); setShowCityMenu(false); }}
                          data-testid={`option-city-${city}`}
                        >
                          {city}
                        </button>
                      ))}
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
      <div className="page-container space-y-8 !pt-4">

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
                  value={String(activeSessions.length || (selectedCity === "all" ? chargingVehicles.length : 0))}
                  icon={<BatteryCharging weight="duotone" className="w-5 h-5" />}
                  comparison={calcComparison(todaySessions.length, yesterdaySessions.length)}
                  tooltip="Number of charging sessions currently in progress"
                  testId="metric-active-sessions"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Total Energy Today"
                  value={String(totalEnergyToday)}
                  suffix="kWh"
                  icon={<Lightning weight="duotone" className="w-5 h-5" />}
                  comparison={calcComparison(totalEnergyToday, prevTotalEnergy)}
                  tooltip="Total energy dispensed across all charging sessions today"
                  testId="metric-energy-today"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Avg Session Time"
                  value={avgSessionTime}
                  icon={<Timer weight="duotone" className="w-5 h-5" />}
                  comparison={calcComparison(todayAvgTimeMinutes, prevAvgTimeMinutes)}
                  tooltip="Average duration of a charging session today"
                  testId="metric-avg-session"
                />
              </div>
              <div className="card-span-3">
                <SummaryStatCard
                  label="Total Cost Today"
                  value={`₹${totalCostToday.toLocaleString()}`}
                  icon={<CurrencyInr weight="duotone" className="w-5 h-5" />}
                  comparison={calcComparison(totalCostToday, prevTotalCost)}
                  tooltip="Total charging cost incurred across all sessions today"
                  testId="metric-cost-today"
                />
              </div>
            </div>

            <div className="space-y-8">
              <div>
                <h2 className="text-xl !font-bold flex items-baseline gap-2 mb-4">
                  Active Charging Sessions
                  <span className="text-sm text-muted-foreground font-heading font-normal">
                    ({activeSessions.length})
                  </span>
                </h2>

                <div className="card-with-corners p-6">
                  <div className="corner-accents" aria-hidden="true" />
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
                        No active charging sessions{selectedCity !== "all" ? ` in ${selectedCity}` : ""}
                      </div>
                    )}
                  </div>
                </div>
              </div>

              <div>
                <h2 className="text-xl !font-bold flex items-baseline gap-2 mb-4">
                  Completed Sessions
                  <span className="text-sm text-muted-foreground font-heading font-normal">
                    ({completedSessions.length})
                  </span>
                </h2>

                <div className="card-with-corners p-6">
                  <div className="corner-accents" aria-hidden="true" />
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
                        No completed sessions{selectedCity !== "all" ? ` in ${selectedCity}` : " today"}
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
