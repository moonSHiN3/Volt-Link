import {
  MapPin,
  Lightning,
  CheckCircle,
  WarningCircle,
  Wrench,
  Buildings,
} from '@phosphor-icons/react';
import type { CPOStation } from '@/shared/mock-data-stations';

interface StationCardProps {
  station: CPOStation;
  viewMode: 'grid' | 'list';
  onClick: () => void;
}

const statusConfig = {
  online: {
    Icon: CheckCircle,
    label: 'Online',
    badgeClass: 'bg-eco-green-500/15 text-eco-green-500 border-eco-green-500/30',
  },
  offline: {
    Icon: WarningCircle,
    label: 'Offline',
    badgeClass: 'bg-volt-warning-red/15 text-volt-warning-red border-volt-warning-red/30',
  },
  maintenance: {
    Icon: Wrench,
    label: 'Maintenance',
    badgeClass: 'bg-volt-warning/15 text-volt-warning border-volt-warning/30',
  },
};

export function StationCard({ station, viewMode, onClick }: StationCardProps) {
  const config = statusConfig[station.status];
  const StatusIcon = config.Icon;

  if (viewMode === 'list') {
    return (
      <div
        className="card-with-corners p-6 cursor-pointer transition-all duration-300 hover:-translate-y-0.5"
        onClick={onClick}
        data-testid={`card-station-${station.id}`}
      >
        <div className="corner-accents" />

        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-6 flex-1 min-w-0">
            <div className="w-12 h-12 rounded-lg bg-gradient-to-br from-eco-green-500 to-eco-blue-500 flex items-center justify-center flex-shrink-0">
              <Buildings className="w-6 h-6 text-black" weight="duotone" />
            </div>

            <div className="flex-1 min-w-0">
              <div className="flex items-center gap-3 mb-1">
                <h3 className="text-heading-lg font-heading truncate">{station.name}</h3>
                <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-overline border ${config.badgeClass}`}>
                  <StatusIcon className="w-3 h-3" weight="bold" />
                  {config.label}
                </span>
              </div>
              <div className="flex items-center gap-6 text-sm text-muted-foreground">
                <div className="flex items-center gap-1.5">
                  <MapPin className="w-4 h-4 flex-shrink-0" weight="duotone" />
                  <span className="truncate">{station.location.address}, {station.location.city}</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Lightning className="w-4 h-4 flex-shrink-0" weight="duotone" />
                  <span>{station.chargingPoints.total} Charging Points</span>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-8 flex-shrink-0 ml-4">
            <div className="text-center">
              <div className="text-heading-xl font-heading font-heading tabular-nums">{station.availability.available}</div>
              <div className="text-caption">Available</div>
            </div>
            <div className="text-center">
              <div className="text-heading-xl font-heading font-heading tabular-nums">{station.utilization}%</div>
              <div className="text-caption">Utilization</div>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      className="card-with-corners cursor-pointer transition-all duration-300 hover:-translate-y-1"
      onClick={onClick}
      data-testid={`card-station-${station.id}`}
    >
      <div className="corner-accents" />

      <div className="p-6 pb-4">
        <div className="flex items-start justify-between mb-4">
          <div className="w-10 h-10 rounded-lg bg-gradient-to-br from-eco-green-500 to-eco-blue-500 flex items-center justify-center flex-shrink-0">
            <Buildings className="w-5 h-5 text-black" weight="duotone" />
          </div>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-overline border ${config.badgeClass}`}>
            <StatusIcon className="w-3 h-3" weight="bold" />
            {config.label}
          </span>
        </div>

        <h3 className="text-heading-lg font-heading mb-2 truncate">{station.name}</h3>

        <div className="flex items-center gap-1.5 text-sm text-muted-foreground mb-4">
          <MapPin className="w-4 h-4 flex-shrink-0" weight="duotone" />
          <span className="truncate">{station.location.city}</span>
        </div>
      </div>

      <div className="px-6 pb-6 space-y-3">
        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Charging Points</span>
          <span className="font-heading tabular-nums font-semibold">{station.chargingPoints.total}</span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Available</span>
          <span className="font-heading tabular-nums font-semibold text-eco-green-500">
            {station.availability.available}/{station.chargingPoints.total}
          </span>
        </div>

        <div className="flex items-center justify-between text-sm">
          <span className="text-muted-foreground">Utilization</span>
          <span className="font-heading tabular-nums font-semibold">{station.utilization}%</span>
        </div>

        <div className="relative h-1.5 bg-muted/60 rounded-full overflow-hidden mt-3">
          <div
            className="absolute top-0 left-0 h-full bg-gradient-to-r from-eco-green-500 to-eco-blue-500 transition-all duration-500 rounded-full"
            style={{ width: `${station.utilization}%` }}
          />
        </div>
      </div>
    </div>
  );
}
