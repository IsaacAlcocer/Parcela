"use client";

import { useEffect, useState } from "react";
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
} from "lucide-react";

interface CommandPaletteProps {
  onAddIncome: () => void;
  onAddExpense: () => void;
}

export function CommandPalette({
  onAddIncome,
  onAddExpense,
}: CommandPaletteProps) {
  const [open, setOpen] = useState(false);
  const router = useRouter();
  const { theme, setTheme } = useTheme();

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

          <CommandGroup heading="Navigation">
            <CommandItem
              onSelect={() => runCommand(() => router.push("/"))}
            >
              <LayoutDashboard />
              <span>Dashboard</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => router.push("/income"))}
            >
              <DollarSign />
              <span>Income</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => router.push("/expenses"))}
            >
              <Receipt />
              <span>Expenses</span>
            </CommandItem>
            <CommandItem
              onSelect={() =>
                runCommand(() => router.push("/subscriptions"))
              }
            >
              <CreditCard />
              <span>Subscriptions</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => router.push("/analytics"))}
            >
              <BarChart3 />
              <span>Analytics</span>
            </CommandItem>
            <CommandItem
              onSelect={() => runCommand(() => router.push("/settings"))}
            >
              <Settings />
              <span>Settings</span>
            </CommandItem>
          </CommandGroup>

          <CommandSeparator />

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
