import {
  ArrowUp as PhArrowUp,
  ArrowDown as PhArrowDown,
  ArrowRight,
} from '@phosphor-icons/react';
import { cn } from '@/lib/utils';
import { Tooltip, TooltipTrigger, TooltipContent } from '@/components/ui/tooltip';

export interface MetricComparison {
  percent: number;
  periodLabel: string;
}

interface SummaryStatCardProps {
  label: string;
  value: string;
  suffix?: string;
  subtitle?: string;
  icon?: React.ReactNode;
  onClick?: () => void;
  comparison?: MetricComparison | null;
  invertColor?: boolean;
  tooltip?: string;
  testId?: string;
  variant?: 'default' | 'warning';
  valueClassName?: string;
}

export function SummaryStatCard({ label, value, suffix, subtitle, icon, onClick, comparison, invertColor = false, tooltip, testId, variant = 'default', valueClassName }: SummaryStatCardProps) {
  const isUp = comparison ? comparison.percent >= 0 : true;
  const isGood = invertColor ? !isUp : isUp;
  const showComparison = comparison !== undefined && comparison !== null;

  const iconElement = icon ? (
    <div className={cn(
      "status-icon-minimal",
      variant === 'warning' ? "bg-red-500/10 text-red-500" : "bg-muted/50 text-muted-foreground"
    )}>
      {icon}
    </div>
  ) : null;

  return (
    <div
      className={cn("card-with-corners p-6", onClick && "cursor-pointer transition-colors")}
      onClick={onClick}
      data-testid={testId}
    >
      <div className="corner-accents" aria-hidden="true" />
      <div className="flex items-center justify-between mb-2">
        <div className="text-sm text-muted-foreground uppercase tracking-wide font-heading">{label}</div>
        {iconElement && tooltip ? (
          <Tooltip>
            <TooltipTrigger asChild>
              {iconElement}
            </TooltipTrigger>
            <TooltipContent side="top" className="max-w-[220px] text-left">
              {tooltip}
            </TooltipContent>
          </Tooltip>
        ) : iconElement}
      </div>
      <div className={cn(
        "text-3xl font-bold font-display tabular-nums",
        variant === 'warning' && "text-red-500",
        valueClassName
      )}>
        {value}
        {suffix && <span className="text-sm text-muted-foreground font-heading font-normal ml-2">{suffix}</span>}
      </div>
      <div className="mt-2 h-5 flex items-center justify-between">
        <div>
          {showComparison ? (
            <div className="flex items-center gap-1.5">
              {isUp ? (
                <PhArrowUp weight="duotone" className={cn("w-4 h-4", isGood ? "text-eco-green-500" : "text-volt-warning")} />
              ) : (
                <PhArrowDown weight="duotone" className={cn("w-4 h-4", isGood ? "text-eco-green-500" : "text-volt-warning")} />
              )}
              <span className={cn("text-sm font-heading font-semibold", isGood ? "text-eco-green-500" : "text-volt-warning")}>
                {Math.abs(comparison.percent).toFixed(0)}%
              </span>
              <span className="text-sm text-muted-foreground font-heading">
                {comparison.periodLabel}
              </span>
            </div>
          ) : subtitle ? (
            <span className="text-sm text-muted-foreground font-heading">{subtitle}</span>
          ) : null}
        </div>
        {onClick && (
          <ArrowRight weight="bold" className="w-4 h-4 text-muted-foreground hover:text-foreground transition-colors" />
        )}
      </div>
    </div>
  );
}
