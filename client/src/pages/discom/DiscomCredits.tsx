import { useDiscomCredits } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { PieChart, Pie, Cell, Tooltip, ResponsiveContainer, Legend } from "recharts";
import { BatteryCharging, ShieldCheck, Zap, Leaf } from "lucide-react";

export default function DiscomCredits() {
    const { data: creditsData, isLoading } = useDiscomCredits();

    if (isLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading credits dashboard...</p></div>;
    }

    // Define styling based on credit type
    const typeConfig: Record<string, { label: string; color: string; icon: any }> = {
        'ondc_credit': { label: 'ONDC Credits', color: '#3b82f6', icon: ShieldCheck },
        'v2g_credit': { label: 'V2G Credits', color: '#10b981', icon: Zap },
        'battery_credit': { label: 'Battery Assets', color: '#f59e0b', icon: BatteryCharging },
        'green_credit': { label: 'Green Credits', color: '#8b5cf6', icon: Leaf },
    };

    const chartData = (creditsData || []).map(d => ({
        name: typeConfig[d.transaction_type]?.label || d.transaction_type,
        value: d.total_amount,
        color: typeConfig[d.transaction_type]?.color || '#cbd5e1'
    }));

    const totalCredits = chartData.reduce((acc, curr) => acc + curr.value, 0);

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">Credits Dashboard</h1>
                <p className="text-muted-foreground mt-2">
                    Track obligations and incentives tied to CPOs and consumers.
                </p>
            </div>

            <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                {(creditsData || []).map((credit) => {
                    const config = typeConfig[credit.transaction_type];
                    if (!config) return null;
                    const Icon = config.icon;

                    return (
                        <Card key={credit.transaction_type} className="bg-card/50 backdrop-blur-sm border-border/50">
                            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                <CardTitle className="text-sm font-medium">{config.label}</CardTitle>
                                <Icon className="h-4 w-4" style={{ color: config.color }} />
                            </CardHeader>
                            <CardContent>
                                <div className="text-2xl font-bold font-mono">{credit.total_amount.toFixed(2)} CR</div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

            <div className="grid md:grid-cols-2 gap-6">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                        <CardTitle>Credit Distribution</CardTitle>
                        <CardDescription>Total Aggregate: {totalCredits.toFixed(2)} CR</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <ResponsiveContainer width="100%" height="100%">
                            <PieChart>
                                <Pie
                                    data={chartData}
                                    cx="50%"
                                    cy="50%"
                                    innerRadius={80}
                                    outerRadius={120}
                                    paddingAngle={5}
                                    dataKey="value"
                                >
                                    {chartData.map((entry, index) => (
                                        <Cell key={`cell-${index}`} fill={entry.color} />
                                    ))}
                                </Pie>
                                <Tooltip
                                    contentStyle={{ backgroundColor: 'rgba(0,0,0,0.8)', border: 'none', borderRadius: '8px', color: '#fff' }}
                                    formatter={(value: number) => [`${value.toFixed(2)} CR`, 'Amount']}
                                />
                                <Legend />
                            </PieChart>
                        </ResponsiveContainer>
                    </CardContent>
                </Card>

                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                        <CardTitle>Incentive Overview</CardTitle>
                        <CardDescription>Impact on Financial Models</CardDescription>
                    </CardHeader>
                    <CardContent className="space-y-4">
                        <div className="space-y-2">
                            <h4 className="font-semibold text-sm">ONDC Integration</h4>
                            <p className="text-sm text-muted-foreground">Credits generated through open network discovery, expanding charger accessibility across partner networks. Net impact: Positive demand generation.</p>
                        </div>
                        <div className="space-y-2">
                            <h4 className="font-semibold text-sm">V2G & Battery Contributions</h4>
                            <p className="text-sm text-muted-foreground">Distributed storage assets providing grid stability during peak hours. Used to offset peak pricing penalties for partner fleets.</p>
                        </div>
                        <div className="space-y-2">
                            <h4 className="font-semibold text-sm">Green Energy Offsets</h4>
                            <p className="text-sm text-muted-foreground">Certificates derived from confirmed 100% renewable charging sessions. Counted towards internal ESG targets.</p>
                        </div>
                    </CardContent>
                </Card>
            </div>
        </div>
    );
}
