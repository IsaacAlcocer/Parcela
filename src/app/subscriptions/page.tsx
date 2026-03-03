"use client";

import { useState, useEffect } from "react";
import { useFetch } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Switch } from "@/components/ui/switch";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { formatMXN, formatDate } from "@/lib/utils";
import { Plus, AlertTriangle, CreditCard } from "lucide-react";
import { SubscriptionType, BucketConfigType } from "@/types";
import { SUBSCRIPTION_FREQUENCIES } from "@/lib/constants";
import { toast } from "sonner";
import { differenceInDays } from "date-fns";

export default function SubscriptionsPage() {
  const { data: subscriptions, loading, refetch } = useFetch<SubscriptionType[]>("/api/subscriptions");
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");
  const [modalOpen, setModalOpen] = useState(false);

  const bucketMap = (buckets || []).reduce(
    (acc, b) => ({ ...acc, [b.key]: b }),
    {} as Record<string, BucketConfigType>
  );

  const active = (subscriptions || []).filter((s) => s.isActive);
  const totalMonthly = active.reduce((sum, s) => {
    return sum + (s.frequency === "YEARLY" ? s.amount / 12 : s.amount);
  }, 0);

  // Group by bucket
  const grouped = active.reduce(
    (acc, s) => {
      acc[s.bucket] = acc[s.bucket] || [];
      acc[s.bucket].push(s);
      return acc;
    },
    {} as Record<string, SubscriptionType[]>
  );

  // Subscriptions due in 3 days
  const dueSoon = active.filter((s) => {
    const days = differenceInDays(new Date(s.nextBillingDate), new Date());
    return days >= 0 && days <= 3;
  });

  async function toggleActive(sub: SubscriptionType) {
    try {
      await fetch("/api/subscriptions", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: sub.id, isActive: !sub.isActive }),
      });
      toast.success(sub.isActive ? "Subscription deactivated" : "Subscription activated");
      refetch();
    } catch {
      toast.error("Failed to update subscription");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Subscriptions</h1>
          <p className="text-sm text-muted-foreground">
            {active.length} active subscriptions
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add Subscription
        </Button>
      </div>

      {/* Due soon alert */}
      {dueSoon.length > 0 && (
        <div className="flex items-start gap-3 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-4">
          <AlertTriangle className="mt-0.5 h-5 w-5 text-yellow-500" />
          <div>
            <p className="text-sm font-medium text-yellow-500">
              {dueSoon.length} subscription{dueSoon.length > 1 ? "s" : ""} due in the next 3 days
            </p>
            <div className="mt-1 space-y-1">
              {dueSoon.map((s) => (
                <p key={s.id} className="text-xs text-muted-foreground">
                  {s.name} — {formatMXN(s.amount)} on {formatDate(s.nextBillingDate)}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Total monthly cost */}
      <Card>
        <CardContent className="py-4 text-center">
          <p className="text-sm text-muted-foreground">Total Monthly Subscription Cost</p>
          <p className="mt-1 text-2xl font-bold">{formatMXN(totalMonthly)}</p>
        </CardContent>
      </Card>

      {/* Subscription cards grouped by bucket */}
      {loading ? (
        <div className="text-center text-muted-foreground">Loading...</div>
      ) : Object.keys(grouped).length === 0 ? (
        <div className="text-center text-muted-foreground py-8">
          No active subscriptions. Add your first one!
        </div>
      ) : (
        <div className="space-y-6">
          {Object.entries(grouped).map(([bucketKey, subs]) => {
            const b = bucketMap[bucketKey];
            return (
              <div key={bucketKey}>
                <h3 className="mb-3 flex items-center gap-2 text-sm font-medium">
                  <span
                    className="inline-block h-3 w-3 rounded-full"
                    style={{ backgroundColor: b?.color }}
                  />
                  {b?.emoji} {b?.name}
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {subs.map((sub) => {
                    const daysUntil = differenceInDays(
                      new Date(sub.nextBillingDate),
                      new Date()
                    );
                    return (
                      <Card key={sub.id} className="relative">
                        <div
                          className="absolute left-0 top-0 h-full w-1 rounded-l-lg"
                          style={{ backgroundColor: b?.color }}
                        />
                        <CardContent className="p-4 pl-5">
                          <div className="flex items-start justify-between">
                            <div>
                              <p className="font-medium">{sub.name}</p>
                              <p className="text-xs text-muted-foreground">
                                {sub.category}
                              </p>
                            </div>
                            <Switch
                              checked={sub.isActive}
                              onCheckedChange={() => toggleActive(sub)}
                            />
                          </div>
                          <div className="mt-3 flex items-end justify-between">
                            <div>
                              <p className="text-lg font-bold">{formatMXN(sub.amount)}</p>
                              <p className="text-xs text-muted-foreground">
                                {sub.frequency === "YEARLY" ? "/year" : "/month"}
                              </p>
                            </div>
                            <div className="text-right">
                              <Badge
                                variant={daysUntil <= 3 ? "destructive" : "outline"}
                                className="text-xs"
                              >
                                {daysUntil <= 0
                                  ? "Due today"
                                  : daysUntil === 1
                                  ? "Due tomorrow"
                                  : `${daysUntil} days`}
                              </Badge>
                              <p className="mt-1 text-xs text-muted-foreground">
                                {formatDate(sub.nextBillingDate)}
                              </p>
                            </div>
                          </div>
                          {sub.notes && (
                            <p className="mt-2 text-xs text-muted-foreground">
                              {sub.notes}
                            </p>
                          )}
                        </CardContent>
                      </Card>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inactive subscriptions */}
      {(subscriptions || []).filter((s) => !s.isActive).length > 0 && (
        <div>
          <h3 className="mb-3 text-sm font-medium text-muted-foreground">Inactive</h3>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(subscriptions || [])
              .filter((s) => !s.isActive)
              .map((sub) => (
                <Card key={sub.id} className="opacity-50">
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div>
                        <p className="font-medium">{sub.name}</p>
                        <p className="text-sm text-muted-foreground">
                          {formatMXN(sub.amount)}/{sub.frequency === "YEARLY" ? "yr" : "mo"}
                        </p>
                      </div>
                      <Switch
                        checked={sub.isActive}
                        onCheckedChange={() => toggleActive(sub)}
                      />
                    </div>
                  </CardContent>
                </Card>
              ))}
          </div>
        </div>
      )}

      <AddSubscriptionModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={refetch}
        buckets={buckets || []}
      />
    </div>
  );
}

function AddSubscriptionModal({
  open,
  onOpenChange,
  onSuccess,
  buckets,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSuccess: () => void;
  buckets: BucketConfigType[];
}) {
  const [name, setName] = useState("");
  const [amount, setAmount] = useState("");
  const [bucket, setBucket] = useState("");
  const [frequency, setFrequency] = useState("MONTHLY");
  const [nextBillingDate, setNextBillingDate] = useState("");
  const [category, setCategory] = useState("");
  const [notes, setNotes] = useState("");
  const [loading, setLoading] = useState(false);
  const [categories, setCategories] = useState<string[]>([]);

  useEffect(() => {
    if (bucket) {
      fetch(`/api/categories?bucket=${bucket}`)
        .then((r) => r.json())
        .then((cats) => setCategories(cats.map((c: { name: string }) => c.name)));
    }
  }, [bucket]);

  useEffect(() => {
    if (!open) {
      setName("");
      setAmount("");
      setBucket("");
      setFrequency("MONTHLY");
      setNextBillingDate("");
      setCategory("");
      setNotes("");
    }
  }, [open]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/subscriptions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name,
          amount: parseFloat(amount),
          bucket,
          frequency,
          nextBillingDate,
          category,
          notes: notes || null,
        }),
      });
      if (!res.ok) throw new Error();
      toast.success("Subscription added");
      onOpenChange(false);
      onSuccess();
    } catch {
      toast.error("Failed to add subscription");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Add Subscription</DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Name</Label>
            <Input
              placeholder="e.g., ChatGPT Pro"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              autoFocus
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-2">
              <Label>Amount (MXN)</Label>
              <Input
                type="number"
                step="0.01"
                min="0"
                placeholder="0.00"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label>Frequency</Label>
              <Select value={frequency} onValueChange={setFrequency}>
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  {SUBSCRIPTION_FREQUENCIES.map((f) => (
                    <SelectItem key={f.value} value={f.value}>
                      {f.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          </div>

          <div className="space-y-2">
            <Label>Bucket</Label>
            <Select value={bucket} onValueChange={setBucket}>
              <SelectTrigger>
                <SelectValue placeholder="Select bucket" />
              </SelectTrigger>
              <SelectContent>
                {buckets.map((b) => (
                  <SelectItem key={b.key} value={b.key}>
                    {b.emoji} {b.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="space-y-2">
            <Label>Category</Label>
            <Input
              placeholder="e.g., Software Subscriptions"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              list="sub-categories"
              required
            />
            <datalist id="sub-categories">
              {categories.map((c) => (
                <option key={c} value={c} />
              ))}
            </datalist>
          </div>

          <div className="space-y-2">
            <Label>Next Billing Date</Label>
            <Input
              type="date"
              value={nextBillingDate}
              onChange={(e) => setNextBillingDate(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Notes (optional)</Label>
            <Textarea
              placeholder="Any notes..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={loading}>
              {loading ? "Saving..." : "Add Subscription"}
            </Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
