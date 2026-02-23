import { useState } from "react";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import { AlertBanner } from "@/components/data-display/AlertBanner";
import { ScrollArea } from "@/components/ui/scroll-area";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Bell, CheckCheck, Filter } from "lucide-react";
import { mockAlerts } from "@/shared/mock-data";
import type { Alert } from "@/shared/types";

export default function Alerts() {
  useDocumentTitle("Alerts");
  const [alerts, setAlerts] = useState<Alert[]>(mockAlerts);
  const [filter, setFilter] = useState<string>("all");

  const filteredAlerts = alerts.filter((a) => {
    if (filter === "unread") return !a.isRead;
    if (filter === "critical") return a.type === "critical";
    if (filter === "warning") return a.type === "warning";
    return true;
  });

  const unreadCount = alerts.filter((a) => !a.isRead).length;

  const dismissAlert = (id: string) => {
    setAlerts((prev) => prev.filter((a) => a.id !== id));
  };

  const markAllRead = () => {
    setAlerts((prev) => prev.map((a) => ({ ...a, isRead: true })));
  };

  return (
    <ScrollArea className="h-full">
      <div className="p-6 space-y-6 max-w-[900px] mx-auto">
        <div className="flex items-start justify-between gap-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight" data-testid="text-alerts-title">
                Alerts
              </h1>
              {unreadCount > 0 && (
                <Badge variant="destructive" className="text-[10px]">
                  {unreadCount} new
                </Badge>
              )}
            </div>
            <p className="text-sm text-muted-foreground">
              Fleet notifications and system alerts
            </p>
          </div>
          {unreadCount > 0 && (
            <Button
              variant="outline"
              size="sm"
              onClick={markAllRead}
              data-testid="button-mark-all-read"
            >
              <CheckCheck className="w-3 h-3 mr-1" />
              Mark all read
            </Button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {["all", "unread", "critical", "warning"].map((f) => (
            <Button
              key={f}
              variant={filter === f ? "default" : "outline"}
              size="sm"
              onClick={() => setFilter(f)}
              data-testid={`button-filter-${f}`}
            >
              {f === "all" ? "All" : f === "unread" ? "Unread" : f === "critical" ? "Critical" : "Warnings"}
            </Button>
          ))}
        </div>

        {filteredAlerts.length > 0 ? (
          <div className="space-y-2">
            {filteredAlerts.map((alert) => (
              <AlertBanner
                key={alert.id}
                alert={alert}
                onDismiss={dismissAlert}
              />
            ))}
          </div>
        ) : (
          <div className="text-center py-20">
            <Bell className="w-12 h-12 mx-auto mb-3 text-muted-foreground opacity-30" />
            <p className="text-sm text-muted-foreground">No alerts to show</p>
            <p className="text-xs text-muted-foreground mt-1">
              {filter !== "all"
                ? "Try changing your filter"
                : "Your fleet is running smoothly"}
            </p>
          </div>
        )}
      </div>
    </ScrollArea>
  );
}
