import { useDiscomDemandForecast, useDiscomLoadDrillDown } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, AreaChart, Area } from "recharts";
import { format } from "date-fns";
import { Activity, MapPin } from "lucide-react";

export default function DiscomDemand() {
    const { data: forecastData, isLoading: forecastLoading } = useDiscomDemandForecast();
    const { data: loadData, isLoading: loadLoading } = useDiscomLoadDrillDown();

    if (forecastLoading || loadLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading demand data...</p></div>;
    }

    const forecastChartData = (forecastData || []).map(d => ({
        date: format(new Date(d.date), "MMM dd"),
        forecast_kw: d.forecast_kw
    }));

    // Group load by hour
    const hourlyLoadDataMap = new Map<number, number>();
    (loadData || []).forEach(d => {
        hourlyLoadDataMap.set(d.hour, (hourlyLoadDataMap.get(d.hour) || 0) + d.total_load_kw);
    });

    const hourlyChartData = Array.from(hourlyLoadDataMap.entries())
        .map(([hour, load]) => ({ hour: `${hour}:00`, load }))
        .sort((a, b) => parseInt(a.hour) - parseInt(b.hour));

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">Demand & Load</h1>
                <p className="text-muted-foreground mt-2">
                    Forecasted demand horizons and location-based load drill-downs.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Activity className="h-5 w-5 text-eco-green-500" />
                            7-Day Demand Forecast
                        </CardTitle>
                        <CardDescription>Predicted grid demand</CardDescription>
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
                                <Area type="monotone" dataKey="forecast_kw" stroke="#10b981" fillOpacity={1} fill="url(#colorForecast)" name="Forecasted Demand (kW)" />
                            </AreaChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <MapPin className="h-5 w-5 text-blue-500" />
                            Hourly Load Drill-Down
                        </CardTitle>
                        <CardDescription>Aggregate load segmented across 24 hours</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={hourlyChartData}>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="hour" className="text-xs" />
                                <YAxis className="text-xs" />
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }} />
                                <Line type="monotone" dataKey="load" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} name="Total Load (kW)" />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
