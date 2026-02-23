import { cn } from "@/lib/utils";
import { AlertTriangle, Info, XCircle, X } from "lucide-react";
import type { Alert } from "@/shared/types";

interface AlertBannerProps {
  alert: Alert;
  onDismiss?: (id: string) => void;
}

const alertStyles = {
  critical: {
    container: "bg-volt-warning-red/10 border-volt-warning-red/30 dark:bg-volt-warning-red/15 dark:border-volt-warning-red/20",
    icon: "text-volt-warning-red",
    IconComponent: XCircle,
  },
  warning: {
    container: "bg-volt-warning/10 border-volt-warning/30 dark:bg-volt-warning/15 dark:border-volt-warning/20",
    icon: "text-volt-warning",
    IconComponent: AlertTriangle,
  },
  info: {
    container: "bg-volt-cyan-500/10 border-volt-cyan-500/30 dark:bg-volt-cyan-500/15 dark:border-volt-cyan-500/20",
    icon: "text-volt-cyan-500",
    IconComponent: Info,
  },
};

export function AlertBanner({ alert, onDismiss }: AlertBannerProps) {
  const style = alertStyles[alert.type];
  const Icon = style.IconComponent;

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-3 rounded-md border transition-all duration-200",
        style.container,
        alert.isRead && "opacity-60"
      )}
      data-testid={`alert-${alert.id}`}
    >
      <Icon className={cn("w-4 h-4 mt-0.5 shrink-0", style.icon)} />
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold">{alert.title}</p>
        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2">
          {alert.message}
        </p>
        <p className="text-[10px] text-muted-foreground mt-1 font-mono">
          {new Date(alert.timestamp).toLocaleTimeString()}
        </p>
      </div>
      {onDismiss && (
        <button
          onClick={() => onDismiss(alert.id)}
          className="text-muted-foreground transition-colors p-0.5"
          data-testid={`button-dismiss-alert-${alert.id}`}
        >
          <X className="w-3 h-3" />
        </button>
      )}
    </div>
  );
}
