import { prisma } from "@/lib/db";
import { NextResponse } from "next/server";

export async function POST(request: Request) {
  try {
    const data = await request.json();

    await prisma.$transaction(async (tx) => {
      // Clear existing data
      await tx.allocation.deleteMany();
      await tx.expense.deleteMany();
      await tx.subscription.deleteMany();
      await tx.income.deleteMany();
      await tx.category.deleteMany();
      await tx.bucketConfig.deleteMany();
      await tx.appConfig.deleteMany();

      // Import buckets
      if (data.buckets?.length) {
        for (const b of data.buckets) {
          await tx.bucketConfig.create({
            data: {
              id: b.id,
              name: b.name,
              key: b.key,
              percentage: b.percentage,
              targetAmount: b.targetAmount,
              color: b.color,
              emoji: b.emoji,
              sortOrder: b.sortOrder,
            },
          });
        }
      }

      // Import categories
      if (data.categories?.length) {
        for (const c of data.categories) {
          await tx.category.create({
            data: { id: c.id, name: c.name, bucket: c.bucket },
          });
        }
      }

      // Import incomes with allocations
      if (data.incomes?.length) {
        for (const inc of data.incomes) {
          await tx.income.create({
            data: {
              id: inc.id,
              amount: inc.amount,
              source: inc.source,
              date: new Date(inc.date),
              notes: inc.notes,
              deleted: inc.deleted || false,
              createdAt: new Date(inc.createdAt),
              allocations: {
                create: (inc.allocations || []).map((a: Record<string, unknown>) => ({
                  id: a.id as string,
                  bucket: a.bucket as string,
                  amount: a.amount as number,
                  remaining: a.remaining as number,
                })),
              },
            },
          });
        }
      }

      // Import expenses
      if (data.expenses?.length) {
        for (const exp of data.expenses) {
          await tx.expense.create({
            data: {
              id: exp.id,
              amount: exp.amount,
              bucket: exp.bucket,
              category: exp.category,
              description: exp.description,
              date: new Date(exp.date),
              isRecurring: exp.isRecurring || false,
              recurringFrequency: exp.recurringFrequency,
              nextDueDate: exp.nextDueDate ? new Date(exp.nextDueDate) : null,
              deleted: exp.deleted || false,
              createdAt: new Date(exp.createdAt),
            },
          });
        }
      }

      // Import subscriptions
      if (data.subscriptions?.length) {
        for (const sub of data.subscriptions) {
          await tx.subscription.create({
            data: {
              id: sub.id,
              name: sub.name,
              amount: sub.amount,
              bucket: sub.bucket,
              frequency: sub.frequency,
              nextBillingDate: new Date(sub.nextBillingDate),
              isActive: sub.isActive ?? true,
              category: sub.category,
              notes: sub.notes,
              deleted: sub.deleted || false,
              createdAt: new Date(sub.createdAt),
            },
          });
        }
      }

      // Import AppConfig (upsert)
      if (data.appConfig?.length) {
        for (const cfg of data.appConfig) {
          await tx.appConfig.upsert({
            where: { key: cfg.key },
            update: { value: cfg.value },
            create: { key: cfg.key, value: cfg.value },
          });
        }
      }
    });

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Import error:", error);
    return NextResponse.json(
      { error: "Failed to import data" },
      { status: 500 }
    );
  }
}
