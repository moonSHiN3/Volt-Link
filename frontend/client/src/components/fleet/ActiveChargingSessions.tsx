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
  const tipGlowRef = useRef<HTMLDivElement>(null);
  const waveRef = useRef<SVGPathElement>(null);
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

    const wave = waveRef.current;
    if (percentage < 100 && wave) {
      const totalLength = wave.getTotalLength();
      gsap.set(wave, {
        strokeDasharray: totalLength,
        strokeDashoffset: totalLength,
        opacity: 0,
      });

      const waveTl = gsap.timeline({
        repeat: -1,
        delay: staggerDelay + 1,
        repeatDelay: shimmerPause - 0.3,
      });

      waveTl.to(wave, { opacity: 0.9, duration: 0.15 });
      waveTl.to(wave, {
        strokeDashoffset: -totalLength,
        duration: shimmerDuration,
        ease: "power2.inOut",
      }, "<");
      waveTl.to(wave, { opacity: 0, duration: 0.2 }, `-=${0.25}`);
      waveTl.set(wave, { strokeDashoffset: totalLength });
    }

    return () => {
      gsap.killTweensOf(bar);
      if (shimmer) gsap.killTweensOf(shimmer);
      if (glow) gsap.killTweensOf(glow);
      if (tipGlow) gsap.killTweensOf(tipGlow);
      if (wave) gsap.killTweensOf(wave);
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
              className="absolute top-0 right-0 h-full"
              style={{
                width: "6px",
                background: "linear-gradient(90deg, transparent, rgba(255,255,255,0.9))",
                opacity: 0,
              }}
            />
          )}
          {percentage < 100 && (
            <svg
              className="absolute inset-0 pointer-events-none"
              width="100%"
              height="100%"
              viewBox="0 0 200 8"
              preserveAspectRatio="none"
            >
              <path
                ref={waveRef}
                d="M0,4 Q5,0 10,4 Q15,8 20,4 Q25,0 30,4 Q35,8 40,4 Q45,0 50,4 Q55,8 60,4 Q65,0 70,4 Q75,8 80,4 Q85,0 90,4 Q95,8 100,4 Q105,0 110,4 Q115,8 120,4 Q125,0 130,4 Q135,8 140,4 Q145,0 150,4 Q155,8 160,4 Q165,0 170,4 Q175,8 180,4 Q185,0 190,4 Q195,8 200,4"
                fill="none"
                stroke={`url(#waveGrad-${session.id})`}
                strokeWidth="1.5"
                strokeLinecap="round"
                opacity="0"
              />
              <defs>
                <linearGradient id={`waveGrad-${session.id}`} x1="0%" y1="0%" x2="100%" y2="0%">
                  <stop offset="0%" stopColor="#04eaaa" />
                  <stop offset="100%" stopColor="#10a6de" />
                </linearGradient>
              </defs>
            </svg>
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
