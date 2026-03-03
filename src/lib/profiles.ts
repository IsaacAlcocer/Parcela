export interface BucketTemplate {
  name: string;
  key: string;
  percentage: number;
  color: string;
  emoji: string;
}

export interface ProfileTemplate {
  id: string;
  name: string;
  emoji: string;
  description: string;
  bucketCount: number;
  buckets: BucketTemplate[];
  categories: Record<string, string[]>;
  tips: string[];
}

export interface ProfileModifier {
  id: string;
  label: string;
  emoji: string;
  apply: (buckets: BucketTemplate[]) => BucketTemplate[];
}

export function generateBucketKey(name: string): string {
  return name
    .toUpperCase()
    .replace(/[^A-Z0-9\s]/g, "")
    .replace(/\s+/g, "_")
    .trim();
}

function normalizeBuckets(buckets: BucketTemplate[]): BucketTemplate[] {
  const total = buckets.reduce((sum, b) => sum + b.percentage, 0);
  if (Math.abs(total - 100) < 0.01) return buckets;
  const factor = 100 / total;
  const normalized = buckets.map((b) => ({
    ...b,
    percentage: Math.round(b.percentage * factor),
  }));
  // Fix rounding errors — adjust the largest bucket
  const diff = 100 - normalized.reduce((sum, b) => sum + b.percentage, 0);
  if (diff !== 0) {
    const largest = normalized.reduce((max, b, i) =>
      b.percentage > normalized[max].percentage ? i : max, 0);
    normalized[largest].percentage += diff;
  }
  return normalized;
}

const BUCKET_COLORS = [
  "#3b82f6", "#8b5cf6", "#f59e0b", "#10b981", "#ef4444",
  "#06b6d4", "#ec4899", "#84cc16", "#f97316", "#6366f1",
];

