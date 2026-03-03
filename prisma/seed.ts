import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

const DEFAULT_BUCKETS = [
  { name: "Living", key: "LIVING", percentage: 25, color: "#3b82f6", emoji: "🏠", sortOrder: 0 },
  { name: "Skills", key: "SKILLS", percentage: 25, color: "#8b5cf6", emoji: "🧠", sortOrder: 1 },
  { name: "Business", key: "BUSINESS", percentage: 30, color: "#f59e0b", emoji: "💼", sortOrder: 2 },
  { name: "Reserve", key: "RESERVE", percentage: 10, color: "#10b981", emoji: "🛡️", sortOrder: 3, targetAmount: 150000 },
  { name: "Investment", key: "INVESTMENT", percentage: 10, color: "#ef4444", emoji: "📈", sortOrder: 4 },
];

const DEFAULT_CATEGORIES: Record<string, string[]> = {
  LIVING: ["Rent", "Food", "Transport", "Entertainment", "Personal Care", "Software Subscriptions", "Gear/Equipment"],
  SKILLS: ["Online Courses", "Books", "Mentorship", "Certifications", "Portfolio Investment", "Premium Tools"],
  BUSINESS: ["Content Production", "Ads/Marketing", "Funnels", "Product Development", "Outsourcing", "Automation Tools"],
  RESERVE: ["Emergency Savings"],
  INVESTMENT: ["CETES", "ETFs", "Stocks", "Crypto"],
};

async function main() {
  console.log("Seeding database...");

  // Only seed default buckets if none exist (don't overwrite profile choices)
  const existingBuckets = await prisma.bucketConfig.count();
  if (existingBuckets === 0) {
    for (const bucket of DEFAULT_BUCKETS) {
      await prisma.bucketConfig.create({
        data: {
          name: bucket.name,
          key: bucket.key,
          percentage: bucket.percentage,
          color: bucket.color,
          emoji: bucket.emoji,
          sortOrder: bucket.sortOrder,
          targetAmount: (bucket as { targetAmount?: number }).targetAmount ?? null,
        },
      });
    }

    const existingCategories = await prisma.category.count();
    if (existingCategories === 0) {
      for (const [bucket, categories] of Object.entries(DEFAULT_CATEGORIES)) {
        for (const name of categories) {
          await prisma.category.create({
            data: { name, bucket },
          });
        }
      }
    }
  } else {
    console.log("Buckets already exist, skipping seed.");
  }

  console.log("Seeding complete.");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
