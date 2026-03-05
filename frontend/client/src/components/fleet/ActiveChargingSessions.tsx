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
      <div className="flex items-center mb-4">
        <h2 className="text-lg font-semibold flex items-baseline gap-2">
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
  const tipGlowRef = useRef<HTMLDivElement>(null);
  const waveContainerRef = useRef<HTMLDivElement>(null);
  const percentage = Math.round(session.currentSoc);
  const statusColor =
    percentage <= 20
      ? "text-[#ff4444]"
      : percentage <= 40
        ? "text-[#f97316]"
        : "text-[#04eaaa]";
  const barGradient =
    percentage <= 20
      ? "linear-gradient(90deg, #b91c1c, #ff4444)"
      : percentage <= 40
        ? "linear-gradient(90deg, #c2410c, #f97316)"
        : undefined;

  useEffect(() => {
    const bar = barRef.current;
    const shimmer = shimmerRef.current;
    const glow = glowRef.current;
    const tipGlow = tipGlowRef.current;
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

    const waveContainer = waveContainerRef.current;
    if (percentage < 100 && waveContainer) {
      gsap.set(waveContainer, { left: "-40%", opacity: 0 });
      gsap.to(waveContainer, {
        left: "140%",
        duration: shimmerDuration,
        delay: staggerDelay + 1,
        repeat: -1,
        repeatDelay: shimmerPause,
        ease: "power2.inOut",
      });
      gsap.fromTo(
        waveContainer,
        { opacity: 0 },
        {
          keyframes: [
            { opacity: 0, duration: 0 },
            { opacity: 0.52, duration: shimmerDuration * 0.1 },
            { opacity: 0.52, duration: shimmerDuration * 0.75 },
            { opacity: 0, duration: shimmerDuration * 0.15 },
          ],
          delay: staggerDelay + 1,
          repeat: -1,
          repeatDelay: shimmerPause,
          ease: "none",
        },
      );
    }

    return () => {
      gsap.killTweensOf(bar);
      if (shimmer) gsap.killTweensOf(shimmer);
      if (glow) gsap.killTweensOf(glow);
      if (tipGlow) gsap.killTweensOf(tipGlow);
      if (waveContainer) gsap.killTweensOf(waveContainer);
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
            className={`absolute top-0 left-0 h-full rounded-full blur-sm ${barGradient ? '' : 'bg-gradient-primary'}`}
            style={{ width: `${percentage}%`, opacity: 0.4, ...(barGradient ? { background: barGradient } : {}) }}
          />
        )}
        <div
          ref={barRef}
          className={`absolute top-0 left-0 h-full rounded-full overflow-hidden ${barGradient ? '' : 'bg-gradient-primary'}`}
          style={{ width: `${percentage}%`, ...(barGradient ? { background: barGradient } : {}) }}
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
              className="absolute top-0 right-0 h-full"
              style={{
                width: "6px",
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.9))",
                opacity: 0,
              }}
            />
          )}
          {percentage < 100 && (
            <div
              ref={waveContainerRef}
              className="absolute top-0 h-full pointer-events-none"
              style={{ width: "40%", left: "-40%", opacity: 0 }}
            >
              <svg
                width="100%"
                height="100%"
                viewBox="0 0 80 8"
                preserveAspectRatio="none"
              >
                <path
                  d="M0,4 Q5,0 10,4 Q15,8 20,4 Q25,0 30,4 Q35,8 40,4 Q45,0 50,4 Q55,8 60,4 Q65,0 70,4 Q75,8 80,4"
                  fill="none"
                  stroke="rgba(255, 255, 255, 1)"
                  strokeWidth="1.5"
                  strokeLinecap="round"
                />
              </svg>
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