export const PROFILE_TEMPLATES: ProfileTemplate[] = [
  {
    id: "student",
    name: "Student",
    emoji: "🎓",
    description: "Focus on essentials and education",
    bucketCount: 4,
    buckets: [
      { name: "Essentials", key: "ESSENTIALS", percentage: 50, color: "#3b82f6", emoji: "🏠" },
      { name: "Education", key: "EDUCATION", percentage: 25, color: "#8b5cf6", emoji: "📚" },
      { name: "Fun", key: "FUN", percentage: 15, color: "#f59e0b", emoji: "🎉" },
      { name: "Emergency", key: "EMERGENCY", percentage: 10, color: "#10b981", emoji: "🛡️" },
    ],
    categories: {
      ESSENTIALS: ["Rent", "Food", "Transport", "Utilities", "Personal Care"],
      EDUCATION: ["Tuition", "Books", "Online Courses", "Supplies", "Certifications"],
      FUN: ["Entertainment", "Dining Out", "Hobbies", "Social"],
      EMERGENCY: ["Emergency Savings"],
    },
    tips: [
      "Use student discounts whenever possible — many services offer 50%+ off.",
      "Meal prepping can cut your food budget by 30-40%.",
      "Free online courses (MIT OCW, Coursera audits) are great supplements.",
      "Build a 1-month emergency fund before investing.",
    ],
  },
  {
    id: "employee",
    name: "Employee",
    emoji: "💼",
    description: "Balanced budget for salaried workers",
    bucketCount: 5,
    buckets: [
      { name: "Living", key: "LIVING", percentage: 40, color: "#3b82f6", emoji: "🏠" },
      { name: "Lifestyle", key: "LIFESTYLE", percentage: 20, color: "#f59e0b", emoji: "✨" },
      { name: "Savings", key: "SAVINGS", percentage: 15, color: "#10b981", emoji: "🏦" },
      { name: "Investment", key: "INVESTMENT", percentage: 15, color: "#ef4444", emoji: "📈" },
      { name: "Growth", key: "GROWTH", percentage: 10, color: "#8b5cf6", emoji: "🚀" },
    ],
    categories: {
      LIVING: ["Rent", "Food", "Transport", "Utilities", "Insurance"],
      LIFESTYLE: ["Dining Out", "Entertainment", "Shopping", "Subscriptions"],
      SAVINGS: ["Emergency Fund", "Vacation Fund", "Big Purchase"],
      INVESTMENT: ["CETES", "ETFs", "Stocks", "Crypto"],
      GROWTH: ["Online Courses", "Books", "Certifications", "Side Projects"],
    },
    tips: [
      "Aim for 3-6 months of expenses in your emergency fund.",
      "Automate savings on payday — pay yourself first.",
      "Review subscriptions quarterly to cut unused services.",
      "Even small investment contributions compound significantly over time.",
    ],
  },
  {
    id: "entrepreneur",
    name: "Entrepreneur",
    emoji: "🚀",
    description: "Balance business costs and personal life",
    bucketCount: 5,
    buckets: [
      { name: "Business", key: "BUSINESS", percentage: 30, color: "#f59e0b", emoji: "💼" },
      { name: "Living", key: "LIVING", percentage: 30, color: "#3b82f6", emoji: "🏠" },
      { name: "Tax Reserve", key: "TAX_RESERVE", percentage: 15, color: "#ef4444", emoji: "🏛️" },
      { name: "Savings", key: "SAVINGS", percentage: 15, color: "#10b981", emoji: "🏦" },
      { name: "Growth", key: "GROWTH", percentage: 10, color: "#8b5cf6", emoji: "🚀" },
    ],
    categories: {
      BUSINESS: ["Marketing", "Tools", "Outsourcing", "Product Dev", "Content"],
      LIVING: ["Rent", "Food", "Transport", "Utilities", "Personal Care"],
      TAX_RESERVE: ["Income Tax", "Quarterly Tax", "Tax Prep"],
      SAVINGS: ["Emergency Fund", "Runway Fund"],
      GROWTH: ["Courses", "Networking", "Conferences", "Books"],
    },
    tips: [
      "Keep 3-6 months of runway in your emergency fund.",
      "Track business and personal expenses separately for tax time.",
      "Set aside 25-30% of income for taxes if self-employed.",
      "Reinvest profits into growth before lifestyle inflation.",
    ],
  },
  {
    id: "investor",
    name: "Investor",
    emoji: "📊",
    description: "Maximize wealth-building allocation",
    bucketCount: 5,
    buckets: [
      { name: "Living", key: "LIVING", percentage: 35, color: "#3b82f6", emoji: "🏠" },
      { name: "Investment", key: "INVESTMENT", percentage: 30, color: "#ef4444", emoji: "📈" },
      { name: "Savings", key: "SAVINGS", percentage: 15, color: "#10b981", emoji: "🏦" },
      { name: "Lifestyle", key: "LIFESTYLE", percentage: 10, color: "#f59e0b", emoji: "✨" },
      { name: "Growth", key: "GROWTH", percentage: 10, color: "#8b5cf6", emoji: "🚀" },
    ],
    categories: {
      LIVING: ["Rent", "Food", "Transport", "Utilities"],
      INVESTMENT: ["CETES", "ETFs", "Stocks", "Crypto", "Real Estate"],
      SAVINGS: ["Emergency Fund", "Opportunity Fund"],
      LIFESTYLE: ["Entertainment", "Dining Out", "Travel"],
      GROWTH: ["Books", "Courses", "Research Tools"],
    },
    tips: [
      "Diversify across asset classes to reduce risk.",
      "Keep an opportunity fund for market dips.",
      "Re-balance your portfolio quarterly.",
      "Track investment fees — they compound against you.",
    ],
  },
  {
    id: "parent",
    name: "Parent",
    emoji: "👨‍👩‍👧",
    description: "Family-first budgeting",
    bucketCount: 5,
    buckets: [
      { name: "Family", key: "FAMILY", percentage: 45, color: "#3b82f6", emoji: "🏠" },
      { name: "Children", key: "CHILDREN", percentage: 15, color: "#ec4899", emoji: "👶" },
      { name: "Savings", key: "SAVINGS", percentage: 15, color: "#10b981", emoji: "🏦" },
      { name: "Lifestyle", key: "LIFESTYLE", percentage: 10, color: "#f59e0b", emoji: "✨" },
      { name: "Future", key: "FUTURE", percentage: 15, color: "#8b5cf6", emoji: "🎓" },
    ],
    categories: {
      FAMILY: ["Rent", "Groceries", "Transport", "Utilities", "Insurance"],
      CHILDREN: ["School", "Daycare", "Clothes", "Activities", "Medical"],
      SAVINGS: ["Emergency Fund", "Family Vacation"],
      LIFESTYLE: ["Date Night", "Hobbies", "Entertainment"],
      FUTURE: ["College Fund", "Investment", "Retirement"],
    },
    tips: [
      "Start a college fund early — even small amounts grow significantly.",
      "Budget for seasonal expenses (back-to-school, holidays).",
      "Review insurance annually to ensure adequate coverage.",
      "Involve kids in age-appropriate money conversations.",
    ],
  },
  {
    id: "debt-fighter",
    name: "Debt Fighter",
    emoji: "⚔️",
    description: "Aggressively pay down debt",
    bucketCount: 4,
    buckets: [
      { name: "Essentials", key: "ESSENTIALS", percentage: 45, color: "#3b82f6", emoji: "🏠" },
      { name: "Debt Payoff", key: "DEBT_PAYOFF", percentage: 30, color: "#ef4444", emoji: "🎯" },
      { name: "Emergency", key: "EMERGENCY", percentage: 15, color: "#10b981", emoji: "🛡️" },
      { name: "Lifestyle", key: "LIFESTYLE", percentage: 10, color: "#f59e0b", emoji: "✨" },
    ],
    categories: {
      ESSENTIALS: ["Rent", "Food", "Transport", "Utilities", "Minimum Payments"],
      DEBT_PAYOFF: ["Credit Card", "Student Loan", "Personal Loan", "Extra Payments"],
      EMERGENCY: ["Emergency Savings"],
      LIFESTYLE: ["Entertainment", "Personal Care"],
    },
    tips: [
      "Pay off highest-interest debt first (avalanche method) or smallest balance first (snowball) for motivation.",
      "Build a mini emergency fund ($1000) before aggressive payoff.",
      "Negotiate lower interest rates — a single call can save hundreds.",
      "Track your total debt monthly to see progress and stay motivated.",
    ],
  },
  {
    id: "custom",
    name: "Custom",
    emoji: "⚙️",
    description: "Start with the classic 5-bucket setup",
    bucketCount: 5,
    buckets: [
      { name: "Living", key: "LIVING", percentage: 25, color: "#3b82f6", emoji: "🏠" },
      { name: "Skills", key: "SKILLS", percentage: 25, color: "#8b5cf6", emoji: "🧠" },
      { name: "Business", key: "BUSINESS", percentage: 30, color: "#f59e0b", emoji: "💼" },
      { name: "Reserve", key: "RESERVE", percentage: 10, color: "#10b981", emoji: "🛡️" },
      { name: "Investment", key: "INVESTMENT", percentage: 10, color: "#ef4444", emoji: "📈" },
    ],
    categories: {
      LIVING: ["Rent", "Food", "Transport", "Entertainment", "Personal Care", "Software Subscriptions", "Gear/Equipment"],
      SKILLS: ["Online Courses", "Books", "Mentorship", "Certifications", "Portfolio Investment", "Premium Tools"],
      BUSINESS: ["Content Production", "Ads/Marketing", "Funnels", "Product Development", "Outsourcing", "Automation Tools"],
      RESERVE: ["Emergency Savings"],
      INVESTMENT: ["CETES", "ETFs", "Stocks", "Crypto"],
    },
    tips: [
      "Customize your buckets to match your priorities.",
      "Review your allocation percentages monthly as your situation changes.",
      "Use the 50/30/20 rule as a starting point if unsure.",
      "Track consistently — even imperfect tracking beats none.",
    ],
  },
];

