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
        "voltlink-data-tooltip rounded-sm overflow-hidden min-w-[200px]",
        className,
      )}
      role="tooltip"
    >
      {(label || headline || children) && (
        <div className="px-4 pt-3 pb-3">
          {label && (
            <p className="vdt-muted text-sm font-heading mb-1">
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
                    "text-sm font-semibold font-heading",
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
                <span className="vdt-value text-sm font-bold font-display tabular-nums">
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
        "voltlink-data-tooltip rounded-sm overflow-hidden px-3 py-2",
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
        <span className="vdt-emphasis text-sm font-bold font-display tabular-nums">
          {value}
          {unit && (
            <span className="vdt-muted text-xs font-medium ml-1">{unit}</span>
          )}
        </span>
      </div>
    </div>
  );
}

const TREMOR_COLOR_MAP: Record<string, string> = {
  emerald: "#04eaaa",
  cyan: "#10a6de",
  slate: "#5A6D7A",
  amber: "#f59e0b",
  teal: "#207071",
  violet: "#8b5cf6",
  rose: "#f43f5e",
  blue: "#3b82f6",
  green: "#22c55e",
  red: "#ef4444",
  orange: "#f97316",
  yellow: "#eab308",
  indigo: "#6366f1",
  purple: "#a855f7",
  pink: "#ec4899",
  sky: "#0ea5e9",
  lime: "#84cc16",
  fuchsia: "#d946ef",
  stone: "#78716c",
  zinc: "#71717a",
  gray: "#6b7280",
  neutral: "#737373",
};

interface ChartTooltipProps {
  active?: boolean;
  payload?: Array<{
    value: number;
    dataKey: string;
    color?: string;
    name?: string;
    payload?: Record<string, unknown>;
  }>;
  label?: string;
  valueFormatter?: (value: number) => string;
  colors?: string[];
  colorIndexMap?: Record<string, number>;
}

export function ChartTooltip({
  active,
  payload,
  label,
  valueFormatter,
  colors,
  colorIndexMap,
}: ChartTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;

  const items: DataTooltipItem[] = payload.map((entry, i) => {
    let color = entry.color || "#04eaaa";
    if (colors) {
      const name = entry.name || entry.dataKey;
      const mappedIndex = colorIndexMap?.[name];
      const colorIndex = mappedIndex !== undefined ? mappedIndex : i;
      if (colors[colorIndex]) {
        color = TREMOR_COLOR_MAP[colors[colorIndex]] || colors[colorIndex];
      }
    }
    const formattedValue = valueFormatter
      ? valueFormatter(entry.value)
      : String(entry.value);

    return {
      color,
      label: entry.name || entry.dataKey,
      value: formattedValue,
    };
  });

  return (
    <DataTooltip label={label ? String(label) : undefined} items={items} />
  );
}

export function createChartTooltip(
  valueFormatter?: (value: number) => string,
  colors?: string[],
  colorIndexMap?: Record<string, number>,
  placement?: 'default' | 'donut',
) {
  return function TremorChartTooltip({ active, payload, label }: ChartTooltipProps) {
    let offsetStyle: React.CSSProperties | undefined;

    if (placement === 'donut' && active && payload?.[0]?.payload) {
      const seg = payload[0].payload as Record<string, unknown>;
      const midAngle = (seg.midAngle as number) ?? 0;
      const isRight = midAngle < 90 || midAngle > 270;
      offsetStyle = {
        transform: `translateX(${isRight ? 60 : -60}px)`,
        pointerEvents: 'none' as const,
      };
    }

    return (
      <div style={offsetStyle}>
        <ChartTooltip
          active={active}
          payload={payload}
          label={label}
          valueFormatter={valueFormatter}
          colors={colors}
          colorIndexMap={colorIndexMap}
        />
      </div>
    );
  };
}
