import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  const buckets = await prisma.bucketConfig.findMany({
    orderBy: { sortOrder: "asc" },
  });
  return NextResponse.json(buckets);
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
