import { useState } from "react";
import { useDiscomDemandForecast } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { format } from "date-fns";
import { Activity, MapPin } from "lucide-react";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

export default function DiscomDemand() {
    const { data: forecastData, isLoading: forecastLoading } = useDiscomDemandForecast();

    const [selectedCPO, setSelectedCPO] = useState<string>("all");
    const [horizon, setHorizon] = useState<"7d" | "30d" | "3m">("7d");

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
    const cpoColors = ["#3b82f6", "#f59e0b", "#6366f1", "#ec4899", "#22c55e"];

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
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-4">
                <div>
                    <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">Demand & Load</h1>
                    <p className="text-muted-foreground mt-2">
                        Forecasted demand horizons and location-based load drill-downs.
                    </p>
                </div>

                <div className="flex flex-wrap items-center gap-3">
                    <Select value={selectedCPO} onValueChange={setSelectedCPO}>
                        <SelectTrigger className="w-[200px] bg-background/50 backdrop-blur">
                            <SelectValue placeholder="Filter by CPO" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="all">All CPOs</SelectItem>
                            {allCpoKeys.map(key => (
                                <SelectItem key={key} value={key}>
                                    {key}
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>

                    <Select value={horizon} onValueChange={(v) => setHorizon(v as "7d" | "30d" | "3m")}>
                        <SelectTrigger className="w-[160px] bg-background/50 backdrop-blur">
                            <SelectValue placeholder="Forecast range" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="7d">Next 7 days</SelectItem>
                            <SelectItem value="30d">Next 30 days</SelectItem>
                            <SelectItem value="3m">Next 3 months</SelectItem>
                        </SelectContent>
                    </Select>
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
                        <ResponsiveContainer width="100%" height="100%">
                            <AreaChart data={forecastChartData}>
                                <defs>
                                    <linearGradient id="colorForecast" x1="0" y1="0" x2="0" y2="1">
                                        <stop offset="5%" stopColor="#10b981" stopOpacity={0.8} />
                                        <stop offset="95%" stopColor="#10b981" stopOpacity={0} />
                                    </linearGradient>
                                </defs>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="date" className="text-xs" />
                                <YAxis className="text-xs" />
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }} />
                                <Area
                                    type="monotone"
                                    dataKey="grid_forecast_kw"
                                    stroke="#10b981"
                                    fillOpacity={1}
                                    fill="url(#colorForecast)"
                                    name="Grid Forecast (kW)"
                                />
                                {visibleCpoKeys.map((key, index) => (
                                    <Area
                                        key={key}
                                        type="monotone"
                                        dataKey={key}
                                        stroke={cpoColors[index % cpoColors.length]}
                                        fillOpacity={0.15}
                                        fill={cpoColors[index % cpoColors.length]}
                                        name={`${key} Forecast (kW)`}
                                    />
                                ))}
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
