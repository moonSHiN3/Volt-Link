import { useEffect, useRef } from "react";
import { Card } from "@/components/ui/card";
import { StatusBadge } from "./StatusBadge";
import { cn } from "@/lib/utils";
import { MapPin, Plug, IndianRupee } from "lucide-react";
import gsap from "gsap";
import type { ChargingStation } from "@/shared/types";

interface StationCardProps {
  station: ChargingStation;
  index?: number;
  onClick?: () => void;
}

export function StationCard({ station, index = 0, onClick }: StationCardProps) {
  const cardRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!cardRef.current) return;
    gsap.fromTo(
      cardRef.current,
      { y: 25, opacity: 0 },
      {
        y: 0,
        opacity: 1,
        duration: 0.5,
        delay: index * 0.1,
        ease: "power3.out",
      }
    );
  }, [index]);

  const availability = station.availableChargers / station.totalChargers;

  return (
    <Card
      ref={cardRef}
      className="p-4 cursor-pointer transition-all duration-200"
      onClick={onClick}
      data-testid={`card-station-${station.id}`}
    >
      <div className="flex items-start justify-between gap-1 mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "w-8 h-8 rounded-md flex items-center justify-center",
              availability > 0.5
                ? "bg-volt-success/15 dark:bg-volt-success/20"
                : availability > 0
                ? "bg-volt-warning/15 dark:bg-volt-warning/20"
                : "bg-volt-warning-red/15 dark:bg-volt-warning-red/20"
            )}
          >
            <MapPin
              className={cn(
                "w-4 h-4",
                availability > 0.5
                  ? "text-volt-success"
                  : availability > 0
                  ? "text-volt-warning"
                  : "text-volt-warning-red"
              )}
            />
          </div>
          <div>
            <p className="text-sm font-semibold" data-testid={`text-station-name-${station.id}`}>
              {station.name}
            </p>
            <p className="text-[10px] text-muted-foreground">{station.cpoName}</p>
          </div>
        </div>
        <StatusBadge status={station.gridWindow} />
      </div>

      <div className="space-y-2">
        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5">
            <Plug className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Chargers</span>
          </div>
          <span className="text-xs font-mono">
            <span className={cn(
              "font-semibold",
              station.availableChargers > 0 ? "text-volt-success" : "text-volt-warning-red"
            )}>
              {station.availableChargers}
            </span>
            <span className="text-muted-foreground">/{station.totalChargers}</span>
          </span>
        </div>

        <div className="flex items-center justify-between gap-1">
          <div className="flex items-center gap-1.5">
            <IndianRupee className="w-3 h-3 text-muted-foreground" />
            <span className="text-[10px] text-muted-foreground uppercase tracking-wider">Price</span>
          </div>
          <span className="text-xs font-mono font-semibold">
            Rs.{station.pricePerKwh}/kWh
          </span>
        </div>

        <div className="w-full h-1 bg-muted rounded-full mt-2">
          <div
            className={cn(
              "h-full rounded-full transition-all duration-500",
              availability > 0.5 ? "bg-volt-success" : availability > 0 ? "bg-volt-warning" : "bg-volt-warning-red"
            )}
            style={{ width: `${availability * 100}%` }}
          />
        </div>
      </div>
    </Card>
  );
}
