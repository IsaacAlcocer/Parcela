import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const month = searchParams.get("month"); // format: YYYY-MM

  let dateFilter = {};
  if (month) {
    const [year, m] = month.split("-").map(Number);
    const start = new Date(year, m - 1, 1);
    const end = new Date(year, m, 0, 23, 59, 59, 999);
    dateFilter = { date: { gte: start, lte: end } };
  }

  const incomes = await prisma.income.findMany({
    where: { deleted: false, ...dateFilter },
    include: { allocations: true },
    orderBy: { date: "desc" },
  });
  return NextResponse.json(incomes);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { amount, source, date, notes } = body;

  const buckets = await prisma.bucketConfig.findMany({
    orderBy: { sortOrder: "asc" },
  });

  const income = await prisma.income.create({
    data: {
      amount,
      source,
      date: new Date(date),
      notes: notes || null,
      allocations: {
        create: buckets.map((bucket) => {
          const allocationAmount = Math.round(amount * (bucket.percentage / 100) * 100) / 100;
          return {
            bucket: bucket.key,
            amount: allocationAmount,
            remaining: allocationAmount,
          };
        }),
      },
    },
    include: { allocations: true },
  });

  return NextResponse.json(income, { status: 201 });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { id, amount, source, date, notes } = body;

  // Delete old allocations and recreate
  const buckets = await prisma.bucketConfig.findMany({
    orderBy: { sortOrder: "asc" },
  });

  await prisma.allocation.deleteMany({ where: { incomeId: id } });

  const income = await prisma.income.update({
    where: { id },
    data: {
      amount,
      source,
      date: new Date(date),
      notes: notes || null,
      allocations: {
        create: buckets.map((bucket) => {
          const allocationAmount = Math.round(amount * (bucket.percentage / 100) * 100) / 100;
          return {
            bucket: bucket.key,
            amount: allocationAmount,
            remaining: allocationAmount,
          };
        }),
      },
    },
    include: { allocations: true },
  });

  return NextResponse.json(income);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.income.update({
    where: { id },
    data: { deleted: true },
  });

  return NextResponse.json({ success: true });
}
