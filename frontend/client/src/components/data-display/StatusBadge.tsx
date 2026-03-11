import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";

type StatusType = "active" | "charging" | "idle" | "maintenance" | "peak" | "off-peak" | "completed";

const statusConfig: Record<StatusType, { label: string; className: string }> = {
  active: {
    label: "Active",
    className: "bg-eco-green-500/15 text-eco-green-500 dark:bg-eco-green-500/20 dark:text-eco-green-300 border-transparent",
  },
  charging: {
    label: "Charging",
    className: "bg-eco-green-500/15 text-eco-green-600 dark:bg-eco-green-500/20 dark:text-eco-green-300 border-transparent",
  },
  completed: {
    label: "Completed",
    className: "bg-muted text-muted-foreground border-transparent",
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
    className: "bg-eco-green-500/15 text-eco-green-500 dark:bg-eco-green-500/20 dark:text-eco-green-300 border-transparent",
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
      className={cn("text-micro font-semibold uppercase tracking-wider", config.className, className)}
      data-testid={testId}
    >
      <span
        className={cn(
          "w-1.5 h-1.5 rounded-full mr-1.5",
          status === "active" && "bg-eco-green-500",
          status === "charging" && "bg-eco-green-500 animate-pulse-glow",
          status === "idle" && "bg-muted-foreground",
          status === "completed" && "bg-muted-foreground",
          status === "maintenance" && "bg-volt-warning",
          status === "peak" && "bg-volt-warning-red",
          status === "off-peak" && "bg-eco-green-500"
        )}
      />
      {config.label}
    </Badge>
  );
}
