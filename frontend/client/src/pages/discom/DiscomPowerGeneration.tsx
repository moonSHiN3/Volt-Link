import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomPowerGeneration } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { BarChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { format } from "date-fns";
import { Zap, Timer } from "lucide-react";

export default function DiscomPowerGeneration() {
    usePageEnter();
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

    const chartData = Array.from(chartDataMap.values()).sort((a, b) => {
        return new Date(a.date).getTime() - new Date(b.date).getTime();
    });

    // Get unique source names for the chart bars
    const sources = Array.from(new Set((generationData || []).map(d => d.energy_source?.name || "Unknown")));

    return (
        <div className="page-container space-y-6">
            <header className="flex flex-col gap-1 mb-2">
                <h1 className="text-heading-2xl font-heading">Power Generation</h1>
                <p className="text-base text-neutral-teal-300 tracking-[0.02em]">
                    Power generation from different sources and time-of-day metrics.
                </p>
            </header>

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
                        <BarChart
                            data={chartData}
                            index="date"
                            categories={sources}
                            colors={["emerald", "cyan", "amber", "teal", "violet"]}
                            stack={true}
                            className="h-full"
                            customTooltip={createChartTooltip((v) => `${v.toFixed(0)} MW`, ["emerald", "cyan", "amber", "teal", "violet"])}
                        />
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 col-span-2">
                    <CardHeader>
                        <CardTitle className="flex items-center gap-2">
                            <Timer className="h-5 w-5 text-blue-500" />
                            Time-of-Day (TOD) Metrics
                        </CardTitle>
                        <CardDescription>Generation volumes based on the time of day</CardDescription>
                    </CardHeader>
                    <CardContent>
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Date</TableHead>
                                    <TableHead>Source</TableHead>
                                    <TableHead>Type</TableHead>
                                    <TableHead className="text-right">Generation (kW)</TableHead>
                                    <TableHead className="text-right">Time of Day (TOD)</TableHead>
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
                                        <TableCell className="text-right font-medium">{row.time_of_day}</TableCell>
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
