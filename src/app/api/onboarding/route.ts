import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function GET() {
  // Check AppConfig flag first
  const onboardingFlag = await prisma.appConfig.findUnique({
    where: { key: "onboardingComplete" },
  });

  if (onboardingFlag?.value === "true") {
    const profileConfig = await prisma.appConfig.findUnique({
      where: { key: "selectedProfile" },
    });
    return NextResponse.json({
      complete: true,
      profile: profileConfig?.value || null,
    });
  }

  // Legacy user auto-detection: if user has any income or expenses, skip onboarding
  const [incomeCount, expenseCount] = await Promise.all([
    prisma.income.count({ where: { deleted: false } }),
    prisma.expense.count({ where: { deleted: false } }),
  ]);

  if (incomeCount > 0 || expenseCount > 0) {
    // Mark as complete so we don't check again
    await prisma.appConfig.create({
      data: { key: "onboardingComplete", value: "true" },
    }).catch(() => {
      // Ignore if already exists
    });
    return NextResponse.json({ complete: true, profile: "legacy" });
  }

  return NextResponse.json({ complete: false, profile: null });
}

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { profileId, buckets, categories, modifiers } = body as {
      profileId: string;
      buckets: Array<{
        name: string;
        key: string;
        percentage: number;
        color: string;
        emoji: string;
      }>;
      categories: Record<string, string[]>;
      modifiers: string[];
    };

    await prisma.$transaction(async (tx) => {
      // Delete existing buckets and categories
      await tx.category.deleteMany();
      await tx.bucketConfig.deleteMany();

      // Create new buckets from profile
      for (let i = 0; i < buckets.length; i++) {
        const b = buckets[i];
        await tx.bucketConfig.create({
          data: {
            name: b.name,
            key: b.key,
            percentage: b.percentage,
            color: b.color,
            emoji: b.emoji,
            sortOrder: i,
          },
        });
      }

      // Create new categories
      for (const [bucketKey, cats] of Object.entries(categories)) {
        for (const name of cats) {
          await tx.category.create({
            data: { name, bucket: bucketKey },
          });
        }
      }

      // Save AppConfig flags
      await tx.appConfig.upsert({
        where: { key: "onboardingComplete" },
        update: { value: "true" },
        create: { key: "onboardingComplete", value: "true" },
      });
      await tx.appConfig.upsert({
        where: { key: "selectedProfile" },
        update: { value: profileId },
        create: { key: "selectedProfile", value: profileId },
      });
      await tx.appConfig.upsert({
        where: { key: "activeModifiers" },
        update: { value: JSON.stringify(modifiers) },
        create: { key: "activeModifiers", value: JSON.stringify(modifiers) },
      });
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Onboarding error:", error);
    return NextResponse.json(
      { error: "Failed to save onboarding data" },
      { status: 500 }
    );
  }
}
