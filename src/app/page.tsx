"use client";

import { useState } from "react";
import { useFetch } from "@/lib/hooks";
import { BucketCard } from "@/components/dashboard/bucket-card";
import { StreakCard } from "@/components/dashboard/streak-card";
import { WeeklySummaryCard } from "@/components/dashboard/weekly-summary-card";
import { InsightsCard } from "@/components/dashboard/insights-card";
import { TemplateQuickAdd } from "@/components/dashboard/template-quick-add";
import { NLInputBar } from "@/components/dashboard/nl-input-bar";
import { RolloverPrompt } from "@/components/dashboard/rollover-prompt";
import { ProfileTipsCard } from "@/components/dashboard/profile-tips-card";
import { MonthlyTrendChart } from "@/components/charts/monthly-trend";
import { AddIncomeModal } from "@/components/modals/add-income-modal";
import { AddExpenseModal, ExpensePrefill } from "@/components/modals/add-expense-modal";
import { OnboardingWrapper } from "@/components/onboarding/onboarding-wrapper";
import { CommandPalette } from "@/components/command-palette";
import { QuickAddFab } from "@/components/quick-add-fab";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { DashboardSkeleton } from "@/components/ui/page-skeletons";
import { formatDate } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { PROFILE_TEMPLATES } from "@/lib/profiles";
import { Plus, DollarSign, Receipt, AlertCircle, AlertTriangle, Shield, TrendingUp, TrendingDown, Wallet, Banknote } from "lucide-react";
import { motion } from "framer-motion";
import { BucketSummary, MonthlyTrend, InsightsData, WeeklySummary, BucketConfigType } from "@/types";

interface FundProgress {
  bucketKey: string;
  name: string;
  emoji: string;
  color: string;
  current: number;
  target: number;
  percentage: number;
}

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
  fundProgress: FundProgress[];
  reserveFund: {
    current: number;
    target: number;
    percentage: number;
  };
  weeklySummary: WeeklySummary;
  unallocatedBalance: number;
}

