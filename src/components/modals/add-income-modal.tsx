"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { useCurrency } from "@/lib/currency-context";
import { BucketConfigType } from "@/types";
import { toast } from "sonner";

interface AddIncomeModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  editData?: {
    id: string;
    amount: number;
    source: string;
    date: string;
    notes: string | null;
  } | null;
}

export function AddIncomeModal({ open, onOpenChange, onSuccess, editData }: AddIncomeModalProps) {
  const { format: formatMXN } = useCurrency();
  const [amount, setAmount] = useState("");
  const [source, setSource] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [notes, setNotes] = useState("");
  const [buckets, setBuckets] = useState<BucketConfigType[]>([]);
  const [loading, setLoading] = useState(false);
  const [sources, setSources] = useState<string[]>([]);

  useEffect(() => {
    if (open) {
      fetch("/api/buckets").then((r) => r.json()).then(setBuckets);
      fetch("/api/income").then((r) => r.json()).then((incomes) => {
        const uniqueSources = [...new Set(incomes.map((i: { source: string }) => i.source))] as string[];
        setSources(uniqueSources);
      });
    }
  }, [open]);

  useEffect(() => {
    if (editData) {
      setAmount(String(editData.amount));
      setSource(editData.source);
      setDate(editData.date.split("T")[0]);
      setNotes(editData.notes || "");
    } else {
      setAmount("");
      setSource("");
      setDate(new Date().toISOString().split("T")[0]);
      setNotes("");
    }
  }, [editData, open]);

  const parsedAmount = parseFloat(amount) || 0;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsedAmount || !source) return;

    setLoading(true);
    try {
      const method = editData ? "PUT" : "POST";
      const body = editData
        ? { id: editData.id, amount: parsedAmount, source, date, notes: notes || null }
        : { amount: parsedAmount, source, date, notes: notes || null };

      const res = await fetch("/api/income", {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });

      if (!res.ok) throw new Error("Failed to save");
      toast.success(editData ? "Income updated" : "Income added");
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error("Failed to save income");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>{editData ? "Edit Income" : "Add Income"}</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="amount">Amount (MXN)</Label>
            <Input
              id="amount"
              type="number"
              step="0.01"
              min="0"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="source">Source</Label>
            <Input
              id="source"
              placeholder="e.g., Freelance - Client Name"
              value={source}
              onChange={(e) => setSource(e.target.value)}
              list="income-sources"
              required
            />
            <datalist id="income-sources">
              {sources.map((s) => (
                <option key={s} value={s} />
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <Label htmlFor="date">Date</Label>
            <Input
              id="date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="notes">Notes (optional)</Label>
            <Textarea
              id="notes"
              placeholder="Any additional notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          {parsedAmount > 0 && (
            <div className="rounded-lg border border-border p-3 space-y-2">
              <p className="text-xs font-medium text-muted-foreground">
                Allocation Preview
              </p>
              {buckets.map((b) => {
                const alloc = Math.round(parsedAmount * (b.percentage / 100) * 100) / 100;
                return (
                  <div key={b.key} className="flex items-center justify-between text-sm">
                    <span className="flex items-center gap-2">
                      <span
                        className="inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: b.color }}
                      />
                      {b.emoji} {b.name} ({b.percentage}%)
                    </span>
                    <span className="font-mono text-xs">{formatMXN(alloc)}</span>
                  </div>
                );
              })}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !parsedAmount || !source}>
              {loading ? "Saving..." : editData ? "Update" : "Add Income"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
