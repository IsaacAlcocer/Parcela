import { prisma } from "@/lib/db";

function advanceDateByFrequency(date: Date, frequency: string): Date {
  const d = new Date(date);
  switch (frequency) {
    case "WEEKLY":
      d.setDate(d.getDate() + 7);
      break;
    case "BIWEEKLY":
      d.setDate(d.getDate() + 14);
      break;
    case "MONTHLY":
      d.setMonth(d.getMonth() + 1);
      break;
    case "YEARLY":
      d.setFullYear(d.getFullYear() + 1);
      break;
  }
  return d;
}

export async function advanceSubscriptionDates() {
  const now = new Date();
  const overdue = await prisma.subscription.findMany({
    where: {
      deleted: false,
      isActive: true,
      nextBillingDate: { lt: now },
    },
  });

  for (const sub of overdue) {
    let next = new Date(sub.nextBillingDate);
    while (next < now) {
      next = advanceDateByFrequency(next, sub.frequency);
    }
    await prisma.subscription.update({
      where: { id: sub.id },
      data: { nextBillingDate: next },
    });
  }
}

export async function advanceRecurringExpenseDates() {
  const now = new Date();
  const overdue = await prisma.expense.findMany({
    where: {
      deleted: false,
      isRecurring: true,
      recurringFrequency: { not: null },
      nextDueDate: { not: null, lt: now },
    },
  });

  for (const exp of overdue) {
    let next = new Date(exp.nextDueDate!);
    while (next < now) {
      next = advanceDateByFrequency(next, exp.recurringFrequency!);
    }
    await prisma.expense.update({
      where: { id: exp.id },
      data: { nextDueDate: next },
    });
  }
}