export const PROFILE_MODIFIERS: ProfileModifier[] = [
  {
    id: "has-children",
    label: "I have children",
    emoji: "👶",
    apply: (buckets) => {
      const result = buckets.map((b) => ({ ...b }));
      // +5% to largest/essentials bucket, -5% lifestyle
      const essentials = result.find((b) =>
        ["ESSENTIALS", "FAMILY", "LIVING"].includes(b.key)
      );
      const lifestyle = result.find((b) =>
        ["LIFESTYLE", "FUN"].includes(b.key)
      );
      if (essentials && lifestyle) {
        const shift = Math.min(5, lifestyle.percentage);
        essentials.percentage += shift;
        lifestyle.percentage -= shift;
      }
      return result;
    },
  },
  {
    id: "has-debt",
    label: "I'm paying off debt",
    emoji: "💳",
    apply: (buckets) => {
      const result = buckets.map((b) => ({ ...b }));
      const existing = result.find((b) => b.key === "DEBT_PAYOFF");
      if (existing) {
        // Enlarge existing debt bucket by 10%, reduce others proportionally
        const extraPercent = 10;
        const othersTotal = result
          .filter((b) => b.key !== "DEBT_PAYOFF")
          .reduce((sum, b) => sum + b.percentage, 0);
        for (const b of result) {
          if (b.key === "DEBT_PAYOFF") {
            b.percentage += extraPercent;
          } else {
            b.percentage -= Math.round((b.percentage / othersTotal) * extraPercent);
          }
        }
      } else {
        // Add new debt bucket at 10%, reduce others proportionally
        const debtPct = 10;
        const currentTotal = result.reduce((sum, b) => sum + b.percentage, 0);
        for (const b of result) {
          b.percentage = Math.round(b.percentage * ((currentTotal - debtPct) / currentTotal));
        }
        result.push({
          name: "Debt Payoff",
          key: "DEBT_PAYOFF",
          percentage: debtPct,
          color: "#ef4444",
          emoji: "🎯",
        });
      }
      return normalizeBuckets(result);
    },
  },
  {
    id: "married",
    label: "I'm married",
    emoji: "💍",
    apply: (buckets) => {
      const result = buckets.map((b) => ({ ...b }));
      const living = result.find((b) =>
        ["LIVING", "ESSENTIALS", "FAMILY"].includes(b.key)
      );
      const savings = result.find((b) =>
        ["SAVINGS", "RESERVE", "EMERGENCY"].includes(b.key)
      );
      if (living && savings) {
        const shift = Math.min(5, living.percentage);
        living.percentage -= shift;
        savings.percentage += shift;
      }
      return result;
    },
  },
  {
    id: "self-employed",
    label: "I'm self-employed",
    emoji: "🏢",
    apply: (buckets) => {
      const result = buckets.map((b) => ({ ...b }));
      const existing = result.find((b) => b.key === "TAX_RESERVE");
      if (existing) {
        return result;
      }
      // Add tax reserve at 10%, reduce others proportionally
      const taxPct = 10;
      const currentTotal = result.reduce((sum, b) => sum + b.percentage, 0);
      for (const b of result) {
        b.percentage = Math.round(b.percentage * ((currentTotal - taxPct) / currentTotal));
      }
      result.push({
        name: "Tax Reserve",
        key: "TAX_RESERVE",
        percentage: taxPct,
        color: "#6366f1",
        emoji: "🏛️",
      });
      return normalizeBuckets(result);
    },
  },
];

export function applyModifiers(
  baseBuckets: BucketTemplate[],
  activeModifierIds: string[]
): BucketTemplate[] {
  let buckets = baseBuckets.map((b) => ({ ...b }));
  for (const modId of activeModifierIds) {
    const modifier = PROFILE_MODIFIERS.find((m) => m.id === modId);
    if (modifier) {
      buckets = modifier.apply(buckets);
    }
  }
  return normalizeBuckets(buckets);
}
