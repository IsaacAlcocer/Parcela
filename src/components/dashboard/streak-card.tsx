"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";
import { motion } from "framer-motion";

interface StreakCardProps {
  lastExpenseDates: string[];
  /** Average daily spending during streak days vs non-streak days (optional) */
  spendingComparison?: {
    streakDayAvg: number;
    nonStreakDayAvg: number;
  };
}

export function StreakCard({ lastExpenseDates, spendingComparison }: StreakCardProps) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const dateSet = new Set(
    lastExpenseDates.map((d) => {
      const date = new Date(d);
      date.setHours(0, 0, 0, 0);
      return date.toISOString().split("T")[0];
    })
  );

  let streak = 0;
  const checkDate = new Date(today);
  while (dateSet.has(checkDate.toISOString().split("T")[0])) {
    streak++;
    checkDate.setDate(checkDate.getDate() - 1);
  }

  // Tracking consistency over last 30 days
  const last30 = Array.from({ length: 30 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    return dateSet.has(d.toISOString().split("T")[0]);
  });
  const trackedDays = last30.filter(Boolean).length;
  const consistencyPct = Math.round((trackedDays / 30) * 100);

  // Last 7 days for dot display
  const last7Days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date(today);
    d.setDate(d.getDate() - (6 - i));
    return {
      date: d.toISOString().split("T")[0],
      hasData: dateSet.has(d.toISOString().split("T")[0]),
      label: d.toLocaleDateString("en-US", { weekday: "narrow" }),
    };
  });

  const getMessage = (): string => {
    if (streak === 0) return "Log an expense today to start your streak.";

    // Connect streak to outcomes
    if (spendingComparison) {
      const { streakDayAvg, nonStreakDayAvg } = spendingComparison;
      if (nonStreakDayAvg > 0 && streakDayAvg < nonStreakDayAvg) {
        const pctLower = Math.round(((nonStreakDayAvg - streakDayAvg) / nonStreakDayAvg) * 100);
        return `On tracking days, you spend ${pctLower}% less on average. Your streak is saving you money.`;
      }
    }

    // Consistency-based messages
    if (consistencyPct >= 90) return `${trackedDays}/30 days tracked this month. Your consistency is driving better spending awareness.`;
    if (consistencyPct >= 70) return `${trackedDays} out of 30 days tracked. People who track 90%+ of days tend to spend 15-20% less.`;
    if (streak >= 7) return `A full week of tracking! Consistent trackers catch impulse spending faster.`;
    if (streak >= 3) return `${streak} days strong. You're building the awareness that leads to better decisions.`;
    return "Good start. Tracking daily makes patterns visible — that's the first step.";
  };

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center gap-3">
          <motion.div
            className={cn(
              "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
              streak > 0 ? "bg-orange-500/10" : "bg-muted"
            )}
            animate={streak > 6 ? { scale: [1, 1.05, 1] } : {}}
            transition={{ repeat: Infinity, duration: 2, ease: "easeInOut" }}
          >
            <Flame className={cn("h-5 w-5", streak > 0 ? "text-orange-500" : "text-muted-foreground")} />
          </motion.div>
          <div className="flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold font-numbers">{streak}</span>
              <span className="text-xs text-muted-foreground">day streak</span>
              {consistencyPct >= 70 && (
                <span className="text-[10px] text-orange-500/70 ml-auto font-numbers">
                  {consistencyPct}% monthly
                </span>
              )}
            </div>
            <p className="text-[11px] text-muted-foreground leading-relaxed">{getMessage()}</p>
          </div>
        </div>
        <div className="mt-3 flex justify-between gap-1">
          {last7Days.map((day, i) => (
            <motion.div
              key={day.date}
              className="flex flex-col items-center gap-1"
              initial={{ opacity: 0, y: 4 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
            >
              <div
                className={cn(
                  "h-2.5 w-2.5 rounded-full transition-colors",
                  day.hasData ? "bg-orange-500" : "bg-muted"
                )}
              />
              <span className="text-[9px] text-muted-foreground">{day.label}</span>
            </motion.div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
