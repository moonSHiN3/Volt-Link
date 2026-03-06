import { usePageEnter } from "@/hooks/usePageEnter";
import { useDocumentTitle } from "@/hooks/useDocumentTitle";
import {
  useFleetBalances,
  useFleetCreditsMarketRate,
  useFleetCreditsTransferMutation,
  useFleetCreditsSellMutation,
} from "@/hooks/useApi";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card";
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
import { Wallet, Loader2, ArrowRightLeft, Coins } from "lucide-react";
import { useState } from "react";
import { useToast } from "@/hooks/use-toast";

export default function FleetCreditsDashboard() {
  useDocumentTitle("Energy Credits | Fleet");
  usePageEnter();

  const { data: balances = [], isLoading: balancesLoading } = useFleetBalances();
  const totalBalance = balances.reduce((sum, r) => sum + (r.current_balance ?? 0), 0);
  const totalAvailable = balances.reduce((sum, r) => sum + (r.available_balance ?? 0), 0);
  const isPositive = totalBalance >= 0;

  return (
    <div className="page-container space-y-8">
      <header>
        <h1 className="text-heading-2xl font-heading">Energy Credits</h1>
        <p className="text-base text-muted-foreground mt-1">
          View balance across your fleets, transfer between fleets, or sell credits.
        </p>
      </header>

      {/* 1. Current credit balance card */}
      <Card className="bg-card/50 border-border/50 max-w-md">
        <CardHeader className="flex flex-row items-center justify-between pb-2">
          <CardTitle className="text-sm font-medium">Current Credit Balance</CardTitle>
          <Wallet className="h-4 w-4 text-muted-foreground" />
        </CardHeader>
        <CardContent>
          {balancesLoading ? (
            <div className="flex items-center gap-2 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : (
            <>
              <div
                className={`text-2xl font-bold tabular-nums ${
                  isPositive ? "text-emerald-600 dark:text-emerald-400" : "text-red-600 dark:text-red-400"
                }`}
              >
                {totalBalance.toFixed(2)} CR
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Available to use: {totalAvailable.toFixed(2)} CR
              </p>
            </>
          )}
        </CardContent>
      </Card>

      {/* 2. Fleet-wise split */}
      <Card className="bg-card/50 border-border/50">
        <CardHeader>
          <CardTitle>Fleet-wise Credit Balance</CardTitle>
          <CardDescription>Balance per fleet you manage</CardDescription>
        </CardHeader>
        <CardContent>
          {balancesLoading ? (
            <div className="flex items-center gap-2 py-6 text-muted-foreground">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : balances.length === 0 ? (
            <p className="text-muted-foreground py-6">No fleets with credit accounts yet.</p>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Fleet</TableHead>
                  <TableHead>Fleet ID</TableHead>
                  <TableHead className="text-right">Current Balance (CR)</TableHead>
                  <TableHead className="text-right">Available (CR)</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {balances.map((row) => (
                  <TableRow key={row.fleet_id}>
                    <TableCell className="font-medium">{row.fleet_name || row.fleet_id}</TableCell>
                    <TableCell className="text-muted-foreground font-mono text-sm">{row.fleet_id}</TableCell>
                    <TableCell className="text-right tabular-nums">
                      {Number(row.current_balance).toFixed(2)}
                    </TableCell>
                    <TableCell className="text-right tabular-nums text-muted-foreground">
                      {Number(row.available_balance).toFixed(2)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* 3. Transfer between fleets */}
      <TransferSection balances={balances} />

      {/* 4. Sell credits */}
      <SellSection balances={balances} />
    </div>
  );
}

function TransferSection({ balances }: { balances: { fleet_id: string; fleet_name: string; available_balance: number }[] }) {
  const [fromFleetId, setFromFleetId] = useState("");
  const [toFleetId, setToFleetId] = useState("");
  const [amount, setAmount] = useState("");
  const { toast } = useToast();
  const transferMutation = useFleetCreditsTransferMutation(fromFleetId || undefined);

  const handleTransfer = () => {
    const n = parseFloat(amount);
    if (!(n > 0)) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }
    if (!fromFleetId || !toFleetId) {
      toast({ title: "Select from and to fleet", variant: "destructive" });
      return;
    }
    if (fromFleetId === toFleetId) {
      toast({ title: "From and to fleet must be different", variant: "destructive" });
      return;
    }
    const fromBalance = balances.find((b) => b.fleet_id === fromFleetId)?.available_balance ?? 0;
    if (n > fromBalance) {
      toast({ title: "Insufficient balance in source fleet", variant: "destructive" });
      return;
    }
    transferMutation.mutate(
      { to_fleet_id: toFleetId, amount: n },
      {
        onSuccess: () => {
          toast({ title: "Transfer completed" });
          setAmount("");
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
      <CardDescription className="px-6 -mt-2">Move credits from one fleet to another.</CardDescription>
      <CardContent className="space-y-4 pt-4">
        <div>
          <Label>From fleet</Label>
          <select
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={fromFleetId}
            onChange={(e) => setFromFleetId(e.target.value)}
          >
            <option value="">Select fleet</option>
            {balances.map((b) => (
              <option key={b.fleet_id} value={b.fleet_id}>
                {b.fleet_name || b.fleet_id} ({b.available_balance.toFixed(2)} CR)
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>To fleet</Label>
          <select
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={toFleetId}
            onChange={(e) => setToFleetId(e.target.value)}
          >
            <option value="">Select fleet</option>
            {balances.filter((b) => b.fleet_id !== fromFleetId).map((b) => (
              <option key={b.fleet_id} value={b.fleet_id}>
                {b.fleet_name || b.fleet_id}
              </option>
            ))}
          </select>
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
        </div>
        <Button onClick={handleTransfer} disabled={transferMutation.isPending || !fromFleetId || !toFleetId || !amount}>
          {transferMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Transfer
        </Button>
      </CardContent>
    </Card>
  );
}

function SellSection({ balances }: { balances: { fleet_id: string; fleet_name: string; available_balance: number }[] }) {
  const [fleetId, setFleetId] = useState("");
  const [amount, setAmount] = useState("");
  const { toast } = useToast();
  const sellMutation = useFleetCreditsSellMutation(fleetId || undefined);
  const { data: rateData } = useFleetCreditsMarketRate(fleetId || undefined);
  const rate = rateData?.rate_per_credit ?? 1.5;
  const potentialRevenue = parseFloat(amount) * rate;

  const handleSell = () => {
    const n = parseFloat(amount);
    if (!(n > 0)) {
      toast({ title: "Enter a valid amount", variant: "destructive" });
      return;
    }
    if (!fleetId) {
      toast({ title: "Select a fleet", variant: "destructive" });
      return;
    }
    const fleetBalance = balances.find((b) => b.fleet_id === fleetId)?.available_balance ?? 0;
    if (n > fleetBalance) {
      toast({ title: "Insufficient balance in selected fleet", variant: "destructive" });
      return;
    }
    sellMutation.mutate(
      { amount: n },
      {
        onSuccess: (res: any) => {
          toast({ title: `Sold ${n} CR · ₹${res.monetary_value?.toFixed(2) ?? "—"} INR` });
          setAmount("");
        },
        onError: (e) => toast({ title: e.message, variant: "destructive" }),
      }
    );
  };

  return (
    <Card className="bg-card/50 border-border/50 max-w-md">
      <CardHeader className="flex flex-row items-center gap-2">
        <Coins className="h-4 w-4 text-muted-foreground" />
        <CardTitle>Sell Credits</CardTitle>
      </CardHeader>
      <CardDescription className="px-6 -mt-2">
        Sell excess credits to the marketplace. Rate: ₹{rate.toFixed(2)} per CR.
      </CardDescription>
      <CardContent className="space-y-4 pt-4">
        <div>
          <Label>Fleet</Label>
          <select
            className="mt-1.5 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
            value={fleetId}
            onChange={(e) => setFleetId(e.target.value)}
          >
            <option value="">Select fleet</option>
            {balances.map((b) => (
              <option key={b.fleet_id} value={b.fleet_id}>
                {b.fleet_name || b.fleet_id} ({b.available_balance.toFixed(2)} CR)
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Amount to sell (CR)</Label>
          <Input
            type="number"
            min="0"
            step="0.01"
            placeholder="0.00"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
          />
        </div>
        {amount && parseFloat(amount) > 0 && (
          <p className="text-sm text-muted-foreground">Estimated revenue: ₹{potentialRevenue.toFixed(2)} INR</p>
        )}
        <Button onClick={handleSell} disabled={sellMutation.isPending || !fleetId || !amount}>
          {sellMutation.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null} Sell Credits
        </Button>
      </CardContent>
    </Card>
  );
}
