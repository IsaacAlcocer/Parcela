import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const expenses = await prisma.expense.findMany({
    where: {
      deleted: false,
      date: { gte: thirtyDaysAgo },
    },
    select: { date: true },
  });

  const dates = expenses.map((e) => e.date.toISOString());

  return NextResponse.json({ dates });
}
