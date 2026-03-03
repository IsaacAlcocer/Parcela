import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const format = searchParams.get("format");

  if (format === "csv") {
    const expenses = await prisma.expense.findMany({
      where: { deleted: false },
      orderBy: { date: "desc" },
    });

    const header = "Date,Description,Category,Bucket,Amount,Recurring,Frequency\n";
    const rows = expenses.map((e) => {
      const date = new Date(e.date).toISOString().split("T")[0];
      const desc = `"${e.description.replace(/"/g, '""')}"`;
      const cat = `"${e.category.replace(/"/g, '""')}"`;
      return `${date},${desc},${cat},${e.bucket},${e.amount},${e.isRecurring},${e.recurringFrequency || ""}`;
    });

    return new NextResponse(header + rows.join("\n"), {
      headers: {
        "Content-Type": "text/csv",
        "Content-Disposition": `attachment; filename="parcela-expenses-${new Date().toISOString().split("T")[0]}.csv"`,
      },
    });
  }

  const [incomes, expenses, subscriptions, buckets, categories, allocations, appConfig] =
    await Promise.all([
      prisma.income.findMany({ include: { allocations: true } }),
      prisma.expense.findMany(),
      prisma.subscription.findMany(),
      prisma.bucketConfig.findMany(),
      prisma.category.findMany(),
      prisma.allocation.findMany(),
      prisma.appConfig.findMany(),
    ]);

  const data = {
    exportDate: new Date().toISOString(),
    version: "1.1",
    incomes,
    expenses,
    subscriptions,
    buckets,
    categories,
    allocations,
    appConfig,
  };

  return new NextResponse(JSON.stringify(data, null, 2), {
    headers: {
      "Content-Type": "application/json",
      "Content-Disposition": `attachment; filename="parcela-backup-${new Date().toISOString().split("T")[0]}.json"`,
    },
  });
}
