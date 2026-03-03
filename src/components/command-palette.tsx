"use client";

import { useEffect, useState, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
} from "@/components/ui/command";
import {
  LayoutDashboard,
  DollarSign,
  Receipt,
  CreditCard,
  BarChart3,
  Settings,
  Plus,
  Sun,
  Moon,
  CalendarCheck,
  RefreshCcw,
  Sparkles,
} from "lucide-react";

interface CommandPaletteProps {
  onAddIncome: () => void;
  onAddExpense: () => void;
}

/** Returns contextual suggestions based on time of day and day of month */
function getContextualActions(): Array<{ label: string; description: string; icon: typeof Sparkles }> {
  const now = new Date();
  const hour = now.getHours();
  const dayOfMonth = now.getDate();
  const dayOfWeek = now.getDay();
  const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  const actions: Array<{ label: string; description: string; icon: typeof Sparkles }> = [];

  // Monday morning
  if (dayOfWeek === 1 && hour < 12) {
    actions.push({ label: "Log weekend expenses", description: "Catch up on what you spent over the weekend", icon: CalendarCheck });
  }

  // End of month (last 3 days)
  if (dayOfMonth >= daysInMonth - 2) {
    actions.push({ label: "Review month & rollover", description: "Check your buckets before the month resets", icon: RefreshCcw });
  }

  // First of the month
  if (dayOfMonth <= 3) {
    actions.push({ label: "Add this month's income", description: "Start the month by recording your salary or revenue", icon: DollarSign });
  }

  // Payday (15th or last day)
  if (dayOfMonth === 15 || dayOfMonth === daysInMonth) {
    actions.push({ label: "Record payday income", description: "It's payday — log your income and allocate to buckets", icon: DollarSign });
  }

  // Friday evening
  if (dayOfWeek === 5 && hour >= 17) {
    actions.push({ label: "Quick weekend budget check", description: "See what's left before the weekend", icon: Sparkles });
  }

  // Morning routine
  if (hour >= 7 && hour <= 9) {
    actions.push({ label: "Log yesterday's expenses", description: "Start the day by catching up on yesterday", icon: Receipt });
  }

  return actions;
}

export function CommandPalette({
  onAddIncome,
  onAddExpense,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { theme, setTheme } = useTheme();

  const contextualActions = useMemo(() => getContextualActions(), []);

  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "k" && (e.metaKey || e.ctrlKey)) {
        e.preventDefault();
        setOpen((open) => !open);
      }
    };
    document.addEventListener("keydown", down);
    return () => document.removeEventListener("keydown", down);
  }, []);

  const runCommand = (command: () => void) => {
    setOpen(false);
    command();
  };

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="inline-flex items-center gap-2 rounded-md border border-input bg-background px-3 py-1.5 text-sm text-muted-foreground shadow-sm hover:bg-accent hover:text-accent-foreground transition-colors"
      >
        Search...
        <kbd className="pointer-events-none inline-flex h-5 select-none items-center gap-1 rounded border bg-muted px-1.5 font-mono text-[10px] font-medium text-muted-foreground">
          <span className="text-xs">⌘</span>K
        </kbd>
      </button>

      <CommandDialog open={open} onOpenChange={setOpen}>
        <CommandInput placeholder="Type a command or search..." />
        <CommandList>
          <CommandEmpty>No results found.</CommandEmpty>

          {/* Contextual suggestions — only show if there are any */}
          {contextualActions.length > 0 && (
            <>
              <CommandGroup heading="Suggested right now">
                {contextualActions.map((action) => (
                  <CommandItem
                    key={action.label}
                    onSelect={() => {
                      if (action.label.toLowerCase().includes("income")) {
                        runCommand(onAddIncome);
                      } else if (action.label.toLowerCase().includes("expense")) {
                        runCommand(onAddExpense);
                      } else {
                        runCommand(() => router.push("/"));
                      }
                    }}
                  >
                    <action.icon />
                    <div>
                      <span>{action.label}</span>
                      <p className="text-[10px] text-muted-foreground">{action.description}</p>
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
              <CommandSeparator />
            </>
          )}

          <CommandGroup heading="Quick Actions">
            <CommandItem onSelect={() => runCommand(onAddIncome)}>
              <Plus />
              <DollarSign />
              <span>Add Income</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(onAddExpense)}>
              <Plus />
              <Receipt />
              <span>Add Expense</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Navigation">
            <CommandItem onSelect={() => runCommand(() => router.push("/"))}>
              <LayoutDashboard />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => router.push("/income"))}>
              <DollarSign />
              <span>Income</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => router.push("/expenses"))}>
              <Receipt />
              <span>Expenses</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => router.push("/subscriptions"))}>
              <CreditCard />
              <span>Subscriptions</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => router.push("/analytics"))}>
              <BarChart3 />
              <span>Analytics</span>
            </CommandItem>
            <CommandItem onSelect={() => runCommand(() => router.push("/settings"))}>
              <Settings />
              <span>Settings</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

          <CommandGroup heading="Theme">
            <CommandItem
              onSelect={() =>
                runCommand(() =>
                  setTheme(theme === "dark" ? "light" : "dark")
                )
              }
            >
              {theme === "dark" ? <Sun /> : <Moon />}
              <span>
                Toggle {theme === "dark" ? "Light" : "Dark"} Mode
              </span>
            </CommandItem>
          </CommandGroup>
        </CommandList>
      </CommandDialog>
    </>
  );
}
