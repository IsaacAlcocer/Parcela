import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { advanceRecurringExpenseDates } from "@/lib/billing";

export async function GET(request: Request) {
  await advanceRecurringExpenseDates();
  const { searchParams } = new URL(request.url);
  const bucket = searchParams.get("bucket");
  const category = searchParams.get("category");
  const month = searchParams.get("month");
  const recurring = searchParams.get("recurring");

  const where: Record<string, unknown> = { deleted: false };
  if (bucket) where.bucket = bucket;
  if (category) where.category = category;
  if (recurring === "true") where.isRecurring = true;
  if (recurring === "false") where.isRecurring = false;

  if (month) {
    const [year, m] = month.split("-").map(Number);
    const start = new Date(year, m - 1, 1);
    const end = new Date(year, m, 0, 23, 59, 59, 999);
    where.date = { gte: start, lte: end };
  }

  const expenses = await prisma.expense.findMany({
    where,
    orderBy: { date: "desc" },
  });
  return NextResponse.json(expenses);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { amount, bucket, category, description, date, isRecurring, recurringFrequency, nextDueDate } = body;

  // Deduct from allocation remaining balance
  const now = new Date(date);
  const monthStart = new Date(now.getFullYear(), now.getMonth(), 1);
  const monthEnd = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);

  const allocations = await prisma.allocation.findMany({
    where: {
      bucket,
      income: { date: { gte: monthStart, lte: monthEnd }, deleted: false },
      remaining: { gt: 0 },
    },
    orderBy: { createdAt: "asc" },
  });

  let remaining = amount;
  for (const alloc of allocations) {
    if (remaining <= 0) break;
    const deduct = Math.min(remaining, alloc.remaining);
    await prisma.allocation.update({
      where: { id: alloc.id },
      data: { remaining: alloc.remaining - deduct },
    });
    remaining -= deduct;
  }

  const expense = await prisma.expense.create({
    data: {
      amount,
      bucket,
      category,
      description,
      date: new Date(date),
      isRecurring: isRecurring || false,
      recurringFrequency: recurringFrequency || null,
      nextDueDate: nextDueDate ? new Date(nextDueDate) : null,
    },
  });

  return NextResponse.json(expense, { status: 201 });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { id, amount, bucket, category, description, date, isRecurring, recurringFrequency, nextDueDate } = body;

  const existing = await prisma.expense.findUnique({ where: { id } });
  if (!existing) return NextResponse.json({ error: "Not found" }, { status: 404 });

  // Reverse old allocation deduction (refund LIFO — most recent first)
  const oldDate = new Date(existing.date);
  const oldMonthStart = new Date(oldDate.getFullYear(), oldDate.getMonth(), 1);
  const oldMonthEnd = new Date(oldDate.getFullYear(), oldDate.getMonth() + 1, 0, 23, 59, 59, 999);

  const oldAllocations = await prisma.allocation.findMany({
    where: {
      bucket: existing.bucket,
      income: { date: { gte: oldMonthStart, lte: oldMonthEnd }, deleted: false },
    },
    orderBy: { createdAt: "desc" }, // LIFO for refund
  });

  let refundRemaining = existing.amount;
  for (const alloc of oldAllocations) {
    if (refundRemaining <= 0) break;
    const refund = Math.min(refundRemaining, alloc.amount - alloc.remaining);
    if (refund > 0) {
      await prisma.allocation.update({
        where: { id: alloc.id },
        data: { remaining: alloc.remaining + refund },
      });
      refundRemaining -= refund;
    }
  }

  // Apply new deduction (FIFO)
  const newDate = new Date(date || existing.date);
  const newMonthStart = new Date(newDate.getFullYear(), newDate.getMonth(), 1);
  const newMonthEnd = new Date(newDate.getFullYear(), newDate.getMonth() + 1, 0, 23, 59, 59, 999);
  const newBucket = bucket || existing.bucket;
  const newAmount = amount ?? existing.amount;

  const newAllocations = await prisma.allocation.findMany({
    where: {
      bucket: newBucket,
      income: { date: { gte: newMonthStart, lte: newMonthEnd }, deleted: false },
      remaining: { gt: 0 },
    },
    orderBy: { createdAt: "asc" }, // FIFO for deduction
  });

  let deductRemaining = newAmount;
  for (const alloc of newAllocations) {
    if (deductRemaining <= 0) break;
    const deduct = Math.min(deductRemaining, alloc.remaining);
    await prisma.allocation.update({
      where: { id: alloc.id },
      data: { remaining: alloc.remaining - deduct },
    });
    deductRemaining -= deduct;
  }

  const expense = await prisma.expense.update({
    where: { id },
    data: {
      amount: newAmount,
      bucket: newBucket,
      category: category ?? existing.category,
      description: description ?? existing.description,
      date: date ? new Date(date) : undefined,
      isRecurring: isRecurring ?? existing.isRecurring,
      recurringFrequency: recurringFrequency !== undefined ? recurringFrequency : existing.recurringFrequency,
      nextDueDate: nextDueDate !== undefined ? (nextDueDate ? new Date(nextDueDate) : null) : undefined,
    },
  });

  return NextResponse.json(expense);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.expense.update({
    where: { id },
    data: { deleted: true },
  });

  return NextResponse.json({ success: true });
}
