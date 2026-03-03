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
  const itemRef = useRef<HTMLDivElement>(null);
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
    if (!barRef.current) return;

    const tl = gsap.timeline();

    tl.fromTo(
      barRef.current,
      { width: "0%" },
      {
        width: `${percentage}%`,
        duration: 1.2,
        delay: index * 0.15,
        ease: "power3.out",
      }
    );

    if (percentage < 100 && shimmerRef.current) {
      gsap.fromTo(
        shimmerRef.current,
        { x: "-100%" },
        {
          x: "200%",
          duration: 2,
          delay: index * 0.15 + 1.2,
          repeat: -1,
          repeatDelay: 3,
          ease: "power1.inOut",
        }
      );
    }

    if (percentage < 100 && glowRef.current) {
      gsap.to(glowRef.current, {
        opacity: 0.6,
        duration: 1.5,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: index * 0.15 + 0.8,
      });
    }

    return () => {
      tl.kill();
      if (shimmerRef.current) gsap.killTweensOf(shimmerRef.current);
      if (glowRef.current) gsap.killTweensOf(glowRef.current);
    };
  }, [percentage, index]);

  const handleMouseEnter = () => {
    if (!itemRef.current) return;
    gsap.to(itemRef.current, {
      scale: 1.02,
      x: 4,
      duration: 0.3,
      ease: "power2.out",
    });
    if (barRef.current) {
      gsap.to(barRef.current, {
        height: "12px",
        duration: 0.3,
        ease: "power2.out",
      });
    }
    if (glowRef.current) {
      gsap.to(glowRef.current, {
        opacity: 0.8,
        duration: 0.3,
        overwrite: "auto",
      });
    }
  };

  const handleMouseLeave = () => {
    if (!itemRef.current) return;
    gsap.to(itemRef.current, {
      scale: 1,
      x: 0,
      duration: 0.3,
      ease: "power2.out",
    });
    if (barRef.current) {
      gsap.to(barRef.current, {
        height: "8px",
        duration: 0.3,
        ease: "power2.out",
      });
    }
    if (percentage < 100 && glowRef.current) {
      gsap.to(glowRef.current, {
        opacity: 0,
        duration: 0.3,
        overwrite: "auto",
        onComplete: () => {
          if (glowRef.current) {
            gsap.to(glowRef.current, {
              opacity: 0.6,
              duration: 1.5,
              repeat: -1,
              yoyo: true,
              ease: "sine.inOut",
            });
          }
        },
      });
    }
  };

  return (
    <div
      ref={itemRef}
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0 cursor-pointer rounded-lg px-2 -mx-2 py-2 transition-colors hover:bg-white/[0.03]"
      data-testid={`card-charging-${session.vehicleId}`}
      onMouseEnter={handleMouseEnter}
      onMouseLeave={handleMouseLeave}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm">{session.vehicleId}</span>
        <span className={`text-2xl font-black font-display tabular-nums ${statusColor}`}>
          {percentage}%
        </span>
      </div>
      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        <div
          ref={barRef}
          className="absolute top-0 left-0 h-full bg-gradient-primary rounded-full"
          style={{ width: 0 }}
        >
          <div
            ref={shimmerRef}
            className="absolute inset-0 w-1/3 bg-gradient-to-r from-transparent via-white/25 to-transparent"
          />
        </div>
        {percentage < 100 && (
          <div
            ref={glowRef}
            className="absolute top-0 h-full bg-gradient-primary rounded-full blur-sm opacity-0"
            style={{ width: `${percentage}%` }}
          />
        )}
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
