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

const PARTICLE_COUNT = 6;

function ChargingSessionItem({ session, index }: { session: any; index: number }) {
  const barRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const tipGlowRef = useRef<HTMLDivElement>(null);
  const particlesRef = useRef<HTMLDivElement>(null);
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
    const tipGlow = tipGlowRef.current;
    const particlesContainer = particlesRef.current;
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

    const shimmerDuration = 1.2;
    const shimmerPause = 1.6;
    const cycleDuration = shimmerDuration + shimmerPause;

    if (percentage < 100 && shimmer) {
      gsap.set(shimmer, { left: "-40%" });
      gsap.to(shimmer, {
        left: "140%",
        duration: shimmerDuration,
        delay: staggerDelay + 1,
        repeat: -1,
        repeatDelay: shimmerPause,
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

    if (percentage < 100 && tipGlow) {
      gsap.fromTo(
        tipGlow,
        { opacity: 0, scale: 0.6 },
        {
          opacity: 1,
          scale: 1,
          duration: 0.4,
          delay: staggerDelay + 1,
          ease: "back.out(2)",
        },
      );
      gsap.to(tipGlow, {
        scale: 1.3,
        opacity: 0.5,
        duration: 0.8,
        repeat: -1,
        yoyo: true,
        ease: "sine.inOut",
        delay: staggerDelay + 1.4,
      });
    }

    if (percentage < 100 && particlesContainer) {
      const particles = particlesContainer.children;
      Array.from(particles).forEach((particle, i) => {
        const el = particle as HTMLElement;
        const trailOffset = 0.15 + i * 0.08;
        const particleDuration = 0.7 + Math.random() * 0.4;
        const firstDelay = staggerDelay + 1 + trailOffset;

        gsap.set(el, { left: "0%", opacity: 0, y: (Math.random() - 0.5) * 6 });

        gsap.to(el, {
          left: "100%",
          duration: particleDuration,
          delay: firstDelay,
          repeat: -1,
          repeatDelay: cycleDuration - particleDuration,
          ease: "power1.out",
          onRepeat: () => {
            gsap.set(el, { y: (Math.random() - 0.5) * 6 });
          },
        });

        gsap.fromTo(
          el,
          { opacity: 0 },
          {
            keyframes: [
              { opacity: 0, duration: 0 },
              { opacity: 1, duration: particleDuration * 0.12 },
              { opacity: 1, duration: particleDuration * 0.58 },
              { opacity: 0, duration: particleDuration * 0.3 },
            ],
            delay: firstDelay,
            repeat: -1,
            repeatDelay: cycleDuration - particleDuration,
            ease: "none",
          },
        );
      });
    }

    return () => {
      gsap.killTweensOf(bar);
      if (shimmer) gsap.killTweensOf(shimmer);
      if (glow) gsap.killTweensOf(glow);
      if (tipGlow) gsap.killTweensOf(tipGlow);
      if (particlesContainer) {
        Array.from(particlesContainer.children).forEach((p) => gsap.killTweensOf(p));
      }
    };
  }, [percentage, index]);

  return (
    <div
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0"
      data-testid={`card-charging-${session.vehicleId}`}
    >
      <div className="flex items-center justify-between mb-2">
        <span className="font-semibold text-sm">
          {session.vehicleIdentifier}
        </span>
        <span
          className={`text-2xl font-bold font-display tabular-nums ${statusColor}`}
        >
          {percentage}%
        </span>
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
          {percentage < 100 && (
            <div
              ref={tipGlowRef}
              className="absolute top-1/2 -translate-y-1/2 right-0 w-3 h-3 rounded-full"
              style={{
                background: "radial-gradient(circle, rgba(4,234,170,0.9) 0%, rgba(16,166,222,0.6) 40%, transparent 70%)",
                filter: "blur(1px)",
                opacity: 0,
              }}
            />
          )}
          {percentage < 100 && (
            <div ref={particlesRef} className="absolute inset-0 pointer-events-none">
              {Array.from({ length: PARTICLE_COUNT }).map((_, i) => (
                <div
                  key={i}
                  className="absolute top-1/2 -translate-y-1/2 rounded-full"
                  style={{
                    width: `${3 + Math.random() * 2}px`,
                    height: `${3 + Math.random() * 2}px`,
                    background: i % 2 === 0
                      ? "#04eaaa"
                      : "#10a6de",
                    boxShadow: i % 2 === 0
                      ? "0 0 6px 2px rgba(4, 234, 170, 0.8), 0 0 12px rgba(4, 234, 170, 0.4)"
                      : "0 0 6px 2px rgba(16, 166, 222, 0.8), 0 0 12px rgba(16, 166, 222, 0.4)",
                    opacity: 0,
                    left: "0%",
                  }}
                />
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between text-sm text-neutral-teal-300">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" weight="duotone" />
          <span>{session.stationName}</span>
        </div>
        <div className="flex items-center gap-1.5">
          <Clock className="w-3.5 h-3.5" weight="duotone" />
          <span>{session.estimatedCompletion}</span>
        </div>
      </div>
    </div>
  );
}
