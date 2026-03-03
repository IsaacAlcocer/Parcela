"use client";

import { Card, CardContent } from "@/components/ui/card";
import { useCurrency } from "@/lib/currency-context";
import { WeeklySummary } from "@/types";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

export function WeeklySummaryCard({ data }: { data: WeeklySummary }) {
  const { format: formatMXN } = useCurrency();
  const isUp = data.percentChange > 0;
  const isDown = data.percentChange < 0;

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-xs text-muted-foreground">This week</p>
            <p className="text-lg font-bold">{formatMXN(data.thisWeekTotal)}</p>
          </div>
          <div className="text-right">
            <div className="flex items-center gap-1 justify-end">
              {isUp ? (
                <TrendingUp className="h-4 w-4 text-red-500" />
              ) : isDown ? (
                <TrendingDown className="h-4 w-4 text-green-500" />
              ) : (
                <Minus className="h-4 w-4 text-muted-foreground" />
              )}
              <span
                className={`text-sm font-medium ${
                  isUp ? "text-red-500" : isDown ? "text-green-500" : "text-muted-foreground"
                }`}
              >
                {isUp ? "+" : ""}
                {data.percentChange}%
              </span>
            </div>
            <p className="text-[10px] text-muted-foreground">
              vs last week ({formatMXN(data.lastWeekTotal)})
            </p>
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
