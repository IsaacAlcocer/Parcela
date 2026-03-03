import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const months = parseInt(searchParams.get("months") || "6");

  const now = new Date();
  const startDate = new Date(now.getFullYear(), now.getMonth() - months + 1, 1);

  // Monthly trends
  const incomes = await prisma.income.findMany({
    where: { deleted: false, date: { gte: startDate } },
    orderBy: { date: "asc" },
  });

  const expenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: startDate } },
    orderBy: { date: "asc" },
  });

  const monthlyTrends: Record<string, { income: number; expenses: number }> = {};
  for (let i = 0; i < months; i++) {
    const d = new Date(now.getFullYear(), now.getMonth() - months + 1 + i, 1);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    monthlyTrends[key] = { income: 0, expenses: 0 };
  }

  for (const inc of incomes) {
    const d = new Date(inc.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyTrends[key]) monthlyTrends[key].income += inc.amount;
  }

  for (const exp of expenses) {
    const d = new Date(exp.date);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    if (monthlyTrends[key]) monthlyTrends[key].expenses += exp.amount;
  }

  const trends = Object.entries(monthlyTrends).map(([month, data]) => ({
    month,
    ...data,
  }));

  // Spending by category (current month)
  const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const currentMonthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const currentExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: currentMonthStart, lte: currentMonthEnd } },
  });

  const byCategory: Record<string, { amount: number; bucket: string }> = {};
  const byBucket: Record<string, number> = {};

  for (const exp of currentExpenses) {
    byCategory[exp.category] = byCategory[exp.category] || { amount: 0, bucket: exp.bucket };
    byCategory[exp.category].amount += exp.amount;

    byBucket[exp.bucket] = (byBucket[exp.bucket] || 0) + exp.amount;
  }

  const categorySpending = Object.entries(byCategory)
    .map(([category, data]) => ({ category, ...data }))
    .sort((a, b) => b.amount - a.amount);

  const bucketSpending = Object.entries(byBucket).map(([bucket, amount]) => ({ bucket, amount }));

  // Budget adherence (last 3 months)
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 2, 1);
  const adherenceExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: threeMonthsAgo } },
  });
  const adherenceAllocations = await prisma.allocation.findMany({
    where: { income: { deleted: false, date: { gte: threeMonthsAgo } } },
  });

  const adherenceByBucket: Record<string, { spent: number; allocated: number }> = {};
  for (const alloc of adherenceAllocations) {
    adherenceByBucket[alloc.bucket] = adherenceByBucket[alloc.bucket] || { spent: 0, allocated: 0 };
    adherenceByBucket[alloc.bucket].allocated += alloc.amount;
  }
  for (const exp of adherenceExpenses) {
    adherenceByBucket[exp.bucket] = adherenceByBucket[exp.bucket] || { spent: 0, allocated: 0 };
    adherenceByBucket[exp.bucket].spent += exp.amount;
  }

  const budgetAdherence = Object.entries(adherenceByBucket).map(([bucket, data]) => ({
    bucket,
    ...data,
    percentage: data.allocated > 0 ? Math.round((data.spent / data.allocated) * 100) : 0,
  }));

  // Subscription cost over time
  const subscriptions = await prisma.subscription.findMany({
    where: { deleted: false, isActive: true },
  });

  const monthlySubCost = subscriptions.reduce((total, sub) => {
    return total + (sub.frequency === "YEARLY" ? sub.amount / 12 : sub.amount);
  }, 0);

  return NextResponse.json({
    trends,
    categorySpending,
    bucketSpending,
    budgetAdherence,
    monthlySubCost,
  });
}
