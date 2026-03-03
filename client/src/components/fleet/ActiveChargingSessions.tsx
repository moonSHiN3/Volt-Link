import { useEffect, useRef } from "react";
import { Lightning, MapPin, Clock } from "@phosphor-icons/react";
import { mockChargingSessions } from "@/shared/mock-data-charging";
import type { ChargingSession } from "@/shared/mock-data-charging";
import gsap from "gsap";

export function ActiveChargingSessions() {
  return (
    <div data-testid="section-active-charging">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          Active Charging Sessions
        </h2>
        <span className="text-sm text-muted-foreground font-display tabular-nums">
          {mockChargingSessions.length} vehicles
        </span>
      </div>

      <div className="card-with-corners p-6">
        <div className="corner-accents" />
        <div className="space-y-4">
        {mockChargingSessions.slice(0, 5).map((session, i) => (
          <ChargingSessionItem key={session.vehicleId} session={session} index={i} />
        ))}
      </div>

      {mockChargingSessions.length > 5 && (
        <button
          className="w-full mt-4 py-2 text-sm font-semibold text-brand-green hover:text-brand-blue transition-colors"
          data-testid="button-view-all-sessions"
        >
          View All Sessions ({mockChargingSessions.length}) →
        </button>
      )}
      </div>
    </div>
  );
}

function ChargingSessionItem({ session, index = 0 }: { session: ChargingSession; index?: number }) {
  const percentage = session.currentCharge;
  const barRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);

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
      }
    );

    if (percentage < 100 && shimmer) {
      gsap.set(shimmer, { left: "-40%" });
      gsap.to(shimmer, {
        left: "140%",
        duration: 1.5,
        delay: staggerDelay + 1.5,
        repeat: -1,
        repeatDelay: 3,
        ease: "power1.inOut",
      });
    }

    if (percentage < 100 && glow) {
      gsap.fromTo(
        glow,
        { opacity: 0.2 },
        {
          opacity: 0.7,
          duration: 1.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
          delay: staggerDelay + 0.8,
        }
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
        <span className="font-semibold text-sm">{session.vehicleId}</span>
        <span className={`text-2xl font-black font-display tabular-nums ${statusColor}`}>
          {percentage}%
        </span>
      </div>
      <div className="relative h-2 rounded-full mb-2 overflow-hidden">
        <div className="absolute inset-0 bg-white/10 rounded-full" />
        {percentage < 100 && (
          <div
            ref={glowRef}
            className="absolute top-0 left-0 h-full rounded-full blur-[6px] opacity-0"
            style={{ width: `${percentage}%`, background: "linear-gradient(-136.286deg, #04eaaa, #10a6de)" }}
          />
        )}
        <div className="absolute inset-0 rounded-full overflow-hidden">
          <div
            ref={barRef}
            className="h-full bg-gradient-primary rounded-full relative overflow-hidden"
            style={{ width: `${percentage}%` }}
          >
            {percentage < 100 && (
              <div
                ref={shimmerRef}
                className="absolute top-0 h-full w-[40%]"
                style={{
                  background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.35), transparent)",
                  left: "-40%",
                }}
              />
            )}
          </div>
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
    </div>
  );
}
