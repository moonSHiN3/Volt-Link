import { Lightning, MapPin, Clock } from "@phosphor-icons/react";
import { mockChargingSessions } from "@/shared/mock-data-charging";
import type { ChargingSession } from "@/shared/mock-data-charging";

export function ActiveChargingSessions() {
  return (
    <div className="card-with-corners p-6" data-testid="section-active-charging">
      <div className="corner-accents" />

      <div className="flex items-center justify-between mb-6">
        <h3 className="text-lg font-bold flex items-center gap-2">
          <Lightning className="w-5 h-5 text-brand-green" weight="duotone" />
          Active Charging Sessions
        </h3>
        <span className="text-sm text-muted-foreground font-display tabular-nums">
          {mockChargingSessions.length} vehicles
        </span>
      </div>

      <div className="space-y-4">
        {mockChargingSessions.slice(0, 5).map((session) => (
          <ChargingSessionItem key={session.vehicleId} session={session} />
        ))}
      </div>

      {mockChargingSessions.length > 5 && (
        <button
          className="w-full mt-4 py-2 text-sm font-semibold text-brand-green hover:text-brand-blue transition-colors"
          data-testid="button-view-all-sessions"
        >
          View All Sessions ({mockChargingSessions.length}) →
        </button>
      )}
    </div>
  );
}

function ChargingSessionItem({ session }: { session: ChargingSession }) {
  const percentage = session.currentCharge;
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
          <span className="font-semibold text-sm">{session.vehicleId}</span>
          <span className={`text-2xl font-black font-display tabular-nums ${statusColor}`}>
            {percentage}%
          </span>
        </div>
        <div className="text-xs text-muted-foreground flex items-center gap-1">
          <Clock className="w-3 h-3" weight="duotone" />
          {session.estimatedCompletion}
        </div>
      </div>

      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden mb-2">
        <div
          className="absolute top-0 left-0 h-full bg-gradient-primary transition-all duration-500"
          style={{ width: `${percentage}%` }}
        />
      </div>

      <div className="flex items-center gap-1 text-xs text-muted-foreground">
        <MapPin className="w-3 h-3" weight="duotone" />
        <span>{session.station}</span>
      </div>
    </div>
  );
}
