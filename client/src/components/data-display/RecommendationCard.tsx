import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import { Clock, Zap, IndianRupee, Check, X } from "lucide-react";
import type { Recommendation } from "@/shared/types";

interface RecommendationCardProps {
  recommendation: Recommendation;
  onAccept?: (id: string) => void;
  onReject?: (id: string) => void;
}

export function RecommendationCard({
  recommendation,
  onAccept,
  onReject,
}: RecommendationCardProps) {
  const isChargeNow = recommendation.type === "CHARGE_NOW";

  return (
    <Card
      className={cn(
        "p-5 transition-all duration-300 hover-elevate rounded-lg",
        isChargeNow && "ring-1 ring-eco-green-500/15"
      )}
      data-testid={`card-recommendation-${recommendation.id}`}
    >
      <div className="flex items-start justify-between gap-2 mb-3">
        <div className="flex items-center gap-2.5">
          <div
            className={cn(
              "w-8 h-8 rounded-lg flex items-center justify-center",
              isChargeNow
                ? "bg-eco-green-500/10"
                : "bg-muted"
            )}
          >
            {isChargeNow ? (
              <Zap className="w-3.5 h-3.5 text-eco-green-500" />
            ) : (
              <Clock className="w-3.5 h-3.5 text-muted-foreground" />
            )}
          </div>
          <div>
            <p className="text-xs font-semibold">{recommendation.stationName}</p>
            <Badge
              variant="outline"
              className={cn(
                "text-[9px] mt-1 border-transparent",
                isChargeNow
                  ? "bg-eco-green-500/10 text-eco-green-600 dark:text-eco-green-300"
                  : "bg-muted text-muted-foreground"
              )}
            >
              {isChargeNow ? "Charge Now" : "Charge Later"}
            </Badge>
          </div>
        </div>
      </div>

      <p className="text-[11px] text-muted-foreground mb-4 leading-relaxed">
        {recommendation.reasonSummary}
      </p>

      <div className="flex items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-1.5">
          <IndianRupee className="w-3 h-3 text-muted-foreground" />
          <span className="text-sm font-bold font-display tabular-nums">
            Rs.{recommendation.predictedCost}
          </span>
        </div>
        {recommendation.predictedWaitTime > 0 && (
          <div className="flex items-center gap-1.5">
            <Clock className="w-3 h-3 text-muted-foreground" />
            <span className="text-[11px] text-muted-foreground">
              {recommendation.predictedWaitTime} min wait
            </span>
          </div>
        )}
      </div>

      {recommendation.status === "WAITING" && (
        <div className="flex items-center gap-2">
          <Button
            size="sm"
            className="rounded-lg"
            onClick={() => onAccept?.(recommendation.id)}
            data-testid={`button-accept-${recommendation.id}`}
          >
            <Check className="w-3 h-3 mr-1" />
            Accept
          </Button>
          <Button
            size="sm"
            variant="outline"
            className="rounded-lg"
            onClick={() => onReject?.(recommendation.id)}
            data-testid={`button-reject-${recommendation.id}`}
          >
            <X className="w-3 h-3 mr-1" />
            Decline
          </Button>
        </div>
      )}
    </Card>
  );
}
