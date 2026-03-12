import { BatteryCharging } from "@phosphor-icons/react";
import { ArrowRight } from "lucide-react";

import { useSessions } from "@/hooks/useApi";
import { Loader2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link } from "wouter";
import { ChargingSessionItem } from "./ChargingSessionItem";

export function ActiveChargingSessions() {
  const { data: sessions = [], isLoading } = useSessions();
  const activeSessions = sessions.filter((s) => s.status === "active");

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div data-testid="section-active-charging">
      <div className="flex items-center justify-between gap-4 flex-wrap mb-4">
        <h2 className="text-xl !font-bold flex items-baseline gap-2">
          Active Charging Sessions
          <span className="text-sm text-muted-foreground font-heading font-normal">
            ({activeSessions.length})
          </span>
        </h2>
        <Link href="/charging">
          <Button variant="outline" className="rounded-md gap-2" data-testid="button-all-sessions">
            <BatteryCharging className="w-4 h-4" weight="duotone" />
            All Sessions
            <ArrowRight className="w-4 h-4" />
          </Button>
        </Link>
      </div>

      <div className="card-with-corners p-6">
        <div className="corner-accents" aria-hidden="true" />
        <div className="space-y-4">
          {activeSessions.length > 0 ? (
            activeSessions
              .slice(0, 4)
              .map((session, idx) => (
                <ChargingSessionItem key={session.id} session={session} index={idx} />
              ))
          ) : (
            <div className="text-center py-6 text-muted-foreground text-sm">
              No active charging sessions
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
