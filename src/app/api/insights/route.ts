import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { getSeasonalContext } from "@/lib/financial-seasons";

export async function GET() {
  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // --- Anomaly Detection ---
  // Current month spend by category
  const currentExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
  });

  const currentByCategory: Record<string, { amount: number; bucket: string }> = {};
  for (const e of currentExpenses) {
    if (!currentByCategory[e.category]) {
      currentByCategory[e.category] = { amount: 0, bucket: e.bucket };
    }
    currentByCategory[e.category].amount += e.amount;
  }

  // Past 3 months average by category
  const threeMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 3, 1);
  const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59, 999);

  const pastExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: threeMonthsAgo, lte: lastMonthEnd } },
  });

  const pastByCategory: Record<string, number> = {};
  for (const e of pastExpenses) {
    pastByCategory[e.category] = (pastByCategory[e.category] || 0) + e.amount;
  }

  const anomalies = Object.entries(currentByCategory)
    .filter(([cat]) => pastByCategory[cat] && pastByCategory[cat] > 0)
    .map(([cat, data]) => {
      const avg = pastByCategory[cat] / 3;
      const percentIncrease = ((data.amount - avg) / avg) * 100;
      return {
        category: cat,
        bucket: data.bucket,
        currentSpend: Math.round(data.amount * 100) / 100,
        avgSpend: Math.round(avg * 100) / 100,
        percentIncrease: Math.round(percentIncrease),
      };
    })
    .filter((a) => a.percentIncrease > 30)
    .sort((a, b) => b.percentIncrease - a.percentIncrease);

  // --- Fund Projections ---
  const buckets = await prisma.bucketConfig.findMany({
    where: { targetAmount: { not: null } },
  });

  const allAllocations = await prisma.allocation.findMany({
    where: { income: { deleted: false } },
  });

  // Calculate avg monthly savings over last 6 months
  const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 6, 1);
  const recentAllocations = await prisma.allocation.findMany({
    where: {
      income: { deleted: false, date: { gte: sixMonthsAgo } },
    },
  });

  const fundProjections = buckets
    .filter((b) => b.targetAmount && b.targetAmount > 0)
    .map((b) => {
      const current = allAllocations
        .filter((a) => a.bucket === b.key)
        .reduce((sum, a) => sum + a.remaining, 0);

      const totalRecentSaved = recentAllocations
        .filter((a) => a.bucket === b.key)
        .reduce((sum, a) => sum + a.amount, 0);
      const avgMonthlySavings = totalRecentSaved / 6;

      const remaining = b.targetAmount! - current;
      const monthsToTarget =
        remaining <= 0 ? 0 : avgMonthlySavings > 0 ? Math.ceil(remaining / avgMonthlySavings) : null;

      return {
        bucketKey: b.key,
        name: b.name,
        emoji: b.emoji,
        current: Math.round(current * 100) / 100,
        target: b.targetAmount!,
        monthsToTarget,
        avgMonthlySavings: Math.round(avgMonthlySavings * 100) / 100,
      };
    });

  // --- Subscription Impact ---
  const activeSubs = await prisma.subscription.findMany({
    where: { deleted: false, isActive: true },
  });

  const annualSubCost = activeSubs.reduce(
    (sum, s) => sum + (s.frequency === "YEARLY" ? s.amount : s.amount * 12),
    0
  );

  const twelveMonthsAgo = new Date(now.getFullYear() - 1, now.getMonth(), 1);
  const yearIncomes = await prisma.income.findMany({
    where: { deleted: false, date: { gte: twelveMonthsAgo } },
  });
  const totalYearIncome = yearIncomes.reduce((sum, i) => sum + i.amount, 0);
  const avgMonthlyIncome = totalYearIncome / 12;

  const subscriptionImpact = {
    annualCost: Math.round(annualSubCost * 100) / 100,
    avgIncome: Math.round(avgMonthlyIncome * 100) / 100,
    percentOfIncome:
      avgMonthlyIncome > 0
        ? Math.round((annualSubCost / (avgMonthlyIncome * 12)) * 10000) / 100
        : 0,
  };

  // --- Spending Velocity ---
  const dayOfMonth = now.getDate();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const monthElapsedPercent = Math.round((dayOfMonth / daysInMonth) * 100);

  const currentAllocations = await prisma.allocation.findMany({
    where: {
      income: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
    },
  });
  const totalAllocated = currentAllocations.reduce((sum, a) => sum + a.amount, 0);
  const totalSpent = currentExpenses.reduce((sum, e) => sum + e.amount, 0);
  const budgetUsedPercent = totalAllocated > 0 ? Math.round((totalSpent / totalAllocated) * 100) : 0;

  let velocityStatus: "on-track" | "ahead" | "behind" = "on-track";
  if (budgetUsedPercent > monthElapsedPercent + 10) velocityStatus = "ahead";
  else if (budgetUsedPercent < monthElapsedPercent - 10) velocityStatus = "behind";

  const velocity = {
    budgetUsedPercent,
    monthElapsedPercent,
    status: velocityStatus,
  };

  // --- Seasonal Suggestion (legacy) + Seasonal Context ---
  const allExpenses = await prisma.expense.findMany({
    where: { deleted: false, date: { gte: twelveMonthsAgo } },
  });

  const monthlyTotals: Record<number, number> = {};
  for (const e of allExpenses) {
    const m = new Date(e.date).getMonth();
    monthlyTotals[m] = (monthlyTotals[m] || 0) + e.amount;
  }

  const allMonthTotals = Object.values(monthlyTotals);
  const avgMonthly = allMonthTotals.length > 0
    ? allMonthTotals.reduce((a, b) => a + b, 0) / allMonthTotals.length
    : 0;

  const currentMonthKey = now.getMonth();
  const currentMonthTotal = monthlyTotals[currentMonthKey] || 0;

  // Keep legacy seasonalSuggestion for backward compatibility
  let seasonalSuggestion: string | null = null;
  if (avgMonthly > 0 && currentMonthTotal > avgMonthly * 1.2) {
    const monthName = now.toLocaleString("en", { month: "long" });
    seasonalSuggestion = `Spending in ${monthName} is typically ${Math.round(((currentMonthTotal / avgMonthly) - 1) * 100)}% above your average. Consider setting aside extra funds.`;
  }

  // Rich Mexico-specific seasonal context
  const seasonalContext = getSeasonalContext(now);

  return NextResponse.json({
    anomalies,
    fundProjections,
    subscriptionImpact,
    velocity,
    seasonalSuggestion,
    seasonalContext,
  });
}
