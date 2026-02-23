import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import gsap from "gsap";
import type { LucideIcon } from "lucide-react";

interface MetricCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconColor?: string;
  trend?: { value: number; label: string };
  glowClass?: string;
  animateValue?: boolean;
  testId?: string;
}

export function MetricCard({
  title,
  value,
  icon: Icon,
  iconColor = "text-volt-cyan-500",
  trend,
  glowClass,
  animateValue = false,
  testId,
}: MetricCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);
  const valueRef = useRef<HTMLSpanElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 20, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.6, ease: "back.out(1.7)" }
    );
  }, []);

  useEffect(() => {
    if (!animateValue || !valueRef.current || typeof value !== "number") return;
    gsap.fromTo(
      valueRef.current,
      { textContent: 0 },
      {
        textContent: value,
        duration: 1.2,
        ease: "power2.out",
        snap: { textContent: 1 },
        onUpdate: function () {
          if (valueRef.current) {
            valueRef.current.textContent = Math.round(
              Number(valueRef.current.textContent || 0)
            ).toLocaleString();
          }
        },
      }
    );
  }, [value, animateValue]);

  return (
    <Card
      ref={cardRef}
      className={cn("p-5 relative group", glowClass)}
      data-testid={testId}
    >
      <div className="flex items-center justify-between gap-1 mb-3">
        <span className="text-[11px] font-medium uppercase tracking-widest text-muted-foreground">
          {title}
        </span>
        <Icon className={cn("w-4 h-4", iconColor)} />
      </div>
      <div className="flex items-end justify-between gap-1">
        <span
          ref={valueRef}
          className="text-2xl font-bold tracking-tight"
          data-testid={testId ? `${testId}-value` : undefined}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {trend && (
          <span
            className={cn(
              "text-xs font-medium",
              trend.value >= 0 ? "text-volt-success" : "text-volt-warning-red"
            )}
          >
            {trend.value >= 0 ? "+" : ""}
            {trend.value}% {trend.label}
          </span>
        )}
      </div>
    </Card>
  );
}
