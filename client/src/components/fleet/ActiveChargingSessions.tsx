import { useEffect, useRef } from "react";
import { Lightning, MapPin, Clock } from "@phosphor-icons/react";

import gsap from "gsap";
import { useSessions } from "@/hooks/useApi";
import { Loader2 } from "lucide-react";

export function ActiveChargingSessions() {
  const { data: sessions = [], isLoading } = useSessions();
  const activeSessions = sessions.filter((s) => s.status === "active");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div data-testid="section-active-charging">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">Active Charging Sessions</h2>
        <span className="text-sm text-muted-foreground font-display tabular-nums">
          {activeSessions.length} vehicles
        </span>
      </div>

      <div className="card-with-corners p-6">
        <div className="corner-accents" />
        <div className="space-y-4">
          {activeSessions.length > 0 ? (
            activeSessions
              .slice(0, 5)
              .map((session, idx) => (
                <ChargingSessionItem key={session.id} session={session} index={idx} />
              ))
          ) : (
            <div className="text-center py-6 text-muted-foreground text-sm">
              No active charging sessions
            </div>
          )}
        </div>
        {activeSessions.length > 5 && (
          <button
            className="w-full mt-4 py-2 text-sm font-semibold text-brand-green hover:text-brand-blue transition-colors"
            data-testid="button-view-all-sessions"
          >
            View All Sessions ({activeSessions.length}) →
          </button>
        )}
      </div>
    </div>
  );
}

function ChargingSessionItem({ session, index }: { session: any; index: number }) {
  const barRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const percentage = Math.round(session.currentSoc);
  const statusColor =
    percentage === 100
      ? "text-green-500"
      : percentage < 50
        ? "text-orange-500"
        : "text-blue-500";

  useEffect(() => {
    const bar = barRef.current;
    const shimmer = shimmerRef.current;
    const glow = glowRef.current;
    if (!bar) return;

    const staggerDelay = index * 0.15;

    gsap.fromTo(
      bar,
      { scaleX: 0 },
      {
        scaleX: 1,
        duration: 1.2,
        delay: staggerDelay,
        ease: "power3.out",
        transformOrigin: "left center",
      },
    );

    if (percentage < 100 && shimmer) {
      gsap.set(shimmer, { left: "-40%" });
      gsap.to(shimmer, {
        left: "140%",
        duration: 1.2,
        delay: staggerDelay + 1,
        repeat: -1,
        repeatDelay: 1.6,
        ease: "power2.inOut",
      });
    }

    if (percentage < 100 && glow) {
      gsap.fromTo(
        glow,
        { opacity: 0.4 },
        {
          opacity: 1,
          duration: 1.2,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: staggerDelay + 0.5,
        },
      );
    }

    return () => {
      gsap.killTweensOf(bar);
      if (shimmer) gsap.killTweensOf(shimmer);
      if (glow) gsap.killTweensOf(glow);
    };
  }, [percentage, index]);

  return (
    <div
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0"
      data-testid={`card-charging-${session.vehicleId}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">
            {session.vehicleIdentifier}
          </span>
          <span
            className={`text-2xl font-bold font-display tabular-nums ${statusColor}`}
          >
            {percentage}%
          </span>
        </div>
      </div>
      <div className="flex items-center justify-between text-sm text-neutral-teal-300">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-4 h-4" weight="duotone" />
          <span>{session.station}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-4 h-4" weight="duotone" />
          {session.estimatedCompletion}
        </div>
      </div>
      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        {percentage < 100 && (
          <div
            ref={glowRef}
            className="absolute top-0 left-0 h-full rounded-full bg-gradient-primary blur-sm"
            style={{ width: `${percentage}%`, opacity: 0.4 }}
          />
        )}
        <div
          ref={barRef}
          className="absolute top-0 left-0 h-full bg-gradient-primary rounded-full overflow-hidden"
          style={{ width: `${percentage}%` }}
        >
          {percentage < 100 && (
            <div
              ref={shimmerRef}
              className="absolute top-0 h-full w-[40%]"
              style={{
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.72), transparent)",
                left: "-40%",
              }}
            />
          )}
        </div>
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="w-4 h-4" weight="duotone" />
        <span>{session.stationName}</span>
      </div>
    </div>
  );
}
