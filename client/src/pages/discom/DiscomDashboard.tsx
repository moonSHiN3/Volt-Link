import { useState, useRef } from "react";
import { useDiscomDashboard, useDiscomConsumption, useDiscomRevenue, useEnergySources } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Zap, Activity, IndianRupee, ChevronDown, Calendar } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line, Legend } from "recharts";
import { format, subDays } from "date-fns";
import { cn } from "@/lib/utils";

export default function DiscomDashboard() {
    const [sourceId, setSourceId] = useState<string>("all");
    const [showSourceMenu, setShowSourceMenu] = useState(false);
    const [startDate, setStartDate] = useState<string>(format(subDays(new Date(), 7), 'yyyy-MM-dd'));
    const [endDate, setEndDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
    const [draftStart, setDraftStart] = useState(startDate);
    const [draftEnd, setDraftEnd] = useState(endDate);
    const startRef = useRef<HTMLInputElement>(null);
    const endRef = useRef<HTMLInputElement>(null);

    const filters = {
        source_id: sourceId !== "all" ? sourceId : undefined,
        start_date: startDate,
        end_date: endDate
    };

    const { data: dashboardData, isLoading: dashboardLoading } = useDiscomDashboard(filters);
    const { data: consumptionData, isLoading: consumptionLoading } = useDiscomConsumption(filters);
    const { data: revenueData, isLoading: revenueLoading } = useDiscomRevenue(filters);
    const { data: sources, isLoading: sourcesLoading } = useEnergySources();

    if (dashboardLoading || consumptionLoading || revenueLoading || sourcesLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading dashboard data...</p></div>;
    }

    // format consumption data for chart, group by Date and CPO / charging station
    const consumptionByDate: Record<string, any> = {};
    (consumptionData || []).forEach(d => {
        const dateStr = format(new Date(d.date), "MMM dd");
        if (!consumptionByDate[dateStr]) consumptionByDate[dateStr] = { date: dateStr };

        const cpoKey = d.cpo_location?.name || `CPO ${d.cpo_location_id}`;
        consumptionByDate[dateStr][cpoKey] = (consumptionByDate[dateStr][cpoKey] || 0) + d.net_consumption;
    });
    const consumptionChartData = Object.values(consumptionByDate).reverse();

    // extract unique CPO series keys for rendering dynamic bars
    const cpoKeys = Array.from(
        new Set(
            (consumptionData || []).map(d => {
                return d.cpo_location?.name || `CPO ${d.cpo_location_id}`;
            })
        )
    );
    const colors = ["#10b981", "#3b82f6", "#f59e0b", "#6366f1", "#ec4899"];

    // format revenue data for chart, keyed by Grid (derived from CPO/location tariffs)
    const revenueByDate: Record<string, any> = {};
    (revenueData || []).forEach(d => {
        const dateStr = format(new Date(d.date), "MMM dd");
        if (!revenueByDate[dateStr]) revenueByDate[dateStr] = { date: dateStr };

        const gridKey = d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`);
        revenueByDate[dateStr][gridKey] = (revenueByDate[dateStr][gridKey] || 0) + d.revenue;
    });
    const revenueChartData = Object.values(revenueByDate).reverse();
    const revCpoKeys = Array.from(
        new Set(
            (revenueData || []).map(d => {
                return d.grid_name || (d.grid_location_id ? `Grid ${d.grid_location_id}` : d.cpo_name || `CPO ${d.cpo_location_id}`);
            })
        )
    );

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <header className="flex flex-col gap-1 mb-2">
                <h1 className="text-heading-2xl font-heading">DISCOM Dashboard</h1>
                <p className="text-sm text-muted-foreground tracking-[0.02em]">
                    System-level consumption and generation insights based on real Grid tariffs.
                </p>
            </header>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-2">
                <div className="relative">
                    <button
                        className="w-full search-input text-left flex items-center justify-between !pl-4"
                        onClick={() => setShowSourceMenu(v => !v)}
                        data-testid="button-filter-source"
                    >
                        <span className="text-sm truncate">
                            {sourceId === 'all' ? 'All Sources' : (sources?.find(s => s.id === sourceId)?.name || sourceId)}
                        </span>
                        <ChevronDown className="w-4 h-4 text-muted-foreground shrink-0" />
                    </button>
                    {showSourceMenu && (
                        <>
                            <div className="fixed inset-0 z-[999]" onClick={() => setShowSourceMenu(false)} />
                            <div className="absolute top-full left-0 right-0 mt-2 z-[1000]">
                                <div className="card-with-corners p-2">
                                    <div className="corner-accents" />
                                    <button
                                        className={cn('action-menu-item', sourceId === 'all' && 'bg-white/10')}
                                        onClick={() => { setSourceId('all'); setShowSourceMenu(false); }}
                                        data-testid="option-source-all"
                                    >
                                        All Sources
                                    </button>
                                    {sources?.map(s => (
                                        <button
                                            key={s.id}
                                            className={cn('action-menu-item', sourceId === s.id && 'bg-white/10')}
                                            onClick={() => { setSourceId(s.id); setShowSourceMenu(false); }}
                                            data-testid={`option-source-${s.id}`}
                                        >
                                            {s.name}
                                        </button>
                                    ))}
                                </div>
                            </div>
                        </>
                    )}
                </div>

                <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                        ref={startRef}
                        type="date"
                        value={draftStart}
                        onChange={e => setDraftStart(e.target.value)}
                        onBlur={() => { if (draftStart) setStartDate(draftStart); }}
                        onKeyDown={e => { if (e.key === 'Enter') { if (draftStart) setStartDate(draftStart); startRef.current?.blur(); } }}
                        className="search-input w-full !pl-9 font-display tabular-nums text-sm"
                        data-testid="input-start-date"
                    />
                </div>

                <div className="relative">
                    <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground pointer-events-none" />
                    <input
                        ref={endRef}
                        type="date"
                        value={draftEnd}
                        onChange={e => setDraftEnd(e.target.value)}
                        onBlur={() => { if (draftEnd) setEndDate(draftEnd); }}
                        onKeyDown={e => { if (e.key === 'Enter') { if (draftEnd) setEndDate(draftEnd); endRef.current?.blur(); } }}
                        className="search-input w-full !pl-9 font-display tabular-nums text-sm"
                        data-testid="input-end-date"
                    />
                </div>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-eco-green-500/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Generation</CardTitle>
                        <Zap className="h-4 w-4 text-eco-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold font-display tabular-nums">{dashboardData?.total_generation_kw?.toFixed(2) || "0.00"} kW</div>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-volt-warning-red/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Consumption</CardTitle>
                        <Activity className="h-4 w-4 text-volt-warning-red" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold font-display tabular-nums">{dashboardData?.total_consumption_kw?.toFixed(2) || "0.00"} kW</div>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-blue-500/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Grid Impact</CardTitle>
                        <IndianRupee className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold font-display tabular-nums">
                            {((dashboardData?.total_generation_kw || 0) - (dashboardData?.total_consumption_kw || 0)).toFixed(2)} kW
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">Surplus/Deficit</p>
                    </CardContent>
                </Card>
            </div>

            <div className="grid gap-6 md:grid-cols-2">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                        <CardTitle>Historical Consumption</CardTitle>
                        <CardDescription>Net consumption trends across CPOs</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <BarChart data={consumptionChartData}>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="date" className="text-xs" />
                                <YAxis className="text-xs" />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }}
                                />
                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                                {cpoKeys.map((key, i) => (
                                    <Bar key={key} dataKey={key} stackId="a" fill={colors[i % colors.length]} radius={i === cpoKeys.length - 1 ? [4, 4, 0, 0] : [0, 0, 0, 0]} name={key} />
                                ))}
                            </BarChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                        <CardTitle>Revenue Overview</CardTitle>
                        <CardDescription>Projected revenue from EV charging loads</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[300px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <LineChart data={revenueChartData}>
                                <CartesianGrid strokeDasharray="3 3" className="stroke-muted" />
                                <XAxis dataKey="date" className="text-xs" />
                                <YAxis className="text-xs" width={60} tickFormatter={(val) => `₹${val}`} />
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }}
                                    formatter={(value: number) => [`₹${value.toFixed(2)}`, 'Revenue']}
                                />
                                <Legend wrapperStyle={{ fontSize: '12px' }} />
                                {revCpoKeys.map((key, i) => (
                                    <Line key={key} type="monotone" dataKey={key} stroke={colors[i % colors.length]} strokeWidth={3} dot={{ r: 4 }} name={key} />
                                ))}
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
