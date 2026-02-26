import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { useQuery } from "@tanstack/react-query";
import { ShieldAlert, Zap } from "lucide-react";
import { format } from "date-fns";

export default function DiscomRates() {
    // We'll re-use the GET /api/v1/grid-tariffs endpoint which we know exists and has peak rate fields
    const { data: ratesData, isLoading } = useQuery<any[]>({
        queryKey: ['/api/v1/grid-tariffs'],
    });

    if (isLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading rate configuration...</p></div>;
    }

    return (
        <div className="p-6 space-y-6 max-w-[1400px] mx-auto animate-in fade-in zoom-in-95 duration-500">
            <div>
                <h1 className="text-3xl font-bold tracking-tight bg-clip-text text-transparent bg-gradient-to-r from-eco-green-400 to-eco-green-600">Rate Configuration</h1>
                <p className="text-muted-foreground mt-2">
                    View active Time-of-Day (ToD) tariffs and pricing slabs set for grid locations.
                </p>
            </div>

            <Card className="bg-card/50 backdrop-blur-sm border-border/50">
                <CardHeader>
                    <CardTitle className="flex items-center gap-2">
                        <Zap className="h-5 w-5 text-eco-green-500" />
                        Grid Tariffs & ToD Configuration
                    </CardTitle>
                    <CardDescription>Current base rates and peak pricing windows</CardDescription>
                </CardHeader>
                <CardContent>
                    <Table>
                        <TableHeader>
                            <TableRow>
                                <TableHead>Location</TableHead>
                                <TableHead>Energy Source</TableHead>
                                <TableHead className="text-right">Base Price (₹/kWh)</TableHead>
                                <TableHead className="text-right">Peak Price (₹/kWh)</TableHead>
                                <TableHead className="text-center">Peak Window</TableHead>
                                <TableHead className="text-right">Effective Date</TableHead>
                            </TableRow>
                        </TableHeader>
                        <TableBody>
                            {(ratesData || []).map((row) => (
                                <TableRow key={row.id}>
                                    <TableCell className="font-medium">{row.location?.name || row.location_id}</TableCell>
                                    <TableCell>
                                        {row.energy_source ? (
                                            <span className="capitalize px-2 py-1 rounded-full bg-secondary text-xs">
                                                {row.energy_source.type}
                                            </span>
                                        ) : (
                                            <span className="text-muted-foreground">Mixed/Grid</span>
                                        )}
                                    </TableCell>
                                    <TableCell className="text-right font-medium">₹{row.base_price_per_kwh?.toFixed(2)}</TableCell>
                                    <TableCell className="text-right text-volt-warning-red font-bold">
                                        {row.peak_price_per_kwh ? `₹${row.peak_price_per_kwh.toFixed(2)}` : "-"}
                                    </TableCell>
                                    <TableCell className="text-center text-muted-foreground">
                                        {row.peak_start_time && row.peak_end_time
                                            ? `${row.peak_start_time} - ${row.peak_end_time}`
                                            : "-"}
                                    </TableCell>
                                    <TableCell className="text-right">
                                        {row.start_date ? format(new Date(row.start_date), "MMM dd, yyyy") : "N/A"}
                                    </TableCell>
                                </TableRow>
                            ))}
                        </TableBody>
                    </Table>
                </CardContent>
            </Card>

            <Card className="bg-volt-warning-red/10 border-volt-warning-red/20">
                <CardContent className="flex items-center gap-4 p-4 text-sm">
                    <ShieldAlert className="h-8 w-8 text-volt-warning-red" />
                    <p className="text-muted-foreground">
                        <strong className="text-foreground">Administrator Notice:</strong> Editing grid tariffs requires approval from the Central Electricity Regulatory Commission (CERC). Pending changes will be reflected in the change logs once approved.
                    </p>
                </CardContent>
            </Card>
        </div>
    );
}
