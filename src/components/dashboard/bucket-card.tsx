"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { formatMXN, getBucketStatus } from "@/lib/utils";
import { BucketSummary } from "@/types";
import { motion } from "framer-motion";

export function BucketCard({ bucket }: { bucket: BucketSummary }) {
  const status = getBucketStatus(bucket.spent, bucket.allocated);
  const progress = bucket.allocated > 0 ? (bucket.spent / bucket.allocated) * 100 : 0;

  const statusColors = {
    healthy: "bg-green-500",
    warning: "bg-yellow-500",
    danger: "bg-red-500",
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
              <span>{formatMXN(bucket.allocated)}</span>
            </div>
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>Spent</span>
              <span>{formatMXN(bucket.spent)}</span>
            </div>
            <div className="flex justify-between text-sm font-medium">
              <span>Remaining</span>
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

          <div className="mt-3">
            <Progress
              value={Math.min(progress, 100)}
              className="h-1.5"
              style={
                {
                  "--progress-background": statusColors[status],
                } as React.CSSProperties
              }
            />
          </div>
        </CardContent>
      </Card>
    </motion.div>
  );
}
