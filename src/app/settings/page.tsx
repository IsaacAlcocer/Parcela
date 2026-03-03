"use client";

import { useState, useEffect } from "react";
import { useFetch } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { BucketConfigType } from "@/types";
import { generateBucketKey } from "@/lib/profiles";
import { useCurrency } from "@/lib/currency-context";
import { Switch } from "@/components/ui/switch";
import { Download, Upload, Save, AlertCircle, Trash2, Plus, FileSpreadsheet, Eye, Lightbulb, Accessibility } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: buckets, refetch } = useFetch<BucketConfigType[]>("/api/buckets");
  const [editedBuckets, setEditedBuckets] = useState<BucketConfigType[]>([]);
  const [saving, setSaving] = useState(false);

  // New bucket form
  const [showNewBucket, setShowNewBucket] = useState(false);
  const [newBucket, setNewBucket] = useState({
    name: "",
    emoji: "📦",
    percentage: 0,
    color: "#6366f1",
    targetAmount: 0,
  });
  const [addingBucket, setAddingBucket] = useState(false);

  // Currency
  const { currency, setCurrency } = useCurrency();

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<BucketConfigType | null>(null);
  const [deleting, setDeleting] = useState(false);

  // Preferences
  const { data: appSettings } = useFetch<Record<string, string>>("/api/settings");
  const [showInsights, setShowInsights] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(false);
  const [highContrast, setHighContrast] = useState(false);

  useEffect(() => {
    if (appSettings) {
      setShowInsights(appSettings.showInsights !== "false");
      setReducedMotion(appSettings.reducedMotion === "true");
      setHighContrast(appSettings.highContrast === "true");
    }
  }, [appSettings]);

  async function updateSetting(key: string, value: string) {
    try {
      await fetch("/api/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key, value }),
      });
    } catch {
      toast.error("Failed to save setting");
    }
  }

  function handleToggleInsights(checked: boolean) {
    setShowInsights(checked);
    updateSetting("showInsights", String(checked));
    toast.success(checked ? "Insights enabled" : "Insights hidden — just the numbers now");
  }

  function handleToggleReducedMotion(checked: boolean) {
    setReducedMotion(checked);
    updateSetting("reducedMotion", String(checked));
    if (checked) {
      document.documentElement.classList.add("reduce-motion");
    } else {
      document.documentElement.classList.remove("reduce-motion");
    }
    toast.success(checked ? "Reduced motion enabled" : "Animations restored");
  }

  function handleToggleHighContrast(checked: boolean) {
    setHighContrast(checked);
    updateSetting("highContrast", String(checked));
    if (checked) {
      document.documentElement.classList.add("high-contrast");
    } else {
      document.documentElement.classList.remove("high-contrast");
    }
    toast.success(checked ? "High contrast enabled" : "Standard contrast restored");
  }

  useEffect(() => {
    if (buckets) setEditedBuckets([...buckets]);
  }, [buckets]);

  const totalPercentage = editedBuckets.reduce((sum, b) => sum + b.percentage, 0);
  const isValid = Math.abs(totalPercentage - 100) < 0.01;

  function updateBucket(index: number, field: keyof BucketConfigType, value: string | number) {
    const updated = [...editedBuckets];
    (updated[index] as unknown as Record<string, unknown>)[field] = value;
    setEditedBuckets(updated);
  }

  async function handleSave() {
    if (!isValid) {
      toast.error("Percentages must sum to 100%");
      return;
    }
    setSaving(true);
    try {
      const res = await fetch("/api/buckets", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ buckets: editedBuckets }),
      });
      if (!res.ok) throw new Error();
      toast.success("Settings saved");
      refetch();
    } catch {
      toast.error("Failed to save settings");
    } finally {
      setSaving(false);
    }
  }

  async function handleAddBucket() {
    if (!newBucket.name.trim()) {
      toast.error("Bucket name is required");
      return;
    }
    setAddingBucket(true);
    try {
      const key = generateBucketKey(newBucket.name);
      const res = await fetch("/api/buckets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          name: newBucket.name,
          key,
          percentage: newBucket.percentage,
          color: newBucket.color,
          emoji: newBucket.emoji,
          targetAmount: newBucket.targetAmount || null,
        }),
      });
      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Failed to create bucket");
      }
      toast.success(`Bucket "${newBucket.name}" created`);
      setShowNewBucket(false);
      setNewBucket({ name: "", emoji: "📦", percentage: 0, color: "#6366f1", targetAmount: 0 });
      refetch();
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Failed to create bucket");
    } finally {
      setAddingBucket(false);
    }
  }

  async function handleDeleteBucket() {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      const res = await fetch(`/api/buckets?id=${deleteTarget.id}&force=true`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error();
      toast.success(`Bucket "${deleteTarget.name}" deleted`);
      setDeleteTarget(null);
      refetch();
    } catch {
      toast.error("Failed to delete bucket");
    } finally {
      setDeleting(false);
    }
  }

  async function handleExportCSV() {
    try {
      const res = await fetch("/api/settings/export?format=csv");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `parcela-expenses-${new Date().toISOString().split("T")[0]}.csv`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("CSV exported");
    } catch {
      toast.error("Failed to export CSV");
    }
  }

  async function handleExport() {
    try {
      const res = await fetch("/api/settings/export");
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `parcela-backup-${new Date().toISOString().split("T")[0]}.json`;
      a.click();
      URL.revokeObjectURL(url);
      toast.success("Data exported");
    } catch {
      toast.error("Failed to export data");
    }
  }

  async function handleImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!confirm("This will replace ALL existing data. Are you sure?")) return;

    try {
      const text = await file.text();
      const data = JSON.parse(text);
      const res = await fetch("/api/settings/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      toast.success("Data imported successfully");
      refetch();
    } catch {
      toast.error("Failed to import data");
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-sm text-muted-foreground">
          Configure your bucket allocations and preferences
        </p>
      </div>

      {/* Bucket configuration */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Bucket Configuration</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {editedBuckets.map((bucket, index) => (
            <div
              key={bucket.id}
              className="grid grid-cols-1 gap-3 sm:grid-cols-6 items-end"
            >
              <div className="space-y-1 sm:col-span-2">
                <Label className="text-xs">Name</Label>
                <div className="flex gap-2">
                  <Input
                    value={bucket.emoji}
                    onChange={(e) => updateBucket(index, "emoji", e.target.value)}
                    className="w-12 text-center"
                  />
                  <Input
                    value={bucket.name}
                    onChange={(e) => updateBucket(index, "name", e.target.value)}
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Percentage</Label>
                <div className="flex items-center gap-1">
                  <Input
                    type="number"
                    min="0"
                    max="100"
                    step="1"
                    value={bucket.percentage}
                    onChange={(e) =>
                      updateBucket(index, "percentage", parseFloat(e.target.value) || 0)
                    }
                  />
                  <span className="text-sm text-muted-foreground">%</span>
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Color</Label>
                <div className="flex gap-2">
                  <input
                    type="color"
                    value={bucket.color}
                    onChange={(e) => updateBucket(index, "color", e.target.value)}
                    className="h-9 w-9 cursor-pointer rounded border border-input bg-transparent"
                  />
                  <Input
                    value={bucket.color}
                    onChange={(e) => updateBucket(index, "color", e.target.value)}
                    className="font-mono text-xs"
                  />
                </div>
              </div>
              <div className="space-y-1">
                <Label className="text-xs">Goal Amount</Label>
                <Input
                  type="number"
                  min="0"
                  step="1000"
                  value={bucket.targetAmount || ""}
                  onChange={(e) =>
                    updateBucket(
                      index,
                      "targetAmount",
                      parseFloat(e.target.value) || 0
                    )
                  }
                  placeholder="0"
                />
              </div>
              <div className="flex items-end">
                <Button
                  variant="ghost"
                  size="icon"
                  className="text-muted-foreground hover:text-red-500"
                  onClick={() => setDeleteTarget(bucket)}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            </div>
          ))}

          {/* Add bucket form */}
          {showNewBucket ? (
            <div className="rounded-lg border border-dashed p-4 space-y-3">
              <p className="text-sm font-medium">New Bucket</p>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end">
                <div className="space-y-1 sm:col-span-2">
                  <Label className="text-xs">Name</Label>
                  <div className="flex gap-2">
                    <Input
                      value={newBucket.emoji}
                      onChange={(e) => setNewBucket({ ...newBucket, emoji: e.target.value })}
                      className="w-12 text-center"
                    />
                    <Input
                      value={newBucket.name}
                      onChange={(e) => setNewBucket({ ...newBucket, name: e.target.value })}
                      placeholder="Bucket name"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Percentage</Label>
                  <div className="flex items-center gap-1">
                    <Input
                      type="number"
                      min="0"
                      max="100"
                      value={newBucket.percentage}
                      onChange={(e) =>
                        setNewBucket({ ...newBucket, percentage: parseFloat(e.target.value) || 0 })
                      }
                    />
                    <span className="text-sm text-muted-foreground">%</span>
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Color</Label>
                  <div className="flex gap-2">
                    <input
                      type="color"
                      value={newBucket.color}
                      onChange={(e) => setNewBucket({ ...newBucket, color: e.target.value })}
                      className="h-9 w-9 cursor-pointer rounded border border-input bg-transparent"
                    />
                  </div>
                </div>
                <div className="space-y-1">
                  <Label className="text-xs">Goal</Label>
                  <Input
                    type="number"
                    min="0"
                    step="1000"
                    value={newBucket.targetAmount || ""}
                    onChange={(e) =>
                      setNewBucket({ ...newBucket, targetAmount: parseFloat(e.target.value) || 0 })
                    }
                    placeholder="0"
                  />
                </div>
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={handleAddBucket} disabled={addingBucket}>
                  {addingBucket ? "Adding..." : "Add Bucket"}
                </Button>
                <Button size="sm" variant="outline" onClick={() => setShowNewBucket(false)}>
                  Cancel
                </Button>
              </div>
            </div>
          ) : (
            <Button
              variant="outline"
              size="sm"
              className="w-full border-dashed"
              onClick={() => setShowNewBucket(true)}
            >
              <Plus className="mr-1 h-4 w-4" />
              Add Bucket
            </Button>
          )}

          <Separator />

          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span
                className={`text-sm font-medium ${
                  isValid ? "text-green-500" : "text-red-500"
                }`}
              >
                Total: {totalPercentage}%
              </span>
              {!isValid && (
                <span className="flex items-center gap-1 text-xs text-red-500">
                  <AlertCircle className="h-3 w-3" />
                  Must equal 100%
                </span>
              )}
            </div>
            <Button onClick={handleSave} disabled={!isValid || saving} size="sm">
              <Save className="mr-1 h-4 w-4" />
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Currency */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Currency</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex items-center gap-3">
            <Label className="text-sm">Display currency</Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger className="w-32">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="MXN">MXN ($)</SelectItem>
                <SelectItem value="USD">USD ($)</SelectItem>
                <SelectItem value="EUR">EUR (&euro;)</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <p className="mt-2 text-xs text-muted-foreground">
            Changes how amounts are formatted across the app.
          </p>
        </CardContent>
      </Card>

      {/* Personalization */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Lightbulb className="h-4 w-4" />
            Intelligence Level
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-sm">Show insights and suggestions</Label>
              <p className="text-xs text-muted-foreground">
                Anomaly detection, spending projections, seasonal tips, and predictive nudges.
              </p>
            </div>
            <Switch checked={showInsights} onCheckedChange={handleToggleInsights} />
          </div>
          <p className="text-xs text-muted-foreground border-t pt-3">
            {showInsights
              ? "You'll see spending analysis, goal projections, and contextual suggestions on your dashboard."
              : "Just the numbers. No insights, no suggestions — clean and simple."}
          </p>
        </CardContent>
      </Card>

      {/* Accessibility */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base flex items-center gap-2">
            <Accessibility className="h-4 w-4" />
            Accessibility
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-sm">Reduced motion</Label>
              <p className="text-xs text-muted-foreground">
                Minimize animations and transitions throughout the app.
              </p>
            </div>
            <Switch checked={reducedMotion} onCheckedChange={handleToggleReducedMotion} />
          </div>
          <Separator />
          <div className="flex items-center justify-between">
            <div className="space-y-0.5">
              <Label className="text-sm">High contrast</Label>
              <p className="text-xs text-muted-foreground">
                Increase text contrast and border visibility for better readability.
              </p>
            </div>
            <Switch checked={highContrast} onCheckedChange={handleToggleHighContrast} />
          </div>
          <p className="text-xs text-muted-foreground border-t pt-3 flex items-center gap-1.5">
            <Eye className="h-3 w-3" />
            Parcela is designed to work with screen readers and keyboard navigation.
          </p>
        </CardContent>
      </Card>

      {/* Data management */}
      <Card>
        <CardHeader>
          <CardTitle className="text-base">Data Management</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Button onClick={handleExport} variant="outline" size="sm">
              <Download className="mr-1 h-4 w-4" />
              Export Data (JSON)
            </Button>
            <Button onClick={handleExportCSV} variant="outline" size="sm">
              <FileSpreadsheet className="mr-1 h-4 w-4" />
              Export Expenses (CSV)
            </Button>
            <div>
              <input
                type="file"
                accept=".json"
                onChange={handleImport}
                className="hidden"
                id="import-file"
              />
              <Button
                variant="outline"
                size="sm"
                onClick={() => document.getElementById("import-file")?.click()}
              >
                <Upload className="mr-1 h-4 w-4" />
                Import Data (JSON)
              </Button>
            </div>
          </div>
          <p className="text-xs text-muted-foreground">
            Export creates a full backup of all your data. Import replaces all
            existing data with the imported file.
          </p>
        </CardContent>
      </Card>

      {/* Delete confirmation dialog */}
      <ConfirmDialog
        open={!!deleteTarget}
        onOpenChange={(open) => !open && setDeleteTarget(null)}
        title={`Delete "${deleteTarget?.name}" bucket?`}
        description="This will remove the bucket and its categories. Existing expenses and allocations for this bucket won't be deleted but will no longer be associated with a bucket."
        confirmLabel={deleting ? "Deleting..." : "Delete"}
        onConfirm={handleDeleteBucket}
        destructive
      />
    </div>
  );
}
