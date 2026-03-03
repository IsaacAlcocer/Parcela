"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useCurrency } from "@/lib/currency-context";
import { BucketSummary } from "@/types";
import { ArrowRightLeft } from "lucide-react";
import { toast } from "sonner";

interface RolloverPromptProps {
  buckets: BucketSummary[];
  onComplete: () => void;
}

export function RolloverPrompt({ buckets, onComplete }: RolloverPromptProps) {
  const { format: formatMXN } = useCurrency();
  const [fromBucket, setFromBucket] = useState("");
  const [toBucket, setToBucket] = useState("");
  const [amount, setAmount] = useState("");
  const [loading, setLoading] = useState(false);

  const bucketsWithRemaining = buckets.filter((b) => b.remaining > 0);

  async function handleTransfer() {
    const parsedAmount = parseFloat(amount);
    if (!fromBucket || !toBucket || !parsedAmount || fromBucket === toBucket) return;

    setLoading(true);
    try {
      const res = await fetch("/api/allocations/transfer", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ fromBucket, toBucket, amount: parsedAmount }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Transfer failed");
      }
      toast.success(`Transferred ${formatMXN(parsedAmount)}`);
      setFromBucket("");
      setToBucket("");
      setAmount("");
      onComplete();
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Transfer failed");
    } finally {
      setLoading(false);
    }
  }

  if (bucketsWithRemaining.length === 0) return null;

  return (
    <Card className="border-blue-500/30 bg-blue-500/5">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <ArrowRightLeft className="h-4 w-4 text-blue-500" />
          End-of-Month Rollover
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        <p className="text-xs text-muted-foreground">
          Redistribute remaining funds before the month ends.
        </p>
        <div className="space-y-2">
          {bucketsWithRemaining.map((b) => (
            <div key={b.key} className="flex justify-between text-xs">
              <span>{b.emoji} {b.name}</span>
              <span className="font-mono text-green-500">
                {formatMXN(b.remaining)} left
              </span>
            </div>
          ))}
        </div>
        <div className="grid grid-cols-5 gap-2 items-end">
          <Select value={fromBucket} onValueChange={setFromBucket}>
            <SelectTrigger className="col-span-2 text-xs">
              <SelectValue placeholder="From" />
            </SelectTrigger>
            <SelectContent>
              {bucketsWithRemaining.map((b) => (
                <SelectItem key={b.key} value={b.key}>
                  {b.emoji} {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={toBucket} onValueChange={setToBucket}>
            <SelectTrigger className="col-span-2 text-xs">
              <SelectValue placeholder="To" />
            </SelectTrigger>
            <SelectContent>
              {buckets.map((b) => (
                <SelectItem key={b.key} value={b.key}>
                  {b.emoji} {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Input
            type="number"
            placeholder="$"
            value={amount}
            onChange={(e) => setAmount(e.target.value)}
            className="text-xs"
            min="0"
            step="0.01"
          />
        </div>
        <Button
          size="sm"
          className="w-full"
          onClick={handleTransfer}
          disabled={loading || !fromBucket || !toBucket || !parseFloat(amount)}
        >
          {loading ? "Transferring..." : "Transfer"}
        </Button>
      </CardContent>
    </Card>
  );
}