export default function Dashboard() {
  const { data, loading, refetch } = useFetch<DashboardData>("/api/dashboard");
  const { data: streakData } = useFetch<{ dates: string[] }>("/api/streak");
  const { data: insightsData } = useFetch<InsightsData>("/api/insights");
  const { data: onboardingData } = useFetch<{ complete: boolean; profile: string | null }>("/api/onboarding");
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");
  const { format: formatMXN } = useCurrency();
  const [incomeOpen, setIncomeOpen] = useState(false);
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expensePrefill, setExpensePrefill] = useState<ExpensePrefill | null>(null);

  if (loading || !data) {
    return <DashboardSkeleton />;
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

  const fundsReached = (data.fundProgress || []).filter(
    (f) => f.target > 0 && f.current >= f.target
  );

  const totalSpent = data.bucketSummaries.reduce((sum, b) => sum + b.spent, 0);
  const totalRemaining = data.bucketSummaries.reduce((sum, b) => sum + b.remaining, 0);

  // Budget pulse alerts — buckets at >=75% usage
  const warningBuckets = data.bucketSummaries.filter((b) => {
    if (b.allocated <= 0) return false;
    const used = (b.spent + (b.subscriptionCost || 0)) / b.allocated;
    return used >= 0.75;
  });

  // Day progress for bucket velocity
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayProgress = Math.round((now.getDate() / daysInMonth) * 100);

  // Rollover: show last 3 days of month
  const showRollover = now.getDate() >= daysInMonth - 2;

  // Profile tips
  const selectedProfile = onboardingData?.profile
    ? PROFILE_TEMPLATES.find((p) => p.id === onboardingData.profile)
    : null;

  function openExpenseWithPrefill(prefill: ExpensePrefill) {
    setExpensePrefill(prefill);
    setExpenseOpen(true);
  }

  return (
    <OnboardingWrapper onAddIncome={() => setIncomeOpen(true)}>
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

        {/* NL Input Bar */}
        {buckets && buckets.length > 0 && (
          <NLInputBar
            buckets={buckets}
            onSubmit={openExpenseWithPrefill}
          />
        )}

        {/* Template Quick Add */}
        <TemplateQuickAdd onSelect={openExpenseWithPrefill} />

        {/* Spending Velocity Banner */}
        {insightsData && insightsData.velocity.status === "ahead" && (
          <div className="flex items-center gap-3 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-3">
            <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />
            <p className="text-xs text-yellow-500">
              You&apos;ve used {insightsData.velocity.budgetUsedPercent}% of your budget with only {insightsData.velocity.monthElapsedPercent}% of the month elapsed. Consider slowing down spending.
            </p>
          </div>
        )}

        {/* Key Metrics - 4 cards */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0 }}
          >
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-500/10">
                    <TrendingUp className="h-5 w-5 text-green-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Income</p>
                    <p className="text-lg font-bold tracking-tight">{formatMXN(data.totalIncome)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.05 }}
          >
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-500/10">
                    <TrendingDown className="h-5 w-5 text-red-500" />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Spent</p>
                    <p className="text-lg font-bold tracking-tight">{formatMXN(totalSpent)}</p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.1 }}
          >
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${totalRemaining >= 0 ? "bg-blue-500/10" : "bg-red-500/10"}`}>
                    <Wallet className={`h-5 w-5 ${totalRemaining >= 0 ? "text-blue-500" : "text-red-500"}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Remaining</p>
                    <p className={`text-lg font-bold tracking-tight ${totalRemaining < 0 ? "text-red-500" : ""}`}>
                      {formatMXN(totalRemaining)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>

          {/* Unallocated balance */}
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
          >
            <Card>
              <CardContent className="py-4">
                <div className="flex items-center gap-3">
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${data.unallocatedBalance > 0 ? "bg-yellow-500/10" : "bg-green-500/10"}`}>
                    <Banknote className={`h-5 w-5 ${data.unallocatedBalance > 0 ? "text-yellow-500" : "text-green-500"}`} />
                  </div>
                  <div>
                    <p className="text-xs text-muted-foreground">Unallocated</p>
                    <p className={`text-lg font-bold tracking-tight ${data.unallocatedBalance > 0 ? "text-yellow-500" : ""}`}>
                      {formatMXN(data.unallocatedBalance)}
                    </p>
                  </div>
                </div>
              </CardContent>
            </Card>
          </motion.div>
        </div>

        {/* Budget pulse alerts */}
        {warningBuckets.map((b) => {
          const usedPercent = Math.round(((b.spent + (b.subscriptionCost || 0)) / b.allocated) * 100);
          const isOver = usedPercent >= 100;
          return (
            <div
              key={b.key}
              className={`flex items-center gap-3 rounded-lg border p-3 ${
                isOver
                  ? "border-red-500/50 bg-red-500/10"
                  : "border-yellow-500/50 bg-yellow-500/10"
              }`}
            >
              <AlertTriangle className={`h-4 w-4 shrink-0 ${isOver ? "text-red-500" : "text-yellow-500"}`} />
              <p className={`text-xs ${isOver ? "text-red-500" : "text-yellow-500"}`}>
                {b.emoji} {b.name} is at {usedPercent}% — {isOver ? "over budget!" : "approaching limit."}
              </p>
            </div>
          );
        })}

        {/* Fund target reached alerts */}
        {fundsReached.map((fund) => (
          <div key={fund.bucketKey} className="flex items-center gap-3 rounded-lg border border-green-500/50 bg-green-500/10 p-4">
            <Shield className="h-5 w-5 text-green-500" />
            <div>
              <p className="text-sm font-medium text-green-500">
                {fund.emoji} {fund.name} fund target reached!
              </p>
              <p className="text-xs text-muted-foreground">
                Consider redirecting the {fund.name} allocation to other buckets.
              </p>
            </div>
          </div>
        ))}

        {/* Bucket cards with velocity */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.bucketSummaries.map((bucket) => (
            <BucketCard key={bucket.key} bucket={bucket} dayProgress={dayProgress} />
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
            {/* Weekly summary */}
            {data.weeklySummary && (
              <WeeklySummaryCard data={data.weeklySummary} />
            )}

            {/* Streak tracker */}
            {streakData && <StreakCard lastExpenseDates={streakData.dates} />}

            {/* Smart Insights */}
            {insightsData && <InsightsCard data={insightsData} />}

            {/* Profile Tips */}
            {selectedProfile && selectedProfile.tips.length > 0 && (
              <ProfileTipsCard
                tips={selectedProfile.tips}
                profileName={selectedProfile.name}
                profileEmoji={selectedProfile.emoji}
              />
            )}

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
                  <div className="py-4 text-center">
                    <p className="text-xs text-muted-foreground">No upcoming expenses</p>
                    <p className="text-[10px] text-muted-foreground mt-1">All clear for the next 7 days</p>
                  </div>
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

            {/* Fund progress cards */}
            {(data.fundProgress || []).map((fund) => (
              <Card key={fund.bucketKey}>
                <CardHeader className="pb-2">
                  <CardTitle className="text-sm font-medium flex items-center gap-2">
                    <Shield className="h-4 w-4" />
                    {fund.emoji} {fund.name} Fund
                  </CardTitle>
                </CardHeader>
                <CardContent className="space-y-2">
                  <div className="flex justify-between text-xs text-muted-foreground">
                    <span>{formatMXN(fund.current)}</span>
                    <span>{formatMXN(fund.target)}</span>
                  </div>
                  <Progress value={fund.percentage} className="h-2" />
                  <p className="text-center text-xs text-muted-foreground">
                    {fund.percentage}% of fund target
                  </p>
                </CardContent>
              </Card>
            ))}

            {/* End-of-month rollover */}
            {showRollover && (
              <RolloverPrompt
                buckets={data.bucketSummaries}
                onComplete={refetch}
              />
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
          onOpenChange={(open) => {
            setExpenseOpen(open);
            if (!open) setExpensePrefill(null);
          }}
          onSuccess={refetch}
          bucketSummaries={data.bucketSummaries}
          prefill={expensePrefill}
        />

        {/* Command Palette */}
        <CommandPalette
          onAddIncome={() => setIncomeOpen(true)}
          onAddExpense={() => setExpenseOpen(true)}
        />

        {/* Quick Add FAB */}
        <QuickAddFab
          onAddIncome={() => setIncomeOpen(true)}
          onAddExpense={() => setExpenseOpen(true)}
        />
      </div>
    </OnboardingWrapper>
  );
}
