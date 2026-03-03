"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { getBucketStatus } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { BucketSummary } from "@/types";
import { motion } from "framer-motion";

export function BucketCard({ bucket, dayProgress }: { bucket: BucketSummary; dayProgress?: number }) {
  const { format: formatMXN } = useCurrency();
  const totalCommitted = bucket.spent + (bucket.subscriptionCost || 0);
  const status = getBucketStatus(totalCommitted, bucket.allocated);
  const progress = bucket.allocated > 0 ? (totalCommitted / bucket.allocated) * 100 : 0;

  const statusColors = {
    healthy: "bg-green-500",
    warning: "bg-yellow-500",
    danger: "bg-red-500",
  };

  const statusLabels = {
    healthy: "On track",
    warning: "Caution",
    danger: "Over budget",
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
    >
      <Card className="relative overflow-hidden">
        <div
          className="absolute left-0 top-0 h-full w-1"
          style={{ backgroundColor: bucket.color }}
        />
        <CardContent className="p-4 pl-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <span className="text-lg">{bucket.emoji}</span>
              <span className="text-sm font-medium">{bucket.name}</span>
            </div>
            <span className="text-xs text-muted-foreground">
              {bucket.percentage}%
            </span>
          </div>

          <div className="mt-3 space-y-1">
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Allocated</span>
              <span className="font-numbers">{formatMXN(bucket.allocated)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Spent</span>
              <span className="font-numbers">{formatMXN(bucket.spent)}</span>
            </div>
            {bucket.subscriptionCost > 0 && (
              <div className="flex justify-between text-xs text-muted-foreground">
                <span>Subs/mo</span>
                <span className="font-numbers">{formatMXN(bucket.subscriptionCost)}</span>
              </div>
            )}
            <div className="flex justify-between text-sm font-medium pt-1 border-t border-border">
              <span className="flex items-center gap-1.5">
                Remaining
                <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusColors[status]}`} />
              </span>
              <span
                className={
                  status === "danger"
                    ? "text-red-500"
                    : status === "warning"
                    ? "text-yellow-500"
                    : "text-green-500"
                }
              >
                {formatMXN(bucket.remaining)}
              </span>
            </div>
          </div>

          <div className="mt-3 space-y-1">
            <div className="relative">
              <Progress
                value={Math.min(progress, 100)}
                className="h-1.5"
                style={
                  {
                    "--progress-background": statusColors[status],
                  } as React.CSSProperties
                }
              />
              {dayProgress !== undefined && dayProgress > 0 && (
                <div
                  className="absolute top-0 h-full w-px bg-foreground/30"
                  style={{ left: `${Math.min(dayProgress, 100)}%` }}
                  title={`${dayProgress}% of month elapsed`}
                />
              )}
            </div>
            <p className="text-[10px] text-muted-foreground text-right">
              {statusLabels[status]}
            </p>
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
