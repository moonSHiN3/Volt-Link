import { useEffect, useRef } from "react";
import { MapPin, Clock, CurrencyInr, CheckCircle } from "@phosphor-icons/react";
import { cn } from "@/lib/utils";
import gsap from "gsap";

interface ChargingSessionItemProps {
  session: any;
  index: number;
  showBadge?: boolean;
  showCost?: boolean;
  animated?: boolean;
}

export function ChargingSessionItem({
  session,
  index,
  showBadge = false,
  showCost = false,
  animated = true,
}: ChargingSessionItemProps) {
  const barRef = useRef<HTMLDivElement>(null);
  const shimmerRef = useRef<HTMLDivElement>(null);
  const glowRef = useRef<HTMLDivElement>(null);
  const waveContainerRef = useRef<HTMLDivElement>(null);
  const percentage = Math.round(session.currentSoc);
  const isActive = session.status === "active";
  const statusColor =
    percentage <= 20
      ? "text-[#ef4444]"
      : percentage <= 40
        ? "text-[#f97316]"
        : "text-[#04eaaa]";
  const barGradient =
    percentage <= 20
      ? "linear-gradient(90deg, #b91c1c, #ef4444)"
      : percentage <= 40
        ? "linear-gradient(90deg, #c2410c, #f97316)"
        : undefined;

  useEffect(() => {
    if (!animated || !isActive) return;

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

    const shimmerDuration = 1.2;
    const shimmerPause = 1.6;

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
      if (waveContainer) gsap.killTweensOf(waveContainer);
    };
  }, [percentage, index, animated, isActive]);

  const cost = session.totalCost || session.cost || 0;

  return (
    <div
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0"
      data-testid={`card-charging-${session.vehicleId || session.id}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2.5">
          <span className="font-semibold text-sm">
            {session.vehicleIdentifier || session.licensePlate || session.license_plate || "Unknown"}
          </span>
          {showBadge && (
            <span
              className={cn(
                "px-2.5 py-0.5 rounded-full text-xs font-semibold uppercase tracking-wider border",
                isActive
                  ? "bg-eco-green-500/15 text-eco-green-300 border-eco-green-500/20"
                  : "bg-muted text-muted-foreground border-transparent"
              )}
              data-testid={`badge-session-${session.vehicleId || session.id}`}
            >
              {isActive ? "Charging" : "Completed"}
            </span>
          )}
        </div>
        <span
          className={`text-2xl font-bold font-display tabular-nums ${isActive ? statusColor : "text-muted-foreground"}`}
        >
          {percentage}%
        </span>
      </div>

      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        {isActive && animated ? (
          <>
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
                  ref={waveContainerRef}
                  className="absolute top-0 h-full pointer-events-none"
                  style={{ width: "40%", left: "-40%", opacity: 0 }}
                >
                  <svg
                    width="100%"
                    height="100%"
                    viewBox="0 0 80 8"
                    preserveAspectRatio="none"
                    aria-hidden="true"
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
          </>
        ) : (
          <div
            className="absolute top-0 left-0 h-full rounded-full bg-muted-foreground/30"
            style={{ width: `${percentage}%` }}
          />
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-neutral-teal-300">
        <div className="flex items-center gap-1.5">
          <MapPin className="w-3.5 h-3.5" weight="duotone" />
          <span>{session.stationName}</span>
        </div>
        <div className="flex items-center gap-3">
          {showCost && cost > 0 && (
            <div className="flex items-center gap-1">
              <CurrencyInr className="w-3.5 h-3.5" weight="duotone" />
              <span>{cost.toLocaleString()}</span>
            </div>
          )}
          {isActive ? (
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5" weight="duotone" />
              <span>{session.estimatedCompletion}</span>
            </div>
          ) : (
            <div className="flex items-center gap-1.5">
              <CheckCircle className="w-3.5 h-3.5" weight="duotone" />
              <span>{session.kwh ? `${session.kwh} kWh` : "Done"}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
