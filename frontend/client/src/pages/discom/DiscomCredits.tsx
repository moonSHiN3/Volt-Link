import { usePageEnter } from "@/hooks/usePageEnter";
import { useDiscomCredits } from "@/hooks/useApi";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { DonutChart } from "@tremor/react";
import { createChartTooltip } from "@/components/ui/data-tooltip";
import { BatteryCharging, ShieldCheck, Zap, Leaf } from "lucide-react";

export default function DiscomCredits() {
    usePageEnter();
    const { data: creditsData, isLoading } = useDiscomCredits();

    if (isLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading credits dashboard...</p></div>;
    }

    // Define styling based on credit type
    const typeConfig: Record<string, { label: string; color: string; icon: any; category: string }> = {
        'energy_credit': { label: 'Energy Credits', color: '#3b82f6', icon: ShieldCheck, category: 'ONDC Credits' },
        'v2g_credit': { label: 'V2G Credits', color: '#10b981', icon: Zap, category: 'ONDC Credits' },
        'battery_credit': { label: 'Battery Assets', color: '#f59e0b', icon: BatteryCharging, category: 'Green Credits' },
        'green_credit': { label: 'Green Credits', color: '#8b5cf6', icon: Leaf, category: 'Green Credits' },
    };

    // Calculate aggregated totals by parent category for the Donut Chart
    const categoryTotals = (creditsData || []).reduce((acc: Record<string, number>, curr: any) => {
        const cat = typeConfig[curr.transaction_type]?.category || 'Other';
        acc[cat] = (acc[cat] || 0) + curr.total_amount;
        return acc;
    }, {});

    const chartData = Object.entries(categoryTotals).map(([name, value]) => ({
        name,
        value,
        color: name === 'Green Credits' ? '#10b981' : '#3b82f6'
    }));

    const totalCredits = chartData.reduce((acc: number, curr: any) => acc + curr.value, 0);

    return (
        <div className="page-container space-y-6">
            <header className="flex flex-col gap-1 mb-2">
                <h1 className="text-heading-2xl font-heading">Credits Dashboard</h1>
                <p className="text-base text-neutral-teal-300 tracking-[0.02em]">
                    Track obligations and incentives tied to CPOs and consumers.
                </p>
            </header>

            <div className="grid gap-6 md:grid-cols-2">
                <div>
                    <h2 className="text-xl !font-bold mb-4 text-primary">ONDC Credits</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {(creditsData || [])
                            .filter(c => typeConfig[c.transaction_type]?.category === 'ONDC Credits')
                            .map((credit) => {
                                const config = typeConfig[credit.transaction_type];
                                const Icon = config.icon;
                                return (
                                    <Card key={credit.transaction_type} className="bg-card/50 backdrop-blur-sm border-border/50">
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm font-medium">{config.label}</CardTitle>
                                            <Icon className="h-4 w-4" style={{ color: config.color }} />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl font-bold font-display tabular-nums">{credit.total_amount.toFixed(2)} CR</div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                    </div>
                </div>

                <div>
                    <h2 className="text-xl !font-bold mb-4 text-primary">Green Credits</h2>
                    <div className="grid gap-4 sm:grid-cols-2">
                        {(creditsData || [])
                            .filter(c => typeConfig[c.transaction_type]?.category === 'Green Credits')
                            .map((credit) => {
                                const config = typeConfig[credit.transaction_type];
                                const Icon = config.icon;
                                return (
                                    <Card key={credit.transaction_type} className="bg-card/50 backdrop-blur-sm border-border/50">
                                        <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
                                            <CardTitle className="text-sm font-medium">{config.label}</CardTitle>
                                            <Icon className="h-4 w-4" style={{ color: config.color }} />
                                        </CardHeader>
                                        <CardContent>
                                            <div className="text-2xl font-bold font-display tabular-nums">{credit.total_amount.toFixed(2)} CR</div>
                                        </CardContent>
                                    </Card>
                                );
                            })}
                    </div>
                </div>
            </div>

            <div className="grid md:grid-cols-2 gap-6 mt-8">
                <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                    <CardHeader>
                        <CardTitle>Credit Distribution</CardTitle>
                        <CardDescription>Total Aggregate: {totalCredits.toFixed(2)} CR</CardDescription>
                    </CardHeader>
                    <CardContent className="h-[350px]">
                        <DonutChart
                            data={chartData}
                            category="value"
                            index="name"
                            colors={["emerald", "cyan", "amber", "violet"]}
                            valueFormatter={(v) => `${v.toFixed(2)} CR`}
                            className="h-full"
                            customTooltip={createChartTooltip((v) => `${v.toFixed(2)} CR`, ["emerald", "cyan", "amber", "violet"], undefined, { x: 40, y: -20 })}
                        />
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
