export type BucketKey = string;

export type RecurringFrequency = "WEEKLY" | "BIWEEKLY" | "MONTHLY" | "YEARLY";

export type SubscriptionFrequency = "MONTHLY" | "YEARLY";

export interface BucketConfigType {
  id: string;
  name: string;
  key: BucketKey;
  percentage: number;
  targetAmount: number | null;
  color: string;
  emoji: string;
  sortOrder: number;
}

export interface IncomeType {
  id: string;
  amount: number;
  source: string;
  date: string;
  notes: string | null;
  allocations: AllocationType[];
}

export interface AllocationType {
  id: string;
  incomeId: string;
  bucket: BucketKey;
  amount: number;
  remaining: number;
}

export interface ExpenseType {
  id: string;
  amount: number;
  bucket: BucketKey;
  category: string;
  description: string;
  date: string;
  isRecurring: boolean;
  recurringFrequency: RecurringFrequency | null;
  nextDueDate: string | null;
}

export interface SubscriptionType {
  id: string;
  name: string;
  amount: number;
  bucket: BucketKey;
  frequency: SubscriptionFrequency;
  nextBillingDate: string;
  isActive: boolean;
  category: string;
  notes: string | null;
}

export interface BucketSummary {
  key: BucketKey;
  name: string;
  emoji: string;
  color: string;
  percentage: number;
  allocated: number;
  spent: number;
  subscriptionCost: number;
  remaining: number;
  targetAmount: number | null;
}

export interface MonthlyTrend {
  month: string;
  income: number;
  expenses: number;
}

export interface CategorySpending {
  category: string;
  amount: number;
  bucket: BucketKey;
}

export interface AnomalyType {
  category: string;
  bucket: string;
  currentSpend: number;
  avgSpend: number;
  percentIncrease: number;
}

export interface FundProjection {
  bucketKey: string;
  name: string;
  emoji: string;
  current: number;
  target: number;
  monthsToTarget: number | null;
  avgMonthlySavings: number;
}

export interface SpendingVelocity {
  budgetUsedPercent: number;
  monthElapsedPercent: number;
  status: "on-track" | "ahead" | "behind";
}

export interface SeasonalContext {
  currentSeason: string;
  emoji: string;
  suggestion: string;
  upcomingEvent: string | null;
  budgetTip: string;
}

export interface InsightsData {
  anomalies: AnomalyType[];
  fundProjections: FundProjection[];
  subscriptionImpact: {
    annualCost: number;
    avgIncome: number;
    percentOfIncome: number;
  };
  velocity: SpendingVelocity;
  seasonalSuggestion: string | null;
  seasonalContext?: SeasonalContext;
}

export interface WeeklySummary {
  thisWeekTotal: number;
  lastWeekTotal: number;
  percentChange: number;
}

export interface ExpenseTemplateType {
  id: string;
  name: string;
  amount: number;
  bucket: string;
  category: string;
  description: string;
  isRecurring: boolean;
  recurringFrequency: string | null;
}
