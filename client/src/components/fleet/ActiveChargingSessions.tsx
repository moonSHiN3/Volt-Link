import { Lightning, MapPin, Clock } from "@phosphor-icons/react";
import { useSessions } from "@/hooks/useApi";
import { Loader2 } from "lucide-react";

export function ActiveChargingSessions() {
  const { data: sessions = [], isLoading } = useSessions();
  const activeSessions = sessions.filter(s => s.status === 'active');

  if (isLoading) {
    return (
      <div className="flex items-center justify-center p-12">
        <Loader2 className="w-6 h-6 animate-spin text-muted-foreground" />
      </div>
    );
  }

  return (
    <div data-testid="section-active-charging">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-lg font-semibold">
          Active Charging Sessions
        </h2>
        <span className="text-sm text-muted-foreground font-display tabular-nums">
          {activeSessions.length} vehicles
        </span>
      </div>

      <div className="card-with-corners p-6">
        <div className="corner-accents" />
        <div className="space-y-4">
          {activeSessions.length > 0 ? (
            activeSessions.slice(0, 5).map((session) => (
              <ChargingSessionItem key={session.id} session={session} />
            ))
          ) : (
            <div className="text-center py-6 text-muted-foreground text-sm">
              No active charging sessions
            </div>
          )}
        </div>

        {activeSessions.length > 5 && (
          <button
            className="w-full mt-4 py-2 text-sm font-semibold text-brand-green hover:text-brand-blue transition-colors"
            data-testid="button-view-all-sessions"
          >
            View All Sessions ({activeSessions.length}) →
          </button>
        )}
      </div>
    </div>
  );
}

function ChargingSessionItem({ session }: { session: any }) {
  const percentage = Math.round(session.currentSoc);
  const statusColor =
    percentage === 100
      ? "text-green-500"
      : percentage < 50
        ? "text-orange-500"
        : "text-blue-500";

  return (
    <div
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0"
      data-testid={`card-charging-${session.vehicleId}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className="font-semibold text-sm">{session.vehicleIdentifier}</span>
          <span className={`text-2xl font-black font-display tabular-nums ${statusColor}`}>
            {percentage}%
          </span>
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-1.5">
          <Clock className="w-4 h-4" weight="duotone" />
          {session.estimatedCompletion}
        </div>
      </div>

      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-primary transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
        <MapPin className="w-4 h-4" weight="duotone" />
        <span>{session.stationName}</span>
      </div>
    </div>
  );
}
