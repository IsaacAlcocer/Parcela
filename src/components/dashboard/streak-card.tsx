"use client";

import { Card, CardContent } from "@/components/ui/card";
import { Flame } from "lucide-react";
import { cn } from "@/lib/utils";

interface StreakCardProps {
  lastExpenseDates: string[];
}

export function StreakCard({ lastExpenseDates }: StreakCardProps) {
  // Calculate streak from today backwards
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

  const getMessage = () => {
    if (streak === 0) return "Log an expense today to start your streak!";
    if (streak <= 2) return "Good start! Keep tracking daily.";
    if (streak <= 6) return "Nice streak! You're building a habit.";
    if (streak <= 13) return "Amazing! A full week of tracking.";
    return "Incredible! You're a tracking master.";
  };

  return (
    <Card>
      <CardContent className="py-4">
        <div className="flex items-center gap-3">
          <div className={cn(
            "flex h-10 w-10 shrink-0 items-center justify-center rounded-full",
            streak > 0 ? "bg-orange-500/10" : "bg-muted"
          )}>
            <Flame className={cn("h-5 w-5", streak > 0 ? "text-orange-500" : "text-muted-foreground")} />
          </div>
          <div className="flex-1">
            <div className="flex items-baseline gap-1">
              <span className="text-lg font-bold">{streak}</span>
              <span className="text-xs text-muted-foreground">day streak</span>
            </div>
            <p className="text-[11px] text-muted-foreground">{getMessage()}</p>
          </div>
        </div>
        <div className="mt-3 flex justify-between gap-1">
          {last7Days.map((day) => (
            <div key={day.date} className="flex flex-col items-center gap-1">
              <div
                className={cn(
                  "h-2 w-2 rounded-full",
                  day.hasData ? "bg-orange-500" : "bg-muted"
                )}
              />
              <span className="text-[9px] text-muted-foreground">{day.label}</span>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
