"use client";

import { useState } from "react";
import { useFetch } from "@/lib/hooks";
import { BucketCard } from "@/components/dashboard/bucket-card";
import { MonthlyTrendChart } from "@/components/charts/monthly-trend";
import { AddIncomeModal } from "@/components/modals/add-income-modal";
import { AddExpenseModal } from "@/components/modals/add-expense-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { formatMXN, formatDate } from "@/lib/utils";
import { Plus, DollarSign, Receipt, AlertCircle, Shield } from "lucide-react";
import { motion } from "framer-motion";
import { BucketSummary, MonthlyTrend } from "@/types";

interface DashboardData {
  totalIncome: number;
  bucketSummaries: BucketSummary[];
  upcomingExpenses: Array<{
    id: string;
    description: string;
    amount: number;
    nextDueDate: string;
    bucket: string;
  }>;
  upcomingSubscriptions: Array<{
    id: string;
    name: string;
    amount: number;
    nextBillingDate: string;
    bucket: string;
  }>;
  monthlyTrends: MonthlyTrend[];
  reserveFund: {
    current: number;
    target: number;
    percentage: number;
  };
}

export default function Dashboard() {
  const { data, loading, refetch } = useFetch<DashboardData>("/api/dashboard");
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);

  if (loading || !data) {
    return (
      <div className="flex h-[60vh] items-center justify-center">
        <div className="text-muted-foreground">Loading...</div>
      </div>
    );
  }

  const upcoming = [
    ...data.upcomingExpenses.map((e) => ({
      id: e.id,
      name: e.description,
      amount: e.amount,
      date: e.nextDueDate,
      type: "expense" as const,
    })),
    ...data.upcomingSubscriptions.map((s) => ({
      id: s.id,
      name: s.name,
      amount: s.amount,
      date: s.nextBillingDate,
      type: "subscription" as const,
    })),
  ].sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());

  const reserveReached =
    data.reserveFund.target > 0 && data.reserveFund.current >= data.reserveFund.target;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground">
            {new Date().toLocaleDateString("en-US", {
              month: "long",
              year: "numeric",
            })}
          </p>
        </div>
        <div className="flex gap-2">
          <Button onClick={() => setIncomeOpen(true)} size="sm">
            <Plus className="mr-1 h-4 w-4" />
            <DollarSign className="mr-1 h-4 w-4" />
            Income
          </Button>
          <Button onClick={() => setExpenseOpen(true)} size="sm" variant="outline">
            <Plus className="mr-1 h-4 w-4" />
            <Receipt className="mr-1 h-4 w-4" />
            Expense
          </Button>
        </div>
      </div>

      {/* Total income */}
      <motion.div
        initial={{ opacity: 0, scale: 0.95 }}
        animate={{ opacity: 1, scale: 1 }}
      >
        <Card>
          <CardContent className="py-6 text-center">
            <p className="text-sm text-muted-foreground">Total Income This Month</p>
            <p className="mt-1 text-3xl font-bold tracking-tight">
              {formatMXN(data.totalIncome)}
            </p>
          </CardContent>
        </Card>
      </motion.div>

      {/* Reserve fund alert */}
      {reserveReached && (
        <div className="flex items-center gap-3 rounded-lg border border-green-500/50 bg-green-500/10 p-4">
          <Shield className="h-5 w-5 text-green-500" />
          <div>
            <p className="text-sm font-medium text-green-500">
              Reserve fund target reached!
            </p>
            <p className="text-xs text-muted-foreground">
              Consider redirecting the Reserve allocation to other buckets.
            </p>
          </div>
        </div>
      )}

      {/* Bucket cards */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {data.bucketSummaries.map((bucket) => (
          <BucketCard key={bucket.key} bucket={bucket} />
        ))}
      </div>

      {/* Bottom grid */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monthly trend chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium">Monthly Trends</CardTitle>
          </CardHeader>
          <CardContent>
            <MonthlyTrendChart data={data.monthlyTrends} />
          </CardContent>
        </Card>

        {/* Right column */}
        <div className="space-y-6">
          {/* Upcoming expenses */}
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-medium flex items-center gap-2">
                <AlertCircle className="h-4 w-4" />
                Upcoming (7 days)
              </CardTitle>
            </CardHeader>
            <CardContent>
              {upcoming.length === 0 ? (
                <p className="text-xs text-muted-foreground">No upcoming expenses</p>
              ) : (
                <div className="space-y-3">
                  {upcoming.slice(0, 5).map((item) => (
                    <div key={item.id} className="flex items-center justify-between">
                      <div>
                        <p className="text-sm">{item.name}</p>
                        <p className="text-xs text-muted-foreground">
                          {formatDate(item.date)}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className="text-sm font-mono">{formatMXN(item.amount)}</p>
                        <Badge variant="outline" className="text-[10px]">
                          {item.type}
                        </Badge>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Reserve fund progress */}
          {data.reserveFund.target > 0 && (
            <Card>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium flex items-center gap-2">
                  <Shield className="h-4 w-4" />
                  Reserve Fund
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="flex justify-between text-xs text-muted-foreground">
                  <span>{formatMXN(data.reserveFund.current)}</span>
                  <span>{formatMXN(data.reserveFund.target)}</span>
                </div>
                <Progress value={data.reserveFund.percentage} className="h-2" />
                <p className="text-center text-xs text-muted-foreground">
                  {data.reserveFund.percentage}% of emergency fund target
                </p>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Modals */}
      <AddIncomeModal
        open={incomeOpen}
        onOpenChange={setIncomeOpen}
        onSuccess={refetch}
      />
      <AddExpenseModal
        open={expenseOpen}
        onOpenChange={setExpenseOpen}
        onSuccess={refetch}
        bucketSummaries={data.bucketSummaries}
      />
    </div>
  );
}
