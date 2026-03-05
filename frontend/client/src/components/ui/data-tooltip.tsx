import { cn } from "@/lib/utils"

interface DataTooltipItem {
  color: string;
  label: string;
  value: string;
}

interface DataTooltipProps {
  label?: string;
  headline?: string;
  headlineUnit?: string;
  change?: { value: string; positive: boolean };
  items?: DataTooltipItem[];
  className?: string;
  children?: React.ReactNode;
}

export function DataTooltip({
  label,
  headline,
  headlineUnit,
  change,
  items,
  className,
  children,
}: DataTooltipProps) {
  return (
    <div
      className={cn(
        "voltlink-data-tooltip rounded-xl overflow-hidden min-w-[200px]",
        className,
      )}
      role="tooltip"
    >
      {(label || headline || children) && (
        <div className="px-4 pt-3 pb-3">
          {label && (
            <p className="vdt-muted text-xs font-display tabular-nums mb-1">
              {label}
            </p>
          )}
          {headline && (
            <div className="flex items-baseline justify-between gap-3">
              <p className="vdt-emphasis text-lg font-bold font-display tabular-nums">
                {headline}
                {headlineUnit && (
                  <span className="vdt-muted text-xs font-medium ml-1">
                    {headlineUnit}
                  </span>
                )}
              </p>
              {change && (
                <span
                  className={cn(
                    "text-sm font-semibold font-display tabular-nums",
                    change.positive ? "text-[#04eaaa]" : "text-[#ff4444]",
                  )}
                >
                  {change.positive ? "+" : ""}{change.value}
                </span>
              )}
            </div>
          )}
          {children}
        </div>
      )}
      {items && items.length > 0 && (
        <div className="vdt-divider">
          <div className="px-4 py-2.5 space-y-2">
            {items.map((item, i) => (
              <div key={i} className="flex items-center justify-between gap-6">
                <div className="flex items-center gap-2">
                  <div
                    className="w-[3px] h-3.5 rounded-full flex-shrink-0"
                    style={{ backgroundColor: item.color }}
                  />
                  <span className="vdt-muted text-sm">{item.label}</span>
                </div>
                <span className="vdt-value text-sm font-semibold font-display tabular-nums">
                  {item.value}
                </span>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export function DataTooltipSimple({
  label,
  value,
  unit,
  color,
  className,
}: {
  label?: string;
  value: string;
  unit?: string;
  color?: string;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "voltlink-data-tooltip rounded-lg overflow-hidden px-3 py-2",
        className,
      )}
      role="tooltip"
    >
      {label && (
        <p className="vdt-muted text-xs mb-0.5">{label}</p>
      )}
      <div className="flex items-center gap-2">
        {color && (
          <div
            className="w-[3px] h-3 rounded-full flex-shrink-0"
            style={{ backgroundColor: color }}
          />
        )}
        <span className="vdt-emphasis text-sm font-semibold font-display tabular-nums">
          {value}
          {unit && (
            <span className="vdt-muted text-xs font-medium ml-1">{unit}</span>
          )}
        </span>
      </div>
    </div>
  );
}
