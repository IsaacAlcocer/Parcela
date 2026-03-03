"use client";

import { useState, useEffect, useRef } from "react";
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
import {
  Plus, DollarSign, Receipt, AlertCircle, AlertTriangle, Shield,
  TrendingUp, TrendingDown, Wallet, Banknote, ChevronDown, ChevronUp,
  CalendarClock, BookOpen,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { BucketSummary, MonthlyTrend, InsightsData, WeeklySummary, BucketConfigType } from "@/types";

// --- Animated Counter Component ---
function AnimatedNumber({ value, format }: { value: number; format: (n: number) => string }) {
  const [displayed, setDisplayed] = useState(0);
  const ref = useRef<number | null>(null);

  useEffect(() => {
    const start = displayed;
    const diff = value - start;
    if (Math.abs(diff) < 0.01) return;
    const duration = 600;
    const startTime = performance.now();

    function animate(time: number) {
      const elapsed = time - startTime;
      const progress = Math.min(elapsed / duration, 1);
      // Ease out cubic
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplayed(start + diff * eased);
      if (progress < 1) {
        ref.current = requestAnimationFrame(animate);
      }
    }

    ref.current = requestAnimationFrame(animate);
    return () => {
      if (ref.current) cancelAnimationFrame(ref.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return <span>{format(displayed)}</span>;
}

// --- Money Story ---
function MoneyStory({
  totalIncome, totalSpent, totalRemaining, buckets, fundProgress,
  format: formatMXN,
}: {
  totalIncome: number;
  totalSpent: number;
  totalRemaining: number;
  buckets: BucketSummary[];
  fundProgress: Array<{ name: string; emoji: string; current: number; target: number; percentage: number }>;
  format: (n: number) => string;
}) {
  const now = new Date();
  const monthName = now.toLocaleDateString("en-US", { month: "long" });

  // Best bucket (most under budget)
  const bestBucket = [...buckets]
    .filter((b) => b.allocated > 0)
    .sort((a, b) => (a.spent / a.allocated) - (b.spent / b.allocated))[0];

  // Worst bucket (most over budget)
  const worstBucket = [...buckets]
    .filter((b) => b.allocated > 0)
    .sort((a, b) => (b.spent / b.allocated) - (a.spent / a.allocated))[0];

  const savingsRate = totalIncome > 0 ? Math.round(((totalIncome - totalSpent) / totalIncome) * 100) : 0;

  const bestSavings = bestBucket && bestBucket.allocated > 0
    ? Math.round((1 - bestBucket.spent / bestBucket.allocated) * 100)
    : 0;

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm font-medium flex items-center gap-2">
          <BookOpen className="h-4 w-4" />
          Your {monthName} Story
        </CardTitle>
      </CardHeader>
      <CardContent>
        <div className="space-y-2 text-sm text-muted-foreground leading-relaxed">
          <p>
            This month, you&apos;ve earned{" "}
            <span className="font-numbers font-medium text-foreground">{formatMXN(totalIncome)}</span>{" "}
            and spent{" "}
            <span className="font-numbers font-medium text-foreground">{formatMXN(totalSpent)}</span>.
            {savingsRate > 0 ? (
              <> That&apos;s a <span className="font-medium text-green-500">{savingsRate}% savings rate</span> — keep it up.</>
            ) : savingsRate === 0 && totalIncome > 0 ? (
              <> You&apos;re breaking even this month.</>
            ) : null}
          </p>

          {bestBucket && bestSavings > 0 && (
            <p>
              Your biggest win: <span className="font-medium text-foreground">{bestBucket.emoji} {bestBucket.name}</span> is{" "}
              {bestSavings}% under budget.
            </p>
          )}

          {worstBucket && worstBucket.spent > worstBucket.allocated && (
            <p>
              Watch out: <span className="font-medium text-foreground">{worstBucket.emoji} {worstBucket.name}</span> is{" "}
              <span className="text-red-500">
                {formatMXN(worstBucket.spent - worstBucket.allocated)} over budget
              </span>.
            </p>
          )}

          {fundProgress.length > 0 && fundProgress[0].target > 0 && (
            <p>
              Your <span className="font-medium text-foreground">{fundProgress[0].emoji} {fundProgress[0].name}</span> fund is at{" "}
              <span className="font-numbers font-medium text-foreground">{fundProgress[0].percentage}%</span> of its goal.
            </p>
          )}
        </div>
      </CardContent>
    </Card>
  );
}

// --- Predictive Nudge ---
function PredictiveNudge({ bucket, dayProgress }: { bucket: BucketSummary; dayProgress: number }) {
  const now = new Date();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const dayOfMonth = now.getDate();
  const daysRemaining = daysInMonth - dayOfMonth;

  const totalCommitted = bucket.spent + (bucket.subscriptionCost || 0);
  if (bucket.allocated <= 0 || totalCommitted <= 0) return null;

  const dailyRate = totalCommitted / dayOfMonth;
  const projectedTotal = dailyRate * daysInMonth;
  const projectedOver = projectedTotal - bucket.allocated;

  if (projectedOver <= 0) return null;

  // Calculate depletion date
  const remainingBudget = bucket.allocated - totalCommitted;
  const depletionDays = remainingBudget > 0 ? Math.floor(remainingBudget / dailyRate) : 0;
  const depletionDate = new Date(now);
  depletionDate.setDate(depletionDate.getDate() + depletionDays);
  const depletionStr = depletionDate.toLocaleDateString("en-US", { month: "short", day: "numeric" });

  return (
    <motion.div
      initial={{ opacity: 0, height: 0 }}
      animate={{ opacity: 1, height: "auto" }}
      className="flex items-start gap-3 rounded-lg border border-amber-500/30 bg-amber-500/5 p-3"
    >
      <CalendarClock className="h-4 w-4 text-amber-500 shrink-0 mt-0.5" />
      <div className="text-xs">
        <p className="text-amber-600 dark:text-amber-400">
          <span className="font-medium">{bucket.emoji} {bucket.name}</span> will hit its limit by{" "}
          <span className="font-medium font-numbers">{depletionStr}</span> at your current pace.
        </p>
        <p className="text-muted-foreground mt-0.5">
          You have <span className="font-numbers">{daysRemaining} days</span> left and{" "}
          <span className="font-numbers font-medium">{Math.round(remainingBudget > 0 ? remainingBudget : 0)}</span> remaining.
        </p>
      </div>
    </motion.div>
  );
}

// --- Expandable Section ---
function ExpandableSection({
  title, defaultOpen = false, children, count,
}: {
  title: string;
  defaultOpen?: boolean;
  children: React.ReactNode;
  count?: number;
}) {
  const [isOpen, setIsOpen] = useState(defaultOpen);

  return (
    <div>
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="flex w-full items-center justify-between py-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors"
      >
        <span className="flex items-center gap-2">
          {title}
          {count !== undefined && count > 0 && (
            <Badge variant="secondary" className="text-[10px] px-1.5 py-0">
              {count}
            </Badge>
          )}
        </span>
        {isOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
      </button>
      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.2 }}
          >
            {children}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}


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

  // Buckets that will exceed budget at current pace
  const atRiskBuckets = data.bucketSummaries.filter((b) => {
    if (b.allocated <= 0) return false;
    const totalCommitted = b.spent + (b.subscriptionCost || 0);
    const dayOfMonth = now.getDate();
    if (dayOfMonth <= 0) return false;
    const dailyRate = totalCommitted / dayOfMonth;
    return dailyRate * daysInMonth > b.allocated;
  });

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
              {now.toLocaleDateString("en-US", { month: "long", year: "numeric" })}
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
          <NLInputBar buckets={buckets} onSubmit={openExpenseWithPrefill} />
        )}

        {/* Template Quick Add */}
        <TemplateQuickAdd onSelect={openExpenseWithPrefill} />

        {/* ============================================ */}
        {/* PRIORITY ZONE — Always visible, most urgent  */}
        {/* ============================================ */}

        {/* Predictive Nudges — replaces old budget pulse */}
        {atRiskBuckets.length > 0 && (
          <div className="space-y-2">
            {atRiskBuckets.slice(0, 3).map((b) => (
              <PredictiveNudge key={b.key} bucket={b} dayProgress={dayProgress} />
            ))}
          </div>
        )}

        {/* Spending Velocity Banner — only if ahead of pace */}
        {insightsData && insightsData.velocity.status === "ahead" && (
          <motion.div
            initial={{ opacity: 0, x: -10 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center gap-3 rounded-lg border border-yellow-500/50 bg-yellow-500/10 p-3"
          >
            <AlertTriangle className="h-4 w-4 text-yellow-500 shrink-0" />
            <p className="text-xs text-yellow-500">
              You&apos;ve used <span className="font-numbers font-medium">{insightsData.velocity.budgetUsedPercent}%</span> of
              your budget with only <span className="font-numbers font-medium">{insightsData.velocity.monthElapsedPercent}%</span> of
              the month gone. At this pace, consider slowing spending or adjusting allocations.
            </p>
          </motion.div>
        )}

        {/* Fund target reached alerts */}
        {fundsReached.map((fund) => (
          <motion.div
            key={fund.bucketKey}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex items-center gap-3 rounded-lg border border-green-500/50 bg-green-500/10 p-4"
          >
            <Shield className="h-5 w-5 text-green-500" />
            <div>
              <p className="text-sm font-medium text-green-500">
                {fund.emoji} {fund.name} fund target reached!
              </p>
              <p className="text-xs text-muted-foreground">
                Consider redirecting the {fund.name} allocation to other buckets.
              </p>
            </div>
          </motion.div>
        ))}

        {/* Key Metrics — Animated counters */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {[
            {
              label: "Income",
              value: data.totalIncome,
              icon: TrendingUp,
              iconColor: "text-green-500",
              bgColor: "bg-green-500/10",
              valueColor: "",
            },
            {
              label: "Spent",
              value: totalSpent,
              icon: TrendingDown,
              iconColor: "text-red-500",
              bgColor: "bg-red-500/10",
              valueColor: "",
            },
            {
              label: "Remaining",
              value: totalRemaining,
              icon: Wallet,
              iconColor: totalRemaining >= 0 ? "text-blue-500" : "text-red-500",
              bgColor: totalRemaining >= 0 ? "bg-blue-500/10" : "bg-red-500/10",
              valueColor: totalRemaining < 0 ? "text-red-500" : "",
            },
            {
              label: "Unallocated",
              value: data.unallocatedBalance,
              icon: Banknote,
              iconColor: data.unallocatedBalance > 0 ? "text-yellow-500" : "text-green-500",
              bgColor: data.unallocatedBalance > 0 ? "bg-yellow-500/10" : "bg-green-500/10",
              valueColor: data.unallocatedBalance > 0 ? "text-yellow-500" : "",
            },
          ].map((metric, i) => (
            <motion.div
              key={metric.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Card className="transition-shadow hover:shadow-md">
                <CardContent className="py-4">
                  <div className="flex items-center gap-3">
                    <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${metric.bgColor}`}>
                      <metric.icon className={`h-5 w-5 ${metric.iconColor}`} />
                    </div>
                    <div>
                      <p className="text-xs text-muted-foreground">{metric.label}</p>
                      <p className={`text-lg font-bold tracking-tight font-numbers ${metric.valueColor}`}>
                        <AnimatedNumber value={metric.value} format={formatMXN} />
                      </p>
                    </div>
                  </div>
                </CardContent>
              </Card>
            </motion.div>
          ))}
        </div>

        {/* Bucket cards with velocity */}
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          {data.bucketSummaries.map((bucket, i) => (
            <motion.div
              key={bucket.key}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.04, duration: 0.3 }}
            >
              <BucketCard bucket={bucket} dayProgress={dayProgress} />
            </motion.div>
          ))}
        </div>

        {/* ============================================ */}
        {/* CONTEXT ZONE — Chart + right sidebar         */}
        {/* ============================================ */}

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
          <div className="space-y-4">
            {/* Money Story — always visible */}
            <MoneyStory
              totalIncome={data.totalIncome}
              totalSpent={totalSpent}
              totalRemaining={totalRemaining}
              buckets={data.bucketSummaries}
              fundProgress={data.fundProgress || []}
              format={formatMXN}
            />

            {/* Weekly summary */}
            {data.weeklySummary && <WeeklySummaryCard data={data.weeklySummary} />}

            {/* Streak tracker */}
            {streakData && <StreakCard lastExpenseDates={streakData.dates} />}
          </div>
        </div>

        {/* ============================================ */}
        {/* DISCOVERY ZONE — Expandable sections         */}
        {/* ============================================ */}

        {/* Smart Insights — collapsed by default */}
        {insightsData && (
          <ExpandableSection title="Smart Insights" count={insightsData.anomalies.length}>
            <InsightsCard data={insightsData} />
          </ExpandableSection>
        )}

        {/* Profile Tips — collapsed */}
        {selectedProfile && selectedProfile.tips.length > 0 && (
          <ExpandableSection title="Tips for You">
            <ProfileTipsCard
              tips={selectedProfile.tips}
              profileName={selectedProfile.name}
              profileEmoji={selectedProfile.emoji}
            />
          </ExpandableSection>
        )}

        {/* Upcoming — collapsed with count */}
        <ExpandableSection title="Upcoming (7 days)" count={upcoming.length}>
          <Card>
            <CardContent className="py-4">
              {upcoming.length === 0 ? (
                <div className="py-4 text-center">
                  <p className="text-xs text-muted-foreground">Nothing coming up — all clear for the next 7 days.</p>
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
                        <p className="text-sm font-numbers">{formatMXN(item.amount)}</p>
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
        </ExpandableSection>

        {/* Fund progress — collapsed */}
        {(data.fundProgress || []).length > 0 && (
          <ExpandableSection title="Fund Progress" count={(data.fundProgress || []).length}>
            <div className="space-y-3">
              {(data.fundProgress || []).map((fund) => (
                <Card key={fund.bucketKey}>
                  <CardContent className="py-4 space-y-2">
                    <div className="flex items-center gap-2 text-sm font-medium">
                      <Shield className="h-4 w-4" />
                      {fund.emoji} {fund.name} Fund
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground font-numbers">
                      <span>{formatMXN(fund.current)}</span>
                      <span>{formatMXN(fund.target)}</span>
                    </div>
                    <Progress value={fund.percentage} className="h-2" />
                    <p className="text-center text-xs text-muted-foreground font-numbers">
                      {fund.percentage}% of goal
                    </p>
                  </CardContent>
                </Card>
              ))}
            </div>
          </ExpandableSection>
        )}

        {/* End-of-month rollover */}
        {showRollover && (
          <RolloverPrompt
            buckets={data.bucketSummaries}
            onComplete={refetch}
          />
        )}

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
