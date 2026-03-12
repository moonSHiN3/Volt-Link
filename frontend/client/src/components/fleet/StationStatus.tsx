import { Buildings, Lightning } from "@phosphor-icons/react";
import { useChargingStations } from "@/hooks/useApi";

interface StationStatusData {
  id: string;
  name: string;
  total: number;
  occupied: number;
  available: number;
}

export function StationStatus() {
  const { data: stations = [] } = useChargingStations();

  const statusData: StationStatusData[] = stations.map((station) => {
    const total = station.totalChargers ?? 0;
    const available = station.availableChargers ?? 0;
    const occupied = Math.max(0, total - available);

    return {
      id: station.id,
      name: station.name,
      total,
      occupied,
      available,
    };
  });

  return (
    <div className="card-with-corners p-6" data-testid="section-station-status">
      <div className="corner-accents" aria-hidden="true" />

      <div className="flex items-center justify-between mb-6">
        <h3 className="text-base font-bold flex items-center gap-2">
          <Buildings className="w-5 h-5 text-brand-green" weight="duotone" />
          Station Status
        </h3>
        <span className="text-sm text-muted-foreground">Live availability</span>
      </div>

      <div className="space-y-4">
        {statusData.map((station) => (
          <StationItem key={station.id} station={station} />
        ))}
      </div>

      <button
        className="w-full mt-4 py-2 text-sm font-semibold text-brand-green hover:text-brand-blue transition-colors"
        data-testid="button-view-all-stations"
      >
        View All Stations →
      </button>
    </div>
  );
}

function StationItem({ station }: { station: StationStatusData }) {
  const utilization = (station.occupied / station.total) * 100;
  const statusColor =
    utilization >= 90
      ? "text-red-500"
      : utilization >= 70
        ? "text-yellow-500"
        : "text-green-500";
  const dotColor =
    utilization >= 90
      ? "bg-red-500"
      : utilization >= 70
        ? "bg-yellow-500"
        : "bg-green-500";
  const barColor =
    utilization >= 90
      ? "bg-red-500"
      : utilization >= 70
        ? "bg-yellow-500"
        : "bg-green-500";

  return (
    <div
      className="border-b border-white/5 pb-4 last:border-0 last:pb-0"
      data-testid={`card-station-${station.id}`}
    >
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          <span className={`w-2 h-2 rounded-full ${dotColor}`} />
          <span className="font-semibold text-sm">{station.name}</span>
        </div>
        <div className="text-sm font-display tabular-nums">
          <span className={`font-bold ${statusColor}`}>{station.available}</span>
          <span className="text-muted-foreground">/{station.total}</span>
        </div>
      </div>

      <div className="relative h-2 bg-white/10 rounded-full overflow-hidden">
        <div
          className={`absolute top-0 left-0 h-full transition-all duration-500 ${barColor}`}
          style={{ width: `${utilization}%` }}
        />
      </div>

      {utilization >= 90 && (
        <div className="mt-2 text-xs text-red-500 flex items-center gap-1">
          <Lightning className="w-3 h-3" weight="duotone" />
          At capacity — route vehicles elsewhere
        </div>
      )}
    </div>
  );
}
