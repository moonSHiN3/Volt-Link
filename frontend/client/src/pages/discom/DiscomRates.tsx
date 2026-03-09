import { useState, useMemo } from "react";
import { usePageEnter } from "@/hooks/usePageEnter";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { ShieldAlert, Zap, Edit2 } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

export default function DiscomRates() {
    usePageEnter();
    const queryClient = useQueryClient();
    const { toast } = useToast();
    const [editingTariff, setEditingTariff] = useState<any>(null);

    const { data: ratesData, isLoading } = useQuery<any>({
        queryKey: ['/api/v1/discoms/DISCOM001/grid-tariffs'],
    });

    const updateMutation = useMutation({
        mutationFn: async (updatedTariff: any) => {
            const res = await fetch(`/api/v1/discoms/DISCOM001/grid-tariffs/${updatedTariff.id}`, {
                method: "PUT",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify(updatedTariff),
            });
            if (!res.ok) throw new Error("Failed to update tariff");
            return res.json();
        },
        onSuccess: () => {
            queryClient.invalidateQueries({ queryKey: ['/api/v1/discoms/DISCOM001/grid-tariffs'] });
            toast({ title: "Tariff Updated", description: "Pricing and windows updated successfully." });
            setEditingTariff(null);
        },
        onError: (err: any) => {
            toast({ title: "Update Failed", description: err.message, variant: "destructive" });
        }
    });

    // Group tariffs by grid location
    const groupedTariffs = useMemo(() => {
        const acc: Record<string, { locationId: string | number, location: any, tariffs: any[] }> = {};
        const dataArray = ratesData?.data || [];
        dataArray.forEach((row: any) => {
            const locId = row.location_id ?? "unknown";
            if (!acc[locId]) acc[locId] = { locationId: locId, location: row.location, tariffs: [] };
            acc[locId].tariffs.push(row);
        });
        return Object.values(acc);
    }, [ratesData]);

    if (isLoading) {
        return <div className="p-6 flex items-center justify-center h-[50vh]"><p className="text-muted-foreground animate-pulse">Loading rate configuration...</p></div>;
    }

    const handleSubmit = (e: React.FormEvent<HTMLFormElement>) => {
        e.preventDefault();
        const formData = new FormData(e.currentTarget);
        updateMutation.mutate({
            ...editingTariff,
            base_price_per_kwh: parseFloat(formData.get("basePrice") as string) || 0,
            peak_price_per_kwh: parseFloat(formData.get("peakPrice") as string) || 0,
            peak_start_time: formData.get("peakStart") as string,
            peak_end_time: formData.get("peakEnd") as string,
        });
    };

    return (
        <div className="page-container space-y-6">
            <div>
                <h1 className="text-heading-2xl font-heading">Rate Configuration</h1>
                <p className="text-muted-foreground mt-2 tracking-[0.02em]">
                    Configure peak, off-peak hours, and pricing slabs per generating source for each grid.
                </p>
            </div>

            <div className="space-y-6">
                {groupedTariffs.map((group) => (
                    <Card key={group.locationId} className="bg-card/50 backdrop-blur-sm border-border/50">
                        <CardHeader>
                            <CardTitle className="flex items-center gap-2">
                                <Zap className="h-5 w-5 text-eco-green-500" />
                                {group.location?.name || group.tariffs[0]?.location_id || "Unknown Grid"}
                            </CardTitle>
                            <CardDescription>
                                Configure prices differently for each energy source feeding into this grid.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <Table>
                                <TableHeader>
                                    <TableRow>
                                        <TableHead>Energy Source</TableHead>
                                        <TableHead className="text-right">Base Price (₹/kWh)</TableHead>
                                        <TableHead className="text-right">Peak Price (₹/kWh)</TableHead>
                                        <TableHead className="text-center">Peak Window</TableHead>
                                        <TableHead className="text-right">Actions</TableHead>
                                    </TableRow>
                                </TableHeader>
                                <TableBody>
                                    {group.tariffs.map((row) => (
                                        <TableRow key={row.id}>
                                            <TableCell className="font-medium">
                                                {row.energy_source ? (
                                                    <div className="flex flex-col">
                                                        <span>{row.energy_source.name}</span>
                                                        <span className="text-xs text-muted-foreground capitalize">{row.energy_source.type}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground">Mixed/Grid</span>
                                                )}
                                            </TableCell>
                                            <TableCell className="text-right font-medium">₹{row.base_price_per_kwh?.toFixed(2)}</TableCell>
                                            <TableCell className="text-right text-volt-warning-red font-bold">
                                                {row.peak_price_per_kwh ? `₹${row.peak_price_per_kwh.toFixed(2)}` : "-"}
                                            </TableCell>
                                            <TableCell className="text-center text-muted-foreground">
                                                {row.peak_start_time || row.peak_end_time
                                                    ? `${row.peak_start_time || "--:--"} to ${row.peak_end_time || "--:--"}`
                                                    : "Not Set"}
                                            </TableCell>
                                            <TableCell className="text-right">
                                                <Button
                                                    variant="ghost"
                                                    size="sm"
                                                    onClick={() => setEditingTariff(row)}
                                                    className="h-8 w-8 p-0 text-muted-foreground hover:text-foreground"
                                                    title="Edit Pricing & Hours"
                                                >
                                                    <Edit2 className="h-4 w-4" />
                                                </Button>
                                            </TableCell>
                                        </TableRow>
                                    ))}
                                </TableBody>
                            </Table>
                        </CardContent>
                    </Card>
                ))}
            </div>

            <Card className="bg-volt-warning-red/10 border-volt-warning-red/20">
                <CardContent className="flex items-center gap-4 p-4 text-sm">
                    <ShieldAlert className="h-8 w-8 text-volt-warning-red shrink-0" />
                    <p className="text-muted-foreground">
                        <strong className="text-foreground">Notice:</strong> Individual source pricing directly models CPO consumption and drives automated ToD (Time-of-Day) rates exposed across your mapped zones.
                    </p>
                </CardContent>
            </Card>

            <Dialog open={!!editingTariff} onOpenChange={(open) => !open && setEditingTariff(null)}>
                <DialogContent className="sm:max-w-[425px] p-8">
                    <DialogHeader>
                        <DialogTitle className="font-heading">Configure Pricing Rules</DialogTitle>
                        <DialogDescription className="mt-2">
                            Set the base pricing and peak window for{" "}
                            {editingTariff?.energy_source?.name || "this source"} at{" "}
                            {editingTariff?.location?.name || "this grid"}.
                        </DialogDescription>
                    </DialogHeader>
                    <form onSubmit={handleSubmit} className="space-y-4 pt-4">
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="basePrice" className="text-right">
                                Base Rate (₹)
                            </Label>
                            <Input
                                id="basePrice"
                                name="basePrice"
                                type="number"
                                step="0.01"
                                min="0"
                                defaultValue={editingTariff?.base_price_per_kwh || ""}
                                className="col-span-3"
                                placeholder="e.g. 5.50"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="peakPrice" className="text-right">
                                Peak Rate (₹)
                            </Label>
                            <Input
                                id="peakPrice"
                                name="peakPrice"
                                type="number"
                                step="0.01"
                                min="0"
                                defaultValue={editingTariff?.peak_price_per_kwh || ""}
                                className="col-span-3"
                                placeholder="e.g. 15.50"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="peakStart" className="text-right">
                                Start Time
                            </Label>
                            <Input
                                id="peakStart"
                                name="peakStart"
                                type="time"
                                defaultValue={editingTariff?.peak_start_time || ""}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <div className="grid grid-cols-4 items-center gap-4">
                            <Label htmlFor="peakEnd" className="text-right">
                                End Time
                            </Label>
                            <Input
                                id="peakEnd"
                                name="peakEnd"
                                type="time"
                                defaultValue={editingTariff?.peak_end_time || ""}
                                className="col-span-3"
                                required
                            />
                        </div>
                        <DialogFooter className="pt-4">
                            <Button type="button" variant="outline" onClick={() => setEditingTariff(null)}>
                                Cancel
                            </Button>
                            <Button type="submit" disabled={updateMutation.isPending}>
                                {updateMutation.isPending ? "Saving..." : "Save Changes"}
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </div>
    );
}
