import { cn } from "@/lib/utils";

interface BatteryIndicatorProps {
  soc: number;
  size?: "sm" | "md" | "lg";
  showLabel?: boolean;
  className?: string;
}

export function BatteryIndicator({
  soc,
  size = "md",
  showLabel = true,
  className,
}: BatteryIndicatorProps) {
  const getColor = () => {
    if (soc <= 20) return "bg-volt-warning-red";
    if (soc <= 40) return "bg-volt-warning";
    if (soc <= 70) return "bg-eco-green-500";
    return "bg-eco-green-500";
  };

  const getGlow = () => {
    if (soc <= 20) return "shadow-[0_0_8px_rgba(255,68,68,0.4)]";
    if (soc <= 40) return "shadow-[0_0_8px_rgba(249,115,22,0.3)]";
    return "";
  };

  const sizeClasses = {
    sm: "h-1.5 w-12",
    md: "h-2 w-20",
    lg: "h-3 w-28",
  };

  return (
    <div className={cn("flex items-center gap-2", className)}>
      <div
        className={cn(
          "rounded-full bg-muted relative",
          sizeClasses[size],
          getGlow()
        )}
      >
        <div
          className={cn(
            "absolute inset-y-0 left-0 rounded-full transition-all duration-500",
            getColor()
          )}
          style={{ width: `${Math.min(soc, 100)}%` }}
        />
      </div>
      {showLabel && (
        <span
          className={cn(
            "text-xs font-heading font-medium tabular-nums",
            soc <= 20 ? "text-volt-warning-red" : "text-muted-foreground"
          )}
        >
          {soc}%
        </span>
      )}
    </div>
  );
}
