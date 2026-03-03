import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { advanceSubscriptionDates, advanceRecurringExpenseDates } from "@/lib/billing";

export async function GET() {
  await Promise.all([advanceSubscriptionDates(), advanceRecurringExpenseDates()]);
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // Bucket configs
  const buckets = await prisma.bucketConfig.findMany({
    orderBy: { sortOrder: "asc" },
  });

  // This month's allocations
  const allocations = await prisma.allocation.findMany({
    where: {
      income: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
    },
  });

  // This month's expenses
  const expenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
  });

  // Total income this month
  const incomes = await prisma.income.findMany({
    where: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
  });
  const totalIncome = incomes.reduce((sum, i) => sum + i.amount, 0);

  // Active subscriptions (for factoring into budget)
  const activeSubscriptions = await prisma.subscription.findMany({
    where: { deleted: false, isActive: true },
  });

  // Build bucket summaries (including subscription costs)
  const bucketSummaries = buckets.map((b) => {
    const allocated = allocations
      .filter((a) => a.bucket === b.key)
      .reduce((sum, a) => sum + a.amount, 0);
    const spent = expenses
      .filter((e) => e.bucket === b.key)
      .reduce((sum, e) => sum + e.amount, 0);

    // Calculate monthly subscription cost for this bucket
    const subCost = activeSubscriptions
      .filter((s) => s.bucket === b.key)
      .reduce((sum, s) => sum + (s.frequency === "YEARLY" ? s.amount / 12 : s.amount), 0);

    return {
      key: b.key,
      name: b.name,
      emoji: b.emoji,
      color: b.color,
      percentage: b.percentage,
      allocated,
      spent,
      subscriptionCost: Math.round(subCost * 100) / 100,
      remaining: allocated - spent - Math.round(subCost * 100) / 100,
      targetAmount: b.targetAmount,
    };
  });

  // Upcoming expenses (next 7 days)
  const next7Days = new Date(now.getTime() + 7 * 24 * 60 * 60 * 1000);
  const upcomingExpenses = await prisma.expense.findMany({
    where: {
      deleted: false,
      isRecurring: true,
      nextDueDate: { gte: now, lte: next7Days },
    },
    orderBy: { nextDueDate: "asc" },
  });

  const upcomingSubscriptions = await prisma.subscription.findMany({
    where: {
      deleted: false,
      isActive: true,
      nextBillingDate: { gte: now, lte: next7Days },
    },
    orderBy: { nextBillingDate: "asc" },
  });

  // Monthly trends (last 6 months)
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);
  const allIncomes = await prisma.income.findMany({
    where: { deleted: false, date: { gte: sixMonthsAgo } },
  });
  const allExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: sixMonthsAgo } },
  });

  const trends: Record<string, { income: number; expenses: number }> = {};
  for (let i = 0; i < 6; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - 5 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    trends[key] = { income: 0, expenses: 0 };
  }

  for (const inc of allIncomes) {
    const d = new Date(inc.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (trends[key]) trends[key].income += inc.amount;
  }

  for (const exp of allExpenses) {
    const d = new Date(exp.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (trends[key]) trends[key].expenses += exp.amount;
  }

  const monthlyTrends = Object.entries(trends).map(([month, data]) => ({
    month,
    ...data,
  }));

  // Fund progress for all buckets with a target
  const bucketsWithTargets = buckets.filter((b) => b.targetAmount && b.targetAmount > 0);
  const allAllocations = await prisma.allocation.findMany({
    where: { income: { deleted: false } },
  });
  const allExpensesForFunds = await prisma.expense.findMany({
    where: { deleted: false },
  });

  const fundProgress = bucketsWithTargets.map((b) => {
    const totalAllocated = allAllocations
      .filter((a) => a.bucket === b.key)
      .reduce((sum, a) => sum + a.remaining, 0);
    return {
      bucketKey: b.key,
      name: b.name,
      emoji: b.emoji,
      color: b.color,
      current: totalAllocated,
      target: b.targetAmount!,
      percentage: Math.min(100, Math.round((totalAllocated / b.targetAmount!) * 100)),
    };
  });

  // Backward compat: first fund or empty
  const reserveFund = fundProgress.length > 0
    ? { current: fundProgress[0].current, target: fundProgress[0].target, percentage: fundProgress[0].percentage }
    : { current: 0, target: 0, percentage: 0 };

  // Weekly summary
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  const dayOfWeek = today.getDay();
  const thisWeekStart = new Date(today);
  thisWeekStart.setDate(today.getDate() - (dayOfWeek === 0 ? 6 : dayOfWeek - 1));
  const lastWeekStart = new Date(thisWeekStart);
  lastWeekStart.setDate(thisWeekStart.getDate() - 7);
  const lastWeekEnd = new Date(thisWeekStart);
  lastWeekEnd.setTime(lastWeekEnd.getTime() - 1);

  const thisWeekExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: thisWeekStart } },
  });
  const lastWeekExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: lastWeekStart, lt: thisWeekStart } },
  });

  const thisWeekTotal = thisWeekExpenses.reduce((sum, e) => sum + e.amount, 0);
  const lastWeekTotal = lastWeekExpenses.reduce((sum, e) => sum + e.amount, 0);
  const percentChange = lastWeekTotal > 0
    ? Math.round(((thisWeekTotal - lastWeekTotal) / lastWeekTotal) * 100)
    : 0;

  const weeklySummary = {
    thisWeekTotal: Math.round(thisWeekTotal * 100) / 100,
    lastWeekTotal: Math.round(lastWeekTotal * 100) / 100,
    percentChange,
  };

  // Unallocated balance
  const totalAllocatedThisMonth = allocations.reduce((sum, a) => sum + a.amount, 0);
  const unallocatedBalance = Math.round((totalIncome - totalAllocatedThisMonth) * 100) / 100;

  return NextResponse.json({
    totalIncome,
    bucketSummaries,
    upcomingExpenses,
    upcomingSubscriptions,
    monthlyTrends,
    fundProgress,
    reserveFund,
    weeklySummary,
    unallocatedBalance,
  });
}
