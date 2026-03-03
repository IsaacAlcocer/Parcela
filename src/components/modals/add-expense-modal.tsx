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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Switch } from "@/components/ui/switch";
import { formatMXN } from "@/lib/utils";
import { BucketConfigType, BucketSummary } from "@/types";
import { RECURRING_FREQUENCIES } from "@/lib/constants";
import { toast } from "sonner";

interface AddExpenseModalProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  bucketSummaries?: BucketSummary[];
}

export function AddExpenseModal({
  open,
  onOpenChange,
  onSuccess,
  bucketSummaries,
}: AddExpenseModalProps) {
  const [amount, setAmount] = useState("");
  const [bucket, setBucket] = useState("");
  const [category, setCategory] = useState("");
  const [description, setDescription] = useState("");
  const [date, setDate] = useState(new Date().toISOString().split("T")[0]);
  const [isRecurring, setIsRecurring] = useState(false);
  const [recurringFrequency, setRecurringFrequency] = useState("");
  const [nextDueDate, setNextDueDate] = useState("");
  const [buckets, setBuckets] = useState<BucketConfigType[]>([]);
  const [categories, setCategories] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (open) {
      fetch("/api/buckets").then((r) => r.json()).then(setBuckets);
    }
  }, [open]);

  useEffect(() => {
    if (bucket) {
      fetch(`/api/categories?bucket=${bucket}`)
        .then((r) => r.json())
        .then((cats) => setCategories(cats.map((c: { name: string }) => c.name)));
    }
  }, [bucket]);

  useEffect(() => {
    if (!open) {
      setAmount("");
      setBucket("");
      setCategory("");
      setDescription("");
      setDate(new Date().toISOString().split("T")[0]);
      setIsRecurring(false);
      setRecurringFrequency("");
      setNextDueDate("");
    }
  }, [open]);

  const parsedAmount = parseFloat(amount) || 0;
  const selectedBucket = bucketSummaries?.find((b) => b.key === bucket);
  const wouldExceed = selectedBucket && parsedAmount > selectedBucket.remaining;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!parsedAmount || !bucket || !category || !description) return;

    setLoading(true);
    try {
      const res = await fetch("/api/expenses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          amount: parsedAmount,
          bucket,
          category,
          description,
          date,
          isRecurring,
          recurringFrequency: isRecurring ? recurringFrequency : null,
          nextDueDate: isRecurring && nextDueDate ? nextDueDate : null,
        }),
      });

      if (!res.ok) throw new Error("Failed to save");
      toast.success("Expense added");
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error("Failed to save expense");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Expense</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="exp-amount">Amount (MXN)</Label>
            <Input
              id="exp-amount"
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
            <Label>Bucket</Label>
            <Select value={bucket} onValueChange={setBucket}>
              <SelectTrigger>
                <SelectValue placeholder="Select bucket" />
              </SelectTrigger>
              <SelectContent>
                {buckets.map((b) => {
                  const summary = bucketSummaries?.find((s) => s.key === b.key);
                  return (
                    <SelectItem key={b.key} value={b.key}>
                      <span className="flex items-center gap-2">
                        <span
                          className="inline-block h-2 w-2 rounded-full"
                          style={{ backgroundColor: b.color }}
                        />
                        {b.emoji} {b.name}
                        {summary && (
                          <span className="text-xs text-muted-foreground ml-1">
                            ({formatMXN(summary.remaining)} left)
                          </span>
                        )}
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-category">Category</Label>
            <Input
              id="exp-category"
              placeholder="e.g., Software, Food"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              list="expense-categories"
              required
            />
            <datalist id="expense-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-description">Description</Label>
            <Input
              id="exp-description"
              placeholder="What was this for?"
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="exp-date">Date</Label>
            <Input
              id="exp-date"
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              required
            />
          </div>

          <div className="flex items-center gap-2">
            <Switch
              id="recurring"
              checked={isRecurring}
              onCheckedChange={setIsRecurring}
            />
            <Label htmlFor="recurring">This is recurring</Label>
          </div>

          {isRecurring && (
            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-2">
                <Label>Frequency</Label>
                <Select
                  value={recurringFrequency}
                  onValueChange={setRecurringFrequency}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Frequency" />
                  </SelectTrigger>
                  <SelectContent>
                    {RECURRING_FREQUENCIES.map((f) => (
                      <SelectItem key={f.value} value={f.value}>
                        {f.label}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label>Next due date</Label>
                <Input
                  type="date"
                  value={nextDueDate}
                  onChange={(e) => setNextDueDate(e.target.value)}
                />
              </div>
            </div>
          )}

          {wouldExceed && (
            <div className="rounded-lg border border-red-500/50 bg-red-500/10 p-3 text-sm text-red-500">
              This expense exceeds the remaining budget for {selectedBucket?.name} by{" "}
              {formatMXN(parsedAmount - selectedBucket!.remaining)}
            </div>
          )}

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading || !parsedAmount || !bucket || !category || !description}>
              {loading ? "Saving..." : "Add Expense"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
