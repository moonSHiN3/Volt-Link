import { useState, useEffect } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { usePageEnter } from "@/hooks/usePageEnter";
import { AlertBanner } from "@/components/data-display/AlertBanner";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Bell, CheckCheck } from "lucide-react";
import { useAlerts, useMarkAlertRead, useMarkAllAlertsRead } from "@/hooks/useApi";
import type { Alert } from "@/shared/types";

export default function Alerts() {
  useDocumentTitle("Alerts");
  usePageEnter();
  const { data: initialAlerts = [] } = useAlerts();
  const markAlertRead = useMarkAlertRead();
  const markAllAlertsRead = useMarkAllAlertsRead();
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [filter, setFilter] = useState<string>("all");

  useEffect(() => {
    if (initialAlerts.length > 0 && alerts.length === 0) {
      setAlerts(initialAlerts);
    }
  }, [initialAlerts]);

  const filteredAlerts = alerts.filter((a) => {
    if (filter === "unread") return !a.isRead;
    if (filter === "critical") return a.type === "critical";
    if (filter === "warning") return a.type === "warning";
    return true;
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  const handleMarkRead = (id: string) => {
    setAlerts((prev) => prev.map((a) => (a.id === id ? { ...a, isRead: true } : a)));
    markAlertRead.mutate(id);
  };

  const markAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
    markAllAlertsRead.mutate();
  };

  return (
    <div>
      <div className="page-container space-y-8">
        <div className="flex items-start justify-between gap-2">
          <div>
            <div className="flex items-center gap-3">
              <h1 className="text-heading-2xl font-heading" data-testid="text-alerts-title">
                Alerts
              </h1>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-micro rounded-lg">
                  {unreadCount} new
                </Badge>
              )}
            </div>
            <p className="text-base text-neutral-teal-300 mt-2 tracking-[0.02em]">
              Fleet notifications and system alerts
            </p>
          </div>
          {unreadCount > 0 && (
            <button
              className="btn-secondary"
              onClick={markAllRead}
              data-testid="button-mark-all-read"
            >
              <CheckCheck className="w-4 h-4" />
              <span>Mark all read</span>
            </button>
          )}
        </div>

        <div className="tab-group">
          {["all", "unread", "critical", "warning"].map((f) => (
            <button
              key={f}
              className={cn("tab-button", filter === f && "active")}
              onClick={() => setFilter(f)}
              data-testid={`button-filter-${f}`}
            >
              {f === "all" ? "All" : f === "unread" ? "Unread" : f === "critical" ? "Critical" : "Warnings"}
            </button>
          ))}
        </div>

        {filteredAlerts.length > 0 ? (
          <div className="space-y-3">
            {filteredAlerts.map((alert) => (
              <AlertBanner
                key={alert.id}
                alert={alert}
                onMarkRead={handleMarkRead}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-24">
            <Bell className="w-12 h-12 mx-auto mb-4 text-muted-foreground opacity-20" />
            <p className="text-sm text-muted-foreground">No alerts to show</p>
            <p className="text-xs text-muted-foreground mt-1.5">
              {filter !== "all"
                ? "Try changing your filter"
                : "Your fleet is running smoothly"}
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
