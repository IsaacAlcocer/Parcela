import { BucketKey } from "@/types";

export const DEFAULT_BUCKETS = [
  { name: "Living", key: "LIVING" as BucketKey, percentage: 25, color: "#3b82f6", emoji: "🏠", sortOrder: 0 },
  { name: "Skills", key: "SKILLS" as BucketKey, percentage: 25, color: "#8b5cf6", emoji: "🧠", sortOrder: 1 },
  { name: "Business", key: "BUSINESS" as BucketKey, percentage: 30, color: "#f59e0b", emoji: "💼", sortOrder: 2 },
  { name: "Reserve", key: "RESERVE" as BucketKey, percentage: 10, color: "#10b981", emoji: "🛡️", sortOrder: 3 },
  { name: "Investment", key: "INVESTMENT" as BucketKey, percentage: 10, color: "#ef4444", emoji: "📈", sortOrder: 4 },
];

export const DEFAULT_CATEGORIES: Record<BucketKey, string[]> = {
  LIVING: ["Rent", "Food", "Transport", "Entertainment", "Personal Care", "Software Subscriptions", "Gear/Equipment"],
  SKILLS: ["Online Courses", "Books", "Mentorship", "Certifications", "Portfolio Investment", "Premium Tools"],
  BUSINESS: ["Content Production", "Ads/Marketing", "Funnels", "Product Development", "Outsourcing", "Automation Tools"],
  RESERVE: ["Emergency Savings"],
  INVESTMENT: ["CETES", "ETFs", "Stocks", "Crypto"],
};

export const BUCKET_KEYS: BucketKey[] = ["LIVING", "SKILLS", "BUSINESS", "RESERVE", "INVESTMENT"];

export const RECURRING_FREQUENCIES = [
  { value: "WEEKLY", label: "Weekly" },
  { value: "BIWEEKLY", label: "Biweekly" },
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

export const SUBSCRIPTION_FREQUENCIES = [
  { value: "MONTHLY", label: "Monthly" },
  { value: "YEARLY", label: "Yearly" },
];

export const TIMEZONE = "America/Mexico_City";
