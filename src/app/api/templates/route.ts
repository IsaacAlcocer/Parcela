import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const templates = await prisma.expenseTemplate.findMany({
    orderBy: { createdAt: "desc" },
  });
  return NextResponse.json(templates);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, amount, bucket, category, description, isRecurring, recurringFrequency } = body;

  const template = await prisma.expenseTemplate.create({
    data: {
      name,
      amount,
      bucket,
      category,
      description,
      isRecurring: isRecurring || false,
      recurringFrequency: recurringFrequency || null,
    },
  });

  return NextResponse.json(template, { status: 201 });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.expenseTemplate.delete({ where: { id } });
  return NextResponse.json({ success: true });
}
