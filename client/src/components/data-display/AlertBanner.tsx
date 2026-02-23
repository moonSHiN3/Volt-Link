import { cn } from "@/lib/utils";
import { AlertTriangle, Info, XCircle, X } from "lucide-react";
import type { Alert } from "@/shared/types";

interface AlertBannerProps {
  alert: Alert;
  onDismiss?: (id: string) => void;
}

const alertStyles = {
  critical: {
    container: "bg-volt-warning-red/5 border-volt-warning-red/20 dark:bg-volt-warning-red/8 dark:border-volt-warning-red/15 animate-pulse-border",
    icon: "text-volt-warning-red",
    titleColor: "text-volt-warning-red",
    IconComponent: XCircle,
  },
  warning: {
    container: "bg-volt-warning/5 border-volt-warning/20 dark:bg-volt-warning/8 dark:border-volt-warning/15",
    icon: "text-volt-warning",
    titleColor: "text-volt-warning",
    IconComponent: AlertTriangle,
  },
  info: {
    container: "bg-muted/50 border-border",
    icon: "text-muted-foreground",
    titleColor: "text-foreground",
    IconComponent: Info,
  },
};

export function AlertBanner({ alert, onDismiss }: AlertBannerProps) {
  const style = alertStyles[alert.type];
  const Icon = style.IconComponent;

  return (
    <div
      className={cn(
        "flex items-center justify-between gap-4 px-5 py-4 rounded-xl border transition-all duration-300",
        style.container,
        alert.isRead && "opacity-50"
      )}
      data-testid={`alert-${alert.id}`}
    >
      <div className="flex items-center gap-3 flex-1 min-w-0">
        <Icon className={cn("w-5 h-5 shrink-0", style.icon)} />
        <div className="flex-1 min-w-0">
          <p className={cn("text-sm font-semibold", style.titleColor)}>{alert.title}</p>
          <p className="text-xs text-muted-foreground mt-0.5 line-clamp-1">
            {alert.message}
          </p>
        </div>
        <span className="text-[10px] text-muted-foreground font-mono shrink-0">
          {new Date(alert.timestamp).toLocaleTimeString()}
        </span>
      </div>
      {onDismiss && (
        <button
          onClick={() => onDismiss(alert.id)}
          className="text-muted-foreground hover:text-foreground transition-colors p-1 rounded-lg hover:bg-muted/50"
          data-testid={`button-dismiss-alert-${alert.id}`}
        >
          <X className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
