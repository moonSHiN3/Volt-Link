import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusType = "active" | "charging" | "idle" | "maintenance" | "peak" | "off-peak";

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  active: {
    label: "Active",
    className: "bg-volt-success/15 text-volt-success dark:bg-volt-success/20 dark:text-volt-success-light border-transparent",
  },
  charging: {
    label: "Charging",
    className: "bg-volt-cyan-500/15 text-volt-cyan-600 dark:bg-volt-cyan-500/20 dark:text-volt-cyan-300 border-transparent",
  },
  idle: {
    label: "Idle",
    className: "bg-muted text-muted-foreground border-transparent",
  },
  maintenance: {
    label: "Maintenance",
    className: "bg-volt-warning/15 text-volt-warning dark:bg-volt-warning/20 dark:text-volt-warning border-transparent",
  },
  peak: {
    label: "Peak",
    className: "bg-volt-warning-red/15 text-volt-warning-red dark:bg-volt-warning-red/20 dark:text-volt-warning-red border-transparent",
  },
  "off-peak": {
    label: "Off-Peak",
    className: "bg-volt-success/15 text-volt-success dark:bg-volt-success/20 dark:text-volt-success-light border-transparent",
  },
};

interface StatusBadgeProps {
  status: StatusType;
  className?: string;
  testId?: string;
}

export function StatusBadge({ status, className, testId }: StatusBadgeProps) {
  const config = statusConfig[status];
  return (
    <Badge
      variant="outline"
      className={cn("text-[10px] font-semibold uppercase tracking-wider", config.className, className)}
      data-testid={testId}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full mr-1.5",
          status === "active" && "bg-volt-success",
          status === "charging" && "bg-volt-cyan-500 animate-pulse-glow",
          status === "idle" && "bg-muted-foreground",
          status === "maintenance" && "bg-volt-warning",
          status === "peak" && "bg-volt-warning-red",
          status === "off-peak" && "bg-volt-success"
        )}
      />
      {config.label}
    </Badge>
  );
}
