"use client";

import { useFetch } from "@/lib/hooks";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useCurrency } from "@/lib/currency-context";
import { BucketConfigType } from "@/types";
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
  PieChart,
  Pie,
  Cell,
} from "recharts";
import { format, parse } from "date-fns";
import { AnalyticsPageSkeleton } from "@/components/ui/page-skeletons";

interface AnalyticsData {
  trends: Array<{ month: string; income: number; expenses: number }>;
  categorySpending: Array<{ category: string; amount: number; bucket: string }>;
  bucketSpending: Array<{ bucket: string; amount: number }>;
  budgetAdherence: Array<{
    bucket: string;
    spent: number;
    allocated: number;
    percentage: number;
  }>;
  monthlySubCost: number;
}

export default function AnalyticsPage() {
  const { format: formatMXN } = useCurrency();
  const { data, loading } = useFetch<AnalyticsData>("/api/analytics?months=6");
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");

  const bucketMap = (buckets || []).reduce(
    (acc, b) => ({ ...acc, [b.key]: b }),
    {} as Record<string, BucketConfigType>
  );

  if (loading || !data) {
    return <AnalyticsPageSkeleton />;
  }

  const trendData = data.trends.map((d) => ({
    ...d,
    label: format(parse(d.month, "yyyy-MM", new Date()), "MMM yy"),
  }));

  const donutData = data.bucketSpending.map((d) => ({
    name: bucketMap[d.bucket]?.name || d.bucket,
    value: d.amount,
    color: bucketMap[d.bucket]?.color || "#888",
  }));

  const categoryData = data.categorySpending.slice(0, 10);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
        <p className="text-sm text-muted-foreground">
          Financial insights and trends
        </p>
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spending by bucket - donut */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Spending by Bucket (This Month)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {donutData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No spending data this month
              </p>
            ) : (
              <ResponsiveContainer width="100%" height={250} aria-label="Donut chart showing spending by bucket for the current month">
                <PieChart>
                  <Pie
                    data={donutData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={100}
                    paddingAngle={2}
                    dataKey="value"
                  >
                    {donutData.map((entry, i) => (
                      <Cell key={i} fill={entry.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    formatter={(value) => formatMXN(Number(value))}
                    contentStyle={{
                      backgroundColor: "hsl(var(--card))",
                      border: "1px solid hsl(var(--border))",
                      borderRadius: "8px",
                      color: "hsl(var(--foreground))",
                    }}
                  />
                  <Legend />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Spending by category - horizontal bars */}
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">
              Top Categories (This Month)
            </CardTitle>
          </CardHeader>
          <CardContent>
            {categoryData.length === 0 ? (
              <p className="py-8 text-center text-sm text-muted-foreground">
                No spending data this month
              </p>
            ) : (
              <div className="space-y-3">
                {categoryData.map((cat) => {
                  const maxAmount = categoryData[0]?.amount || 1;
                  const percent = (cat.amount / maxAmount) * 100;
                  const b = bucketMap[cat.bucket];
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-sm">
                        <span className="flex items-center gap-2">
                          <span
                            className="inline-block h-2 w-2 rounded-full"
                            style={{ backgroundColor: b?.color }}
                          />
                          {cat.category}
                        </span>
                        <span className="font-mono text-xs">
                          {formatMXN(cat.amount)}
                        </span>
                      </div>
                      <div className="h-2 w-full rounded-full bg-muted">
                        <div
                          className="h-full rounded-full transition-all"
                          style={{
                            width: `${percent}%`,
                            backgroundColor: b?.color || "#888",
                          }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Monthly comparison */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Monthly Comparison (Last 6 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ResponsiveContainer width="100%" height={300} aria-label="Bar chart comparing monthly income versus expenses over the last 6 months">
            <BarChart data={trendData} barGap={4}>
              <CartesianGrid strokeDasharray="3 3" className="stroke-border" />
              <XAxis
                dataKey="label"
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
              />
              <YAxis
                className="text-xs"
                tick={{ fill: "hsl(var(--muted-foreground))" }}
                tickFormatter={(v) => `$${(v / 1000).toFixed(0)}k`}
              />
              <Tooltip
                formatter={(value) => formatMXN(Number(value))}
                contentStyle={{
                  backgroundColor: "hsl(var(--card))",
                  border: "1px solid hsl(var(--border))",
                  borderRadius: "8px",
                  color: "hsl(var(--foreground))",
                }}
              />
              <Legend />
              <Bar dataKey="income" name="Income" fill="#10b981" radius={[4, 4, 0, 0]} />
              <Bar dataKey="expenses" name="Expenses" fill="#ef4444" radius={[4, 4, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </CardContent>
      </Card>

      {/* Budget adherence */}
      <Card>
        <CardHeader className="pb-2">
          <CardTitle className="text-sm font-medium">
            Budget Adherence (Last 3 Months)
          </CardTitle>
        </CardHeader>
        <CardContent>
          {data.budgetAdherence.length === 0 ? (
            <p className="py-4 text-center text-sm text-muted-foreground">
              No data available
            </p>
          ) : (
            <div className="space-y-4">
              {data.budgetAdherence.map((item) => {
                const b = bucketMap[item.bucket];
                const isOver = item.percentage > 100;
                return (
                  <div key={item.bucket} className="space-y-1">
                    <div className="flex items-center justify-between text-sm">
                      <span className="flex items-center gap-2">
                        {b?.emoji} {b?.name || item.bucket}
                      </span>
                      <span
                        className={`font-mono text-xs ${
                          isOver ? "text-red-500" : item.percentage > 75 ? "text-yellow-500" : "text-green-500"
                        }`}
                      >
                        {item.percentage}% {isOver ? "over budget" : item.percentage > 75 ? "caution" : "on track"}
                      </span>
                    </div>
                    <div className="flex gap-2 text-xs text-muted-foreground">
                      <span>Allocated: {formatMXN(item.allocated)}</span>
                      <span>Spent: {formatMXN(item.spent)}</span>
                    </div>
                    <div className="h-2 w-full rounded-full bg-muted">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{
                          width: `${Math.min(item.percentage, 100)}%`,
                          backgroundColor: isOver
                            ? "#ef4444"
                            : item.percentage > 75
                            ? "#f59e0b"
                            : "#10b981",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Monthly subscription cost */}
      <Card>
        <CardContent className="py-6 text-center">
          <p className="text-sm text-muted-foreground">
            Monthly Subscription Burden
          </p>
          <p className="mt-1 text-2xl font-bold">{formatMXN(data.monthlySubCost)}</p>
        </CardContent>
      </Card>
    </div>
  );
}
