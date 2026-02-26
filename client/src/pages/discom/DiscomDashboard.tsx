import { useDiscomDashboard, useDiscomConsumption, useDiscomRevenue } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Zap, Activity, IndianRupee } from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, LineChart, Line } from "recharts";
import { format } from "date-fns";

export default function DiscomDashboard() {
    const { data: dashboardData, isLoading: dashboardLoading } = useDiscomDashboard();
    const { data: consumptionData, isLoading: consumptionLoading } = useDiscomConsumption();
    const { data: revenueData, isLoading: revenueLoading } = useDiscomRevenue();

    if (dashboardLoading || consumptionLoading || revenueLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading dashboard data...</p></div>;
    }

    // format consumption data for chart
    const consumptionChartData = (consumptionData || []).map(d => ({
        date: format(new Date(d.date), "MMM dd"),
        net_consumption: d.net_consumption
    })).reverse();

    // format revenue data for chart
    const revenueChartData = (revenueData || []).map(d => ({
        date: format(new Date(d.date), "MMM dd"),
        revenue: d.revenue
    })).reverse();

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">DISCOM Dashboard</h1>
                <p className="text-muted-foreground mt-2">
                    System-level consumption and generation insights.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-eco-green-500/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Generation</CardTitle>
                        <Zap className="h-4 w-4 text-eco-green-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{dashboardData?.total_generation_kw?.toFixed(2) || "0.00"} kW</div>
                        <p className="text-xs text-muted-foreground mt-1">Generated today</p>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-volt-warning-red/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Total Consumption</CardTitle>
                        <Activity className="h-4 w-4 text-volt-warning-red" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">{dashboardData?.total_consumption_kw?.toFixed(2) || "0.00"} kW</div>
                        <p className="text-xs text-muted-foreground mt-1">Consumed today</p>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50 hover:border-blue-500/50 transition-colors">
                    <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                        <CardTitle className="text-sm font-medium">Net Grid Impact</CardTitle>
                        <IndianRupee className="h-4 w-4 text-blue-500" />
                    </CardHeader>
                    <CardContent>
                        <div className="text-2xl font-bold">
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
                                <Bar dataKey="net_consumption" fill="#10b981" radius={[4, 4, 0, 0]} name="Consumption (kW)" />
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
                                <Line type="monotone" dataKey="revenue" stroke="#3b82f6" strokeWidth={3} dot={{ r: 4 }} name="Revenue" />
                            </LineChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
