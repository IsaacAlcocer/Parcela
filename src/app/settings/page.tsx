"use client";

import { useState, useEffect } from "react";
import { useFetch } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Separator } from "@/components/ui/separator";
import { formatMXN } from "@/lib/utils";
import { BucketConfigType } from "@/types";
import { Download, Upload, Save, AlertCircle } from "lucide-react";
import { toast } from "sonner";

export default function SettingsPage() {
  const { data: buckets, refetch } = useFetch<BucketConfigType[]>("/api/buckets");
  const [editedBuckets, setEditedBuckets] = useState<BucketConfigType[]>([]);
  const [saving, setSaving] = useState(false);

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
              className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end"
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
              {bucket.key === "RESERVE" && (
                <div className="space-y-1">
                  <Label className="text-xs">Target Amount</Label>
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
              )}
            </div>
          ))}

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
    </div>
  );
}
