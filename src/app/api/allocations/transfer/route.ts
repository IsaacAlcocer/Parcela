import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  const { fromBucket, toBucket, amount } = await request.json();

  if (!fromBucket || !toBucket || !amount || amount <= 0) {
    return NextResponse.json({ error: "Invalid parameters" }, { status: 400 });
  }

  const now = new Date();
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  // Find source allocations with remaining balance (FIFO)
  const sourceAllocations = await prisma.allocation.findMany({
    where: {
      bucket: fromBucket,
      remaining: { gt: 0 },
      income: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
    },
    orderBy: { createdAt: "asc" },
  });

  let transferRemaining = amount;
  const transfers: { fromId: string; deducted: number }[] = [];

  for (const alloc of sourceAllocations) {
    if (transferRemaining <= 0) break;
    const deduct = Math.min(transferRemaining, alloc.remaining);
    await prisma.allocation.update({
      where: { id: alloc.id },
      data: { remaining: alloc.remaining - deduct },
    });
    transfers.push({ fromId: alloc.id, deducted: deduct });
    transferRemaining -= deduct;
  }

  if (transferRemaining > 0) {
    // Rollback if insufficient funds
    for (const t of transfers) {
      const alloc = await prisma.allocation.findUnique({ where: { id: t.fromId } });
      if (alloc) {
        await prisma.allocation.update({
          where: { id: t.fromId },
          data: { remaining: alloc.remaining + t.deducted },
        });
      }
    }
    return NextResponse.json({ error: "Insufficient balance in source bucket" }, { status: 400 });
  }

  // Add to destination — find or create allocation in this month
  const destAllocations = await prisma.allocation.findMany({
    where: {
      bucket: toBucket,
      income: { deleted: false, date: { gte: monthStart, lte: monthEnd } },
    },
    orderBy: { createdAt: "desc" },
    take: 1,
  });

  if (destAllocations.length > 0) {
    await prisma.allocation.update({
      where: { id: destAllocations[0].id },
      data: {
        amount: destAllocations[0].amount + amount,
        remaining: destAllocations[0].remaining + amount,
      },
    });
  }

  return NextResponse.json({ success: true, transferred: amount });
}
