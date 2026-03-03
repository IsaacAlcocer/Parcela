import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";
import { advanceSubscriptionDates } from "@/lib/billing";

export async function GET() {
  await advanceSubscriptionDates();
  const subscriptions = await prisma.subscription.findMany({
    where: { deleted: false },
    orderBy: { nextBillingDate: "asc" },
  });
  return NextResponse.json(subscriptions);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { name, amount, bucket, frequency, nextBillingDate, category, notes } = body;

  const subscription = await prisma.subscription.create({
    data: {
      name,
      amount,
      bucket,
      frequency,
      nextBillingDate: new Date(nextBillingDate),
      category,
      notes: notes || null,
    },
  });

  return NextResponse.json(subscription, { status: 201 });
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { id, ...data } = body;

  const subscription = await prisma.subscription.update({
    where: { id },
    data: {
      ...data,
      nextBillingDate: data.nextBillingDate ? new Date(data.nextBillingDate) : undefined,
    },
  });

  return NextResponse.json(subscription);
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Missing id" }, { status: 400 });

  await prisma.subscription.update({
    where: { id },
    data: { deleted: true },
  });

  return NextResponse.json({ success: true });
}
