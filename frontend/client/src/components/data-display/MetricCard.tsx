import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";
import gsap from "gsap";
interface MetricCardProps {
  title: string;
  value: string | number;
  icon: React.ComponentType<{ className?: string; weight?: string }>;
  iconColor?: string;
  trend?: { value: number; label: string };
  glowClass?: string;
  animateValue?: boolean;
  testId?: string;
  variant?: "default" | "warning";
}

export function MetricCard({
  title,
  value,
  icon: Icon,
  iconColor = "text-muted-foreground",
  trend,
  glowClass,
  animateValue = false,
  testId,
  variant = "default",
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
      className={cn(
        "p-6 relative group transition-all duration-300 hover-elevate gradient-border-card",
        glowClass
      )}
      data-testid={testId}
    >
      <div className="flex items-center gap-2.5 mb-4">
        <div className={cn(
          "w-8 h-8 rounded-lg flex items-center justify-center",
          variant === "warning" ? "bg-volt-warning-red/10" : "bg-muted"
        )}>
          <Icon className={cn("w-4 h-4", variant === "warning" ? "text-volt-warning-red" : iconColor)} weight="duotone" />
        </div>
        <span className="text-micro font-semibold uppercase tracking-[0.15em] text-muted-foreground">
          {title}
        </span>
      </div>
      <div className="space-y-1.5">
        <span
          ref={valueRef}
          className={cn(
            "text-3xl font-bold tracking-tight block",
            variant === "warning" && "text-volt-warning-red"
          )}
          data-testid={testId ? `${testId}-value` : undefined}
        >
          {typeof value === "number" ? value.toLocaleString() : value}
        </span>
        {trend && (
          <span
            className={cn(
              "text-sm font-medium",
              trend.value >= 0 ? "text-eco-green-500" : "text-volt-warning-red"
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
