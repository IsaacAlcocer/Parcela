import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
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

  // Build bucket summaries
  const bucketSummaries = buckets.map((b) => {
    const allocated = allocations
      .filter((a) => a.bucket === b.key)
      .reduce((sum, a) => sum + a.amount, 0);
    const spent = expenses
      .filter((e) => e.bucket === b.key)
      .reduce((sum, e) => sum + e.amount, 0);

    return {
      key: b.key,
      name: b.name,
      emoji: b.emoji,
      color: b.color,
      percentage: b.percentage,
      allocated,
      spent,
      remaining: allocated - spent,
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

  // Reserve fund progress
  const reserveBucket = buckets.find((b) => b.key === "RESERVE");
  const allReserveAllocations = await prisma.allocation.findMany({
    where: { bucket: "RESERVE", income: { deleted: false } },
  });
  const totalReserveRemaining = allReserveAllocations.reduce(
    (sum, a) => sum + a.remaining,
    0
  );

  return NextResponse.json({
    totalIncome,
    bucketSummaries,
    upcomingExpenses,
    upcomingSubscriptions,
    monthlyTrends,
    reserveFund: {
      current: totalReserveRemaining,
      target: reserveBucket?.targetAmount || 0,
      percentage: reserveBucket?.targetAmount
        ? Math.min(100, Math.round((totalReserveRemaining / reserveBucket.targetAmount) * 100))
        : 0,
    },
  });
}
