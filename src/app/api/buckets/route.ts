import { prisma } from "@/lib/db";
import { NextResponse, NextRequest } from "next/server";

export async function GET() {
  const buckets = await prisma.bucketConfig.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(buckets);
}

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, key, percentage, color, emoji, targetAmount } = body as {
      name: string;
      key: string;
      percentage: number;
      color: string;
      emoji: string;
      targetAmount?: number | null;
    };

    // Validate unique key
    const existing = await prisma.bucketConfig.findUnique({ where: { key } });
    if (existing) {
      return NextResponse.json(
        { error: "A bucket with this key already exists" },
        { status: 400 }
      );
    }

    // Get the next sortOrder
    const maxSort = await prisma.bucketConfig.findFirst({
      orderBy: { sortOrder: "desc" },
      select: { sortOrder: true },
    });
    const sortOrder = (maxSort?.sortOrder ?? -1) + 1;

    const bucket = await prisma.bucketConfig.create({
      data: {
        name,
        key,
        percentage,
        color,
        emoji,
        sortOrder,
        targetAmount: targetAmount ?? null,
      },
    });

    return NextResponse.json(bucket, { status: 201 });
  } catch (error) {
    console.error("Create bucket error:", error);
    return NextResponse.json(
      { error: "Failed to create bucket" },
      { status: 500 }
    );
  }
}

export async function PUT(request: Request) {
  const body = await request.json();
  const { buckets } = body as {
    buckets: Array<{
      id: string;
      name: string;
      percentage: number;
      color: string;
      emoji: string;
      targetAmount?: number | null;
    }>;
  };

  const total = buckets.reduce((sum, b) => sum + b.percentage, 0);
  if (Math.abs(total - 100) > 0.01) {
    return NextResponse.json(
      { error: "Percentages must sum to 100%" },
      { status: 400 }
    );
  }

  const updated = await prisma.$transaction(
    buckets.map((b) =>
      prisma.bucketConfig.update({
        where: { id: b.id },
        data: {
          name: b.name,
          percentage: b.percentage,
          color: b.color,
          emoji: b.emoji,
          targetAmount: b.targetAmount ?? null,
        },
      })
    )
  );

  return NextResponse.json(updated);
}

export async function DELETE(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    const force = searchParams.get("force") === "true";

    if (!id) {
      return NextResponse.json(
        { error: "Bucket id is required" },
        { status: 400 }
      );
    }

    const bucket = await prisma.bucketConfig.findUnique({ where: { id } });
    if (!bucket) {
      return NextResponse.json(
        { error: "Bucket not found" },
        { status: 404 }
      );
    }

    // Check if bucket has associated data
    const [expenseCount, allocationCount, subscriptionCount] = await Promise.all([
      prisma.expense.count({ where: { bucket: bucket.key, deleted: false } }),
      prisma.allocation.count({ where: { bucket: bucket.key } }),
      prisma.subscription.count({ where: { bucket: bucket.key, deleted: false } }),
    ]);

    const hasData = expenseCount > 0 || allocationCount > 0 || subscriptionCount > 0;

    if (hasData && !force) {
      return NextResponse.json(
        {
          error: "Bucket has associated data",
          details: { expenses: expenseCount, allocations: allocationCount, subscriptions: subscriptionCount },
          message: "Use ?force=true to delete anyway",
        },
        { status: 409 }
      );
    }

    await prisma.$transaction([
      prisma.category.deleteMany({ where: { bucket: bucket.key } }),
      prisma.bucketConfig.delete({ where: { id } }),
    ]);

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Delete bucket error:", error);
    return NextResponse.json(
      { error: "Failed to delete bucket" },
      { status: 500 }
    );
  }
}
