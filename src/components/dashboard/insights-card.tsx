"use client";

import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { useCurrency } from "@/lib/currency-context";
import { InsightsData } from "@/types";
import { Lightbulb, TrendingUp, CreditCard, Calendar, Target } from "lucide-react";
import { cn } from "@/lib/utils";

type Tab = "anomalies" | "projections" | "subscriptions";

function explainAnomaly(
  category: string, current: number, avg: number, pctIncrease: number, fmt: (n: number) => string
): string {
  const diff = current - avg;
  if (pctIncrease > 100) {
    return `You spent ${fmt(diff)} more on ${category} than your usual ${fmt(avg)}/month — that's more than double your average. Worth checking if this was a one-time thing.`;
  }
  if (pctIncrease > 50) {
    return `${category} spending is up ${fmt(diff)} over your 3-month average of ${fmt(avg)}/month. If this repeats, it adds ${fmt(diff * 12)}/year.`;
  }
  return `${category} is running ${pctIncrease}% above your usual ${fmt(avg)}/month. Not alarming yet, but worth watching.`;
}

function explainProjection(
  name: string, current: number, target: number, monthsToTarget: number | null, avgSavings: number, fmt: (n: number) => string
): string {
  const remaining = target - current;
  if (monthsToTarget === 0) return `You've reached your ${name} goal! Consider reallocating this budget to other priorities.`;
  if (monthsToTarget !== null && monthsToTarget <= 3) {
    return `Almost there — just ${monthsToTarget} more month${monthsToTarget > 1 ? "s" : ""} until you hit ${fmt(target)}. You're saving about ${fmt(avgSavings)}/month toward this.`;
  }
  if (monthsToTarget !== null) {
    const speedUp = Math.round(remaining / 6 - avgSavings);
    return `At ${fmt(avgSavings)}/month, you'll reach ${fmt(target)} in ~${monthsToTarget} months.${speedUp > 0 ? ` Adding ${fmt(speedUp)}/month would cut that to 6.` : ""}`;
  }
  return `You have ${fmt(current)} saved toward ${fmt(target)}, but there's no contribution data yet to project a timeline.`;
}

export function InsightsCard({ data }: { data: InsightsData }) {
  const { format: formatMXN } = useCurrency();
  const [tab, setTab] = useState<Tab>("anomalies");

  const tabs: { key: Tab; label: string; count?: number }[] = [
    { key: "anomalies", label: "Spending", count: data.anomalies.length },
    { key: "projections", label: "Goals", count: data.fundProjections.length },
    { key: "subscriptions", label: "Subs" },
  ];

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <Lightbulb className="h-4 w-4" />
          Insights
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

        {/* Anomalies — with plain language explanations */}
        {tab === "anomalies" && (
          <div className="space-y-3">
            {data.anomalies.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Your spending is in line with your 3-month averages. Nothing unusual this month.
              </p>
            ) : (
              data.anomalies.slice(0, 5).map((a) => (
                <div key={a.category} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <TrendingUp className="h-3.5 w-3.5 text-red-500" />
                      <span className="text-xs font-medium">{a.category}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-numbers">{formatMXN(a.currentSpend)}</span>
                      <Badge variant="destructive" className="text-[10px]">
                        +{a.percentIncrease}%
                      </Badge>
                    </div>
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {explainAnomaly(a.category, a.currentSpend, a.avgSpend, a.percentIncrease, formatMXN)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Fund Projections — with plain language */}
        {tab === "projections" && (
          <div className="space-y-3">
            {data.fundProjections.length === 0 ? (
              <p className="text-xs text-muted-foreground py-2">
                Set a savings goal on any bucket in Settings to see projections here.
              </p>
            ) : (
              data.fundProjections.map((f) => (
                <div key={f.bucketKey} className="rounded-lg border p-3 space-y-2">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Target className="h-3.5 w-3.5 text-blue-500" />
                      <span className="text-xs font-medium">{f.emoji} {f.name}</span>
                    </div>
                    {f.monthsToTarget === 0 ? (
                      <Badge className="text-[10px] bg-green-500">Reached!</Badge>
                    ) : f.monthsToTarget !== null ? (
                      <span className="text-xs font-numbers font-medium">~{f.monthsToTarget} mo</span>
                    ) : null}
                  </div>
                  <p className="text-[11px] text-muted-foreground leading-relaxed">
                    {explainProjection(f.name, f.current, f.target, f.monthsToTarget, f.avgMonthlySavings, formatMXN)}
                  </p>
                </div>
              ))
            )}
          </div>
        )}

        {/* Subscription Impact — with context */}
        {tab === "subscriptions" && (
          <div className="space-y-3">
            <div className="rounded-lg border p-3 space-y-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-muted-foreground" />
                  <span className="text-xs font-medium">Annual subscription cost</span>
                </div>
                <Badge
                  variant={data.subscriptionImpact.percentOfIncome > 15 ? "destructive" : "outline"}
                  className="text-xs"
                >
                  {data.subscriptionImpact.percentOfIncome}% of income
                </Badge>
              </div>
              <p className="text-lg font-bold font-numbers">{formatMXN(data.subscriptionImpact.annualCost)}</p>
              <p className="text-[11px] text-muted-foreground leading-relaxed">
                {data.subscriptionImpact.percentOfIncome > 15
                  ? `Your subscriptions take ${data.subscriptionImpact.percentOfIncome}% of your income — that's above the recommended 10-15%. Review active subscriptions to find savings.`
                  : data.subscriptionImpact.percentOfIncome > 10
                  ? `Subscriptions account for ${data.subscriptionImpact.percentOfIncome}% of your income. You're within range, but a quarterly review helps catch services you've stopped using.`
                  : `At ${data.subscriptionImpact.percentOfIncome}% of income, your subscription spending is well-managed.`
                }
              </p>
            </div>
          </div>
        )}

        {/* Seasonal Context (Mexico-specific) */}
        {data.seasonalContext ? (
          <div className="rounded-lg border bg-gradient-to-br from-amber-500/5 to-orange-500/10 p-3 space-y-2">
            <div className="flex items-center gap-2">
              <span className="text-lg" role="img" aria-label={data.seasonalContext.currentSeason}>
                {data.seasonalContext.emoji}
              </span>
              <div>
                <p className="text-xs font-semibold">{data.seasonalContext.currentSeason}</p>
                {data.seasonalContext.upcomingEvent && (
                  <p className="text-[10px] text-muted-foreground flex items-center gap-1">
                    <Calendar className="h-2.5 w-2.5" />
                    Coming up: {data.seasonalContext.upcomingEvent}
                  </p>
                )}
              </div>
            </div>
            <p className="text-xs text-foreground/80 leading-relaxed">
              {data.seasonalContext.suggestion}
            </p>
            <div className="rounded-md bg-background/60 px-2.5 py-1.5">
              <p className="text-[10px] font-medium text-muted-foreground uppercase tracking-wide mb-0.5">
                Seasonal tip
              </p>
              <p className="text-xs text-foreground/70 leading-relaxed">
                {data.seasonalContext.budgetTip}
              </p>
            </div>
          </div>
        ) : data.seasonalSuggestion ? (
          <div className="flex items-start gap-2 rounded-lg bg-blue-500/10 p-2">
            <Calendar className="mt-0.5 h-3.5 w-3.5 text-blue-500 shrink-0" />
            <p className="text-xs text-blue-500">{data.seasonalSuggestion}</p>
          </div>
        ) : null}
      </CardContent>
    </Card>
  );
}
