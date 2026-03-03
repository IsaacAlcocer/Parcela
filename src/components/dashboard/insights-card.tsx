"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/lib/currency-context";
import { InsightsData } from "@/types";
import { Lightbulb, TrendingUp, CreditCard, Calendar } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "anomalies" | "projections" | "subscriptions";

export function InsightsCard({ data }: { data: InsightsData }) {
  const { format: formatMXN } = useCurrency();
  const [tab, setTab] = useState<Tab>("anomalies");

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "anomalies", label: "Anomalies", count: data.anomalies.length },
    { key: "projections", label: "Goals", count: data.fundProjections.length },
    { key: "subscriptions", label: "Subs" },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Lightbulb className="h-4 w-4" />
          Smart Insights
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {/* Tab bar */}
        <div className="flex gap-1">
          {tabs.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={cn(
                "rounded-full px-3 py-1 text-xs font-medium transition-colors",
                tab === t.key
                  ? "bg-primary text-primary-foreground"
                  : "bg-muted text-muted-foreground hover:text-foreground"
              )}
            >
              {t.label}
              {t.count !== undefined && t.count > 0 && (
                <span className="ml-1">({t.count})</span>
              )}
            </button>
          ))}
        </div>

        {/* Anomalies */}
        {tab === "anomalies" && (
          <div className="space-y-2">
            {data.anomalies.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                No spending anomalies detected this month.
              </p>
            ) : (
              data.anomalies.slice(0, 5).map((a) => (
                <div
                  key={a.category}
                  className="flex items-center justify-between rounded-lg border p-2"
                >
                  <div className="flex items-center gap-2">
                    <TrendingUp className="h-3.5 w-3.5 text-red-500" />
                    <div>
                      <p className="text-xs font-medium">{a.category}</p>
                      <p className="text-[10px] text-muted-foreground">
                        avg {formatMXN(a.avgSpend)}/mo
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs font-mono">{formatMXN(a.currentSpend)}</p>
                    <Badge variant="destructive" className="text-[10px]">
                      +{a.percentIncrease}%
                    </Badge>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Fund Projections */}
        {tab === "projections" && (
          <div className="space-y-2">
            {data.fundProjections.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Set a goal on a bucket to see projections.
              </p>
            ) : (
              data.fundProjections.map((f) => (
                <div
                  key={f.bucketKey}
                  className="flex items-center justify-between rounded-lg border p-2"
                >
                  <div>
                    <p className="text-xs font-medium">
                      {f.emoji} {f.name}
                    </p>
                    <p className="text-[10px] text-muted-foreground">
                      {formatMXN(f.current)} / {formatMXN(f.target)}
                    </p>
                  </div>
                  <div className="text-right">
                    {f.monthsToTarget === 0 ? (
                      <Badge className="text-[10px] bg-green-500">Reached!</Badge>
                    ) : f.monthsToTarget !== null ? (
                      <p className="text-xs font-medium">
                        ~{f.monthsToTarget} mo
                      </p>
                    ) : (
                      <p className="text-[10px] text-muted-foreground">No data</p>
                    )}
                    <p className="text-[10px] text-muted-foreground">
                      {formatMXN(f.avgMonthlySavings)}/mo avg
                    </p>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* Subscription Impact */}
        {tab === "subscriptions" && (
          <div className="space-y-3">
            <div className="flex items-center justify-between rounded-lg border p-3">
              <div className="flex items-center gap-2">
                <CreditCard className="h-4 w-4 text-muted-foreground" />
                <div>
                  <p className="text-xs font-medium">Annual subscription cost</p>
                  <p className="text-lg font-bold">{formatMXN(data.subscriptionImpact.annualCost)}</p>
                </div>
              </div>
              <Badge
                variant={data.subscriptionImpact.percentOfIncome > 15 ? "destructive" : "outline"}
                className="text-xs"
              >
                {data.subscriptionImpact.percentOfIncome}% of income
              </Badge>
            </div>
          </div>
        )}

        {/* Seasonal Suggestion */}
        {data.seasonalSuggestion && (
          <div className="flex items-start gap-2 rounded-lg bg-blue-500/10 p-2">
            <Calendar className="mt-0.5 h-3.5 w-3.5 text-blue-500 shrink-0" />
            <p className="text-xs text-blue-500">{data.seasonalSuggestion}</p>
          </div>
        )}
      </CardContent>
    </Card>
  );
}
