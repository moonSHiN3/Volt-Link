import { usePageEnter } from "@/hooks/usePageEnter";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import {
    useUserEnergyCreditBalance,
    useUserEnergyCreditLedger,
    useUserEnergyCreditTransferMutation,
    useEnergySources,
} from "@/hooks/useApi";
import { useRole } from "@/providers/RoleProvider";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from "@/components/ui/table";
import {
    Select,
    SelectContent,
    SelectItem,
    SelectTrigger,
    SelectValue,
} from "@/components/ui/select";
import { Wallet, ArrowUpRight, ArrowDownLeft, History, Loader2, ArrowRightLeft, Zap, Leaf } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";
import type { EnergyCreditLedgerEntry, EnergySource } from "@/shared/types";

export default function DiscomCredits() {
    usePageEnter();
    useDocumentTitle("Energy Credits | Discom");

    const { user, isLoading: userLoading } = useRole();
    const { data: balanceData, isLoading: balanceLoading } = useUserEnergyCreditBalance(user?.id);
    const { data: energySources = [], isLoading: sourcesLoading } = useEnergySources();
    
    const [energySourceFilter, setEnergySourceFilter] = useState<string>("all");
    
    const { data: ledgerData, isLoading: ledgerLoading } = useUserEnergyCreditLedger(
        user?.id,
        1,
        20,
        energySourceFilter !== "all" ? { energy_source_id: energySourceFilter } : undefined
    );

    const isLoading = userLoading || balanceLoading;

    if (isLoading) {
        return (
            <div className="p-6 flex items-center justify-center h-[50vh]">
                <p className="text-muted-foreground animate-pulse flex items-center gap-2">
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Loading credits dashboard...
                </p>
            </div>
        );
    }

    if (!user) {
        return (
            <div className="page-container">
                <p className="text-muted-foreground">No user found. Please select a role.</p>
            </div>
        );
    }

    const balance = balanceData?.current_balance ?? 0;
    const entries = ledgerData?.entries ?? [];
    const isPositive = balance >= 0;

    const totalCredits = entries
        .filter((e) => e.entry_type === "credit")
        .reduce((sum, e) => sum + e.amount, 0);
    const totalDebits = entries
        .filter((e) => e.entry_type === "debit")
        .reduce((sum, e) => sum + e.amount, 0);

    const energySourceBreakdown = entries.reduce((acc: Record<string, { credits: number; debits: number; name: string }>, entry) => {
        const sourceId = entry.energy_source_id || "unknown";
        const sourceName = entry.energy_source?.name || energySources.find(s => s.id === sourceId)?.name || "Unknown Source";
        if (!acc[sourceId]) {
            acc[sourceId] = { credits: 0, debits: 0, name: sourceName };
        }
        if (entry.entry_type === "credit") {
            acc[sourceId].credits += entry.amount;
        } else {
            acc[sourceId].debits += entry.amount;
        }
        return acc;
    }, {});

    return (
        <div className="page-container space-y-8">
            <header>
                <h1 className="text-heading-2xl font-heading">Energy Credits</h1>
                <p className="text-base text-muted-foreground mt-1">
                    Track energy credits by source, view transaction history, and transfer credits.
                </p>
            </header>

            {/* 1. Summary Cards */}
            <div className="grid gap-6 md:grid-cols-3">
                {/* Current Balance */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Current Credit Balance</CardTitle>
                        <Wallet className="h-4 w-4 text-muted-foreground" />
                    </CardHeader>
                    <CardContent>
                        <div
                            className={`text-2xl font-bold tabular-nums ${
                                isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                            }`}
                        >
                            {balance.toFixed(2)} CR
                        </div>
                        <p className="text-xs text-muted-foreground mt-1">
                            Account ID: {balanceData?.account_id ?? "—"}
                        </p>
                    </CardContent>
                </Card>

                {/* Credits Received */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Credits Received</CardTitle>
                        <ArrowDownLeft className="h-4 w-4 text-emerald-500" />
                    </CardHeader>
                    <CardContent>
                        {ledgerLoading ? (
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                            </div>
                        ) : (
                            <>
                                <div className="text-2xl font-bold tabular-nums text-emerald-600 dark:text-emerald-400">
                                    +{totalCredits.toFixed(2)} CR
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">From recent transactions</p>
                            </>
                        )}
                    </CardContent>
                </Card>

                {/* Credits Sent */}
                <Card className="bg-card/50 border-border/50">
                    <CardHeader className="flex flex-row items-center justify-between pb-2">
                        <CardTitle className="text-sm font-medium">Credits Sent</CardTitle>
                        <ArrowUpRight className="h-4 w-4 text-red-500" />
                    </CardHeader>
                    <CardContent>
                        {ledgerLoading ? (
                            <div className="flex items-center gap-2 text-muted-foreground">
                                <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                            </div>
                        ) : (
                            <>
                                <div className="text-2xl font-bold tabular-nums text-red-600 dark:text-red-400">
                                    -{totalDebits.toFixed(2)} CR
                                </div>
                                <p className="text-xs text-muted-foreground mt-1">From recent transactions</p>
                            </>
                        )}
                    </CardContent>
                </Card>
            </div>

            {/* 2. Energy Source Breakdown */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader className="flex flex-row items-center gap-2">
                    <Zap className="h-4 w-4 text-muted-foreground" />
                    <div>
                        <CardTitle>Credits by Energy Source</CardTitle>
                        <CardDescription>Breakdown of credits by generation source</CardDescription>
                    </div>
                </CardHeader>
                <CardContent>
                    {Object.keys(energySourceBreakdown).length === 0 ? (
                        <p className="text-muted-foreground py-6">No energy source data available.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Energy Source</TableHead>
                                    <TableHead className="text-right">Credits In (CR)</TableHead>
                                    <TableHead className="text-right">Credits Out (CR)</TableHead>
                                    <TableHead className="text-right">Net (CR)</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {Object.entries(energySourceBreakdown).map(([sourceId, data]) => {
                                    const source = energySources.find(s => s.id === sourceId);
                                    const isRenewable = source?.category === "renewable";
                                    const net = data.credits - data.debits;
                                    return (
                                        <TableRow key={sourceId}>
                                            <TableCell>
                                                <div className="flex items-center gap-2">
                                                    {isRenewable ? (
                                                        <Leaf className="h-4 w-4 text-emerald-500" />
                                                    ) : (
                                                        <Zap className="h-4 w-4 text-amber-500" />
                                                    )}
                                                    <span className="font-medium">{data.name}</span>
                                                    {isRenewable && (
                                                        <Badge variant="outline" className="text-emerald-600 border-emerald-600">
                                                            Renewable
                                                        </Badge>
                                                    )}
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums text-emerald-600 dark:text-emerald-400">
                                                +{data.credits.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="text-right tabular-nums text-red-600 dark:text-red-400">
                                                -{data.debits.toFixed(2)}
                                            </TableCell>
                                            <TableCell className={`text-right tabular-nums font-medium ${
                                                net >= 0 ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                                            }`}>
                                                {net >= 0 ? "+" : ""}{net.toFixed(2)}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                                <TableRow className="border-t-2">
                                    <TableCell className="font-bold">Total</TableCell>
                                    <TableCell className="text-right tabular-nums font-bold text-emerald-600 dark:text-emerald-400">
                                        +{totalCredits.toFixed(2)}
                                    </TableCell>
                                    <TableCell className="text-right tabular-nums font-bold text-red-600 dark:text-red-400">
                                        -{totalDebits.toFixed(2)}
                                    </TableCell>
                                    <TableCell className={`text-right tabular-nums font-bold ${
                                        (totalCredits - totalDebits) >= 0 
                                            ? "text-emerald-600 dark:text-emerald-400" 
                                            : "text-red-600 dark:text-red-400"
                                    }`}>
                                        {(totalCredits - totalDebits) >= 0 ? "+" : ""}
                                        {(totalCredits - totalDebits).toFixed(2)}
                                    </TableCell>
                                </TableRow>
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* 3. Recent Transactions with Energy Source Filter */}
            <Card className="bg-card/50 border-border/50">
                <CardHeader>
                    <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
                        <div className="flex items-center gap-2">
                            <History className="h-4 w-4 text-muted-foreground" />
                            <div>
                                <CardTitle>Transaction History</CardTitle>
                                <CardDescription>Recent credit movements</CardDescription>
                            </div>
                        </div>
                        <div className="flex items-center gap-2">
                            <Label className="text-sm text-muted-foreground whitespace-nowrap">Filter by source:</Label>
                            <Select value={energySourceFilter} onValueChange={setEnergySourceFilter}>
                                <SelectTrigger className="w-[200px]">
                                    <SelectValue placeholder="All Sources" />
                                </SelectTrigger>
                                <SelectContent>
                                    <SelectItem value="all">All Sources</SelectItem>
                                    {!sourcesLoading && energySources.map((source: EnergySource) => (
                                        <SelectItem key={source.id} value={source.id}>
                                            {source.name}
                                        </SelectItem>
                                    ))}
                                </SelectContent>
                            </Select>
                        </div>
                    </div>
                </CardHeader>
                <CardContent>
                    {ledgerLoading ? (
                        <div className="flex items-center gap-2 py-6 text-muted-foreground">
                            <Loader2 className="h-4 w-4 animate-spin" /> Loading…
                        </div>
                    ) : entries.length === 0 ? (
                        <p className="text-muted-foreground py-6">No transactions yet.</p>
                    ) : (
                        <Table>
                            <TableHeader>
                                <TableRow>
                                    <TableHead>Type</TableHead>
                                    <TableHead>Reason</TableHead>
                                    <TableHead>Energy Source</TableHead>
                                    <TableHead className="text-right">Amount (CR)</TableHead>
                                    <TableHead>Description</TableHead>
                                    <TableHead>Date</TableHead>
                                </TableRow>
                            </TableHeader>
                            <TableBody>
                                {entries.map((entry: EnergyCreditLedgerEntry) => {
                                    const source = entry.energy_source || energySources.find(s => s.id === entry.energy_source_id);
                                    return (
                                        <TableRow key={entry.id}>
                                            <TableCell>
                                                <div className="flex items-center gap-1.5">
                                                    {entry.entry_type === "credit" ? (
                                                        <ArrowDownLeft className="h-3.5 w-3.5 text-emerald-500" />
                                                    ) : (
                                                        <ArrowUpRight className="h-3.5 w-3.5 text-red-500" />
                                                    )}
                                                    <Badge variant={entry.entry_type === "credit" ? "default" : "secondary"}>
                                                        {entry.entry_type}
                                                    </Badge>
                                                </div>
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm capitalize">
                                                {entry.reason.replace(/_/g, " ")}
                                            </TableCell>
                                            <TableCell>
                                                {source ? (
                                                    <div className="flex items-center gap-1.5">
                                                        {source.category === "renewable" ? (
                                                            <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                                                        ) : (
                                                            <Zap className="h-3.5 w-3.5 text-amber-500" />
                                                        )}
                                                        <span className="text-sm">{source.name}</span>
                                                    </div>
                                                ) : (
                                                    <span className="text-muted-foreground text-sm">—</span>
                                                )}
                                            </TableCell>
                                            <TableCell
                                                className={`text-right tabular-nums font-medium ${
                                                    entry.entry_type === "credit"
                                                        ? "text-emerald-600 dark:text-emerald-400"
                                                        : "text-red-600 dark:text-red-400"
                                                }`}
                                            >
                                                {entry.entry_type === "credit" ? "+" : "-"}
                                                {entry.amount.toFixed(2)}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm max-w-[200px] truncate">
                                                {entry.description || "—"}
                                            </TableCell>
                                            <TableCell className="text-muted-foreground text-sm">
                                                {new Date(entry.created_at).toLocaleDateString()}
                                            </TableCell>
                                        </TableRow>
                                    );
                                })}
                            </TableBody>
                        </Table>
                    )}
                </CardContent>
            </Card>

            {/* 4. Transfer credits */}
            <TransferSection 
                userId={user?.id} 
                currentBalance={balance} 
                energySources={energySources}
            />
        </div>
    );
}

function TransferSection({ 
    userId, 
    currentBalance,
    energySources,
}: { 
    userId?: number; 
    currentBalance: number;
    energySources: EnergySource[];
}) {
    const [toUserId, setToUserId] = useState("");
    const [amount, setAmount] = useState("");
    const [description, setDescription] = useState("");
    const [energySourceId, setEnergySourceId] = useState<string>("");
    const { toast } = useToast();
    const transferMutation = useUserEnergyCreditTransferMutation(userId);

    const handleTransfer = () => {
        const n = parseFloat(amount);
        const recipientId = parseInt(toUserId, 10);

        if (!(n > 0)) {
            toast({ title: "Enter a valid amount", variant: "destructive" });
            return;
        }
        if (!recipientId || isNaN(recipientId)) {
            toast({ title: "Enter a valid recipient user ID", variant: "destructive" });
            return;
        }
        if (recipientId === userId) {
            toast({ title: "Cannot transfer to yourself", variant: "destructive" });
            return;
        }
        if (n > currentBalance) {
            toast({ title: "Insufficient balance", variant: "destructive" });
            return;
        }

        transferMutation.mutate(
            {
                to_user_id: recipientId,
                amount: n,
                description: description || undefined,
                energy_source_id: energySourceId && energySourceId !== "none" ? energySourceId : undefined,
            },
            {
                onSuccess: () => {
                    toast({ title: "Transfer completed successfully" });
                    setAmount("");
                    setToUserId("");
                    setDescription("");
                    setEnergySourceId("");
                },
                onError: (e) => toast({ title: e.message, variant: "destructive" }),
            }
        );
    };

    return (
        <Card className="bg-card/50 border-border/50 max-w-md">
            <CardHeader className="flex flex-row items-center gap-2">
                <ArrowRightLeft className="h-4 w-4 text-muted-foreground" />
                <CardTitle>Transfer Credits</CardTitle>
            </CardHeader>
            <CardDescription className="px-6 -mt-2">
                Send energy credits to another user by their User ID.
            </CardDescription>
            <CardContent className="space-y-4 pt-4">
                <div>
                    <Label>Recipient User ID</Label>
                    <Input
                        type="number"
                        min="1"
                        placeholder="Enter user ID"
                        value={toUserId}
                        onChange={(e) => setToUserId(e.target.value)}
                    />
                </div>
                <div>
                    <Label>Amount (CR)</Label>
                    <Input
                        type="number"
                        min="0"
                        step="0.01"
                        placeholder="0.00"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                    />
                    <p className="text-xs text-muted-foreground mt-1">
                        Available: {currentBalance.toFixed(2)} CR
                    </p>
                </div>
                <div>
                    <Label>Energy Source (optional)</Label>
                    <Select value={energySourceId} onValueChange={setEnergySourceId}>
                        <SelectTrigger>
                            <SelectValue placeholder="Select energy source" />
                        </SelectTrigger>
                        <SelectContent>
                            <SelectItem value="none">No specific source</SelectItem>
                            {energySources.map((source) => (
                                <SelectItem key={source.id} value={source.id}>
                                    <div className="flex items-center gap-2">
                                        {source.category === "renewable" ? (
                                            <Leaf className="h-3.5 w-3.5 text-emerald-500" />
                                        ) : (
                                            <Zap className="h-3.5 w-3.5 text-amber-500" />
                                        )}
                                        {source.name}
                                    </div>
                                </SelectItem>
                            ))}
                        </SelectContent>
                    </Select>
                </div>
                <div>
                    <Label>Description (optional)</Label>
                    <Input
                        type="text"
                        placeholder="e.g., Green energy allocation"
                        value={description}
                        onChange={(e) => setDescription(e.target.value)}
                    />
                </div>
                <Button
                    onClick={handleTransfer}
                    disabled={transferMutation.isPending || !toUserId || !amount}
                >
                    {transferMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin mr-2" /> : null}
                    Transfer Credits
                </Button>
            </CardContent>
        </Card>
    );
}
