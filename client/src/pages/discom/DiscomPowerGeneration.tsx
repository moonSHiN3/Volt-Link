import { useDiscomPowerGeneration } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { format } from "date-fns";
import { Zap, Timer } from "lucide-react";

export default function DiscomPowerGeneration() {
    const { data: generationData, isLoading } = useDiscomPowerGeneration();

    if (isLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading generation data...</p></div>;
    }

    // Aggregate data for the chart by energy source type
    const chartDataMap = new Map<string, any>();

    (generationData || []).forEach(d => {
        const dateStr = format(new Date(d.date), "MMM dd");
        const sourceName = d.energy_source?.name || "Unknown";

        if (!chartDataMap.has(dateStr)) {
            chartDataMap.set(dateStr, { date: dateStr });
        }

        const entry = chartDataMap.get(dateStr);
        entry[sourceName] = (entry[sourceName] || 0) + d.generation_kw;
    });

    const chartData = Array.from(chartDataMap.values()).reverse();

    // Get unique source names for the chart bars
    const sources = Array.from(new Set((generationData || []).map(d => d.energy_source?.name || "Unknown")));
    const colors = ["#10b981", "#3b82f6", "#f59e0b", "#ef4444", "#8b5cf6"];

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">Power Generation</h1>
                <p className="text-muted-foreground mt-2">
                    Power generation from different sources and time-to-grid metrics.
                </p>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Zap className="h-5 w-5 text-eco-green-500" />
                            Generation by Source
                        </CardTitle>
                        <CardDescription>Daily power generation broken down by energy source</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[400px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={chartData}>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="date" className="text-xs" />
                                <YAxis className="text-xs" />
                                <Tooltip contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }} />
                                <Legend />
                                {sources.map((source, index) => (
                                    <Bar key={source} dataKey={source} stackId="a" fill={colors[index % colors.length]} radius={index === sources.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} />
                                ))}
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Timer className="h-5 w-5 text-blue-500" />
                            Time-to-Grid Metrics
                        </CardTitle>
                        <CardDescription>Ramp-up times per energy source</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Source</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Generation (kW)</TableHead>
                                    <TableHead className="text-right">Time to Grid (mins)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {(generationData || []).map((row) => (
                                    <TableRow key={row.id}>
                                        <TableCell>{format(new Date(row.date), "MMM dd, yyyy")}</TableCell>
                                        <TableCell className="font-medium">{row.energy_source?.name || "N/A"}</TableCell>
                                        <TableCell>
                                            <span className="capitalize px-2 py-1 rounded-full bg-secondary text-xs">
                                                {row.energy_source?.category || "N/A"}
                                            </span>
                                        </TableCell>
                                        <TableCell className="text-right">{row.generation_kw.toFixed(2)}</TableCell>
                                        <TableCell className="text-right">{row.time_to_grid_mins}</TableCell>
                                    </TableRow>
                                ))}
                            </TableBody>
                        </Table>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
