import { useState } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomDemandForecast } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { AreaChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format } from "date-fns";
import { Activity, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

export default function DiscomDemand() {
    usePageEnter();
    const { data: forecastData, isLoading: forecastLoading } = useDiscomDemandForecast();

    const [selectedCPO, setSelectedCPO] = useState<string>("all");
    const [showCPOMenu, setShowCPOMenu] = useState(false);
    const [horizon, setHorizon] = useState<"7d" | "30d" | "3m">("7d");
    const [showHorizonMenu, setShowHorizonMenu] = useState(false);
    const horizonLabels: Record<string, string> = { "7d": "Next 7 days", "30d": "Next 30 days", "3m": "Next 3 months" };

    if (forecastLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading demand data...</p></div>;
    }

    const gridSeries = forecastData?.grid || [];
    const cpoSeries = forecastData?.cpos || [];

    // Build grid-level forecast time series and attach CPO breakdown
    const forecastByDate: Record<string, any> = {};

    gridSeries.forEach(d => {
        const dateObj = new Date(d.date);
        const dateStr = format(dateObj, "MMM dd");
        if (!forecastByDate[dateStr]) {
            forecastByDate[dateStr] = { date: dateStr, grid_forecast_kw: 0, dateObj };
        }
        forecastByDate[dateStr].grid_forecast_kw += d.forecast_kw;
    });

    const cpoSeriesKeys = new Set<string>();
    cpoSeries.forEach(d => {
        const dateObj = new Date(d.date);
        const dateStr = format(dateObj, "MMM dd");
        if (!forecastByDate[dateStr]) {
            forecastByDate[dateStr] = { date: dateStr, grid_forecast_kw: 0, dateObj };
        }
        const cpoKey = d.cpo_name || `CPO ${d.cpo_location_id}`;
        cpoSeriesKeys.add(cpoKey);
        forecastByDate[dateStr][cpoKey] = (forecastByDate[dateStr][cpoKey] || 0) + d.forecast_kw;
    });

    const allCpoKeys = Array.from(cpoSeriesKeys);
    const visibleCpoKeys = selectedCPO === "all" ? allCpoKeys : allCpoKeys.filter(key => key === selectedCPO);
    const tremorColors = ["emerald", "cyan", "amber", "teal", "blue", "green"];

    const now = new Date();
    const horizonDays = horizon === "7d" ? 7 : horizon === "30d" ? 30 : 90;

    const forecastChartData = Object.values(forecastByDate)
        .filter((entry: any) => {
            const dateObj = entry.dateObj as Date;
            const diffDays = (dateObj.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
            return diffDays >= 0 && diffDays <= horizonDays;
        })
        .sort((a: any, b: any) => (a.dateObj as Date).getTime() - (b.dateObj as Date).getTime())
        .map((entry: any) => {
            const { dateObj, ...rest } = entry;
            return rest;
        });

    return (
        <div className="page-container space-y-6">
            <header className="flex flex-col gap-1 mb-2">
                <h1 className="text-heading-2xl font-heading">Demand & Load</h1>
                <p className="text-base text-neutral-teal-300 tracking-[0.02em]">
                    Forecasted demand horizons and location-based load drill-downs.
                </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-2">
                <div className="relative">
                    <button
                        className="w-full search-input text-left flex items-center justify-between !pl-4"
                        onClick={() => setShowCPOMenu(v => !v)}
                        data-testid="button-filter-cpo"
                    >
                        <span className="text-sm truncate">{selectedCPO === 'all' ? 'All CPOs' : selectedCPO}</span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                    {showCPOMenu && (
                        <>
                            <div className="fixed inset-0 z-[999]" onClick={() => setShowCPOMenu(false)} />
                            <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                                <div className="card-with-corners p-2">
                                    <div className="corner-accents" />
                                    <button
                                        className={cn('action-menu-item', selectedCPO === 'all' && 'bg-white/10')}
                                        onClick={() => { setSelectedCPO('all'); setShowCPOMenu(false); }}
                                        data-testid="option-cpo-all"
                                    >
                                        All CPOs
                                    </button>
                                    {allCpoKeys.map(key => (
                                        <button
                                            key={key}
                                            className={cn('action-menu-item', selectedCPO === key && 'bg-white/10')}
                                            onClick={() => { setSelectedCPO(key); setShowCPOMenu(false); }}
                                            data-testid={`option-cpo-${key}`}
                                        >
                                            {key}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="relative">
                    <button
                        className="w-full search-input text-left flex items-center justify-between !pl-4"
                        onClick={() => setShowHorizonMenu(v => !v)}
                        data-testid="button-filter-horizon"
                    >
                        <span className="text-sm truncate">{horizonLabels[horizon]}</span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                    {showHorizonMenu && (
                        <>
                            <div className="fixed inset-0 z-[999]" onClick={() => setShowHorizonMenu(false)} />
                            <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                                <div className="card-with-corners p-2">
                                    <div className="corner-accents" />
                                    {(["7d", "30d", "3m"] as const).map(h => (
                                        <button
                                            key={h}
                                            className={cn('action-menu-item', horizon === h && 'bg-white/10')}
                                            onClick={() => { setHorizon(h); setShowHorizonMenu(false); }}
                                            data-testid={`option-horizon-${h}`}
                                        >
                                            {horizonLabels[h]}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5 text-eco-green-500" />
                            7-Day Demand Forecast
                        </CardTitle>
                        <CardDescription>Predicted grid demand aggregated from charging stations with CPO breakdown</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <AreaChart
                            data={forecastChartData}
                            index="date"
                            categories={["grid_forecast_kw", ...visibleCpoKeys]}
                            colors={tremorColors.slice(0, 1 + visibleCpoKeys.length)}
                            className="h-full"
                            customTooltip={createChartTooltip((v) => `${v.toFixed(0)} kW`, tremorColors.slice(0, 1 + visibleCpoKeys.length))}
                        />
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
