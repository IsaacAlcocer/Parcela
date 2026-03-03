"use client";

import { Button } from "@/components/ui/button";
import { LucideIcon } from "lucide-react";
import { motion } from "framer-motion";

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  /** Profile-specific hint for personalized copy */
  profileHint?: string;
}

/** Profile-aware empty state microcopy variants */
const PROFILE_DESCRIPTIONS: Record<string, Record<string, string>> = {
  expenses: {
    student: "No expenses yet. Start with your essentials — rent, food, transport.",
    employee: "Track your first expense. Even a coffee counts toward building awareness.",
    entrepreneur: "No expenses logged yet. Separating business and personal starts here.",
    investor: "Nothing tracked yet. Keeping expenses lean is how you free up capital to invest.",
    parent: "No expenses yet. Tracking family spending helps you plan for what matters most.",
    "debt-fighter": "Ready to fight? Log your first expense and see where your money really goes.",
    default: "No expenses yet. Add your first one to start seeing where your money goes.",
  },
  income: {
    student: "No income recorded. Log your scholarship, part-time job, or freelance gig.",
    employee: "Add your salary or side income to see how your buckets fill up.",
    entrepreneur: "Track your revenue streams. Irregular income is easier to manage when you see it.",
    investor: "Log your income — dividends, salary, or side projects all count.",
    parent: "Add household income to start planning your family budget.",
    "debt-fighter": "Log your income first. Knowing exactly what you earn is step one to getting free.",
    default: "No income recorded yet. Add your first income to start allocating to buckets.",
  },
  subscriptions: {
    student: "No subscriptions tracked. Even Spotify and iCloud add up — log them here.",
    employee: "Track your recurring services. Most people underestimate subscription spending by 40%.",
    entrepreneur: "Business tools add up fast. Track them here to keep your SaaS spending in check.",
    investor: "Every subscription is a recurring cost eating into your investment capacity.",
    parent: "Streaming, insurance, daycare — track all recurring family costs here.",
    "debt-fighter": "Subscriptions are silent budget killers. Log them to find what you can cut.",
    default: "No subscriptions tracked yet. Add recurring expenses to see their impact on your budget.",
  },
};

export function EmptyState({
  icon: Icon,
  title,
  description,
  actionLabel,
  onAction,
  profileHint,
}: EmptyStateProps) {
  // Try to find a profile-specific description
  let finalDescription = description;
  if (profileHint) {
    const [context, profileId] = profileHint.split(":");
    if (context && profileId && PROFILE_DESCRIPTIONS[context]) {
      finalDescription = PROFILE_DESCRIPTIONS[context][profileId] || PROFILE_DESCRIPTIONS[context].default || description;
    }
  }

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center py-12 px-4 text-center"
    >
      <motion.div
        className="flex h-16 w-16 items-center justify-center rounded-full bg-muted mb-4"
        initial={{ scale: 0.8 }}
        animate={{ scale: 1 }}
        transition={{ type: "spring", stiffness: 300, damping: 20 }}
      >
        <Icon className="h-8 w-8 text-muted-foreground" />
      </motion.div>
      <h3 className="text-lg font-semibold mb-1">{title}</h3>
      <p className="text-sm text-muted-foreground max-w-sm mb-6 leading-relaxed">
        {finalDescription}
      </p>
      {actionLabel && onAction && (
        <Button onClick={onAction} size="sm">
          {actionLabel}
        </Button>
      )}
    </motion.div>
  );
}
