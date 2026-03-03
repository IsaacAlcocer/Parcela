import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const [incomes, expenses, subscriptions, buckets, categories, allocations] =
    await Promise.all([
      prisma.income.findMany({ include: { allocations: true } }),
      prisma.expense.findMany(),
      prisma.subscription.findMany(),
      prisma.bucketConfig.findMany(),
      prisma.category.findMany(),
      prisma.allocation.findMany(),
    ]);

  const data = {
    exportDate: new Date().toISOString(),
    version: "1.0",
    incomes,
    expenses,
    subscriptions,
    buckets,
    categories,
    allocations,
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="parcela-backup-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
