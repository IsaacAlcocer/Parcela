"use client";

import { useFetch } from "@/lib/hooks";
import { Button } from "@/components/ui/button";
import { useCurrency } from "@/lib/currency-context";
import { ExpenseTemplateType } from "@/types";
import { ExpensePrefill } from "@/components/modals/add-expense-modal";
import { Zap, X } from "lucide-react";
import { toast } from "sonner";

interface TemplateQuickAddProps {
  onSelect: (prefill: ExpensePrefill) => void;
}

export function TemplateQuickAdd({ onSelect }: TemplateQuickAddProps) {
  const { format: formatMXN } = useCurrency();
  const { data: templates, refetch } = useFetch<ExpenseTemplateType[]>("/api/templates");

  if (!templates || templates.length === 0) return null;

  async function handleRemove(id: string) {
    try {
      await fetch(`/api/templates?id=${id}`, { method: "DELETE" });
      refetch();
    } catch {
      toast.error("Failed to remove template");
    }
  }

  return (
    <div className="flex items-center gap-2 overflow-x-auto pb-1">
      <Zap className="h-4 w-4 shrink-0 text-muted-foreground" />
      {templates.map((t) => (
        <button
          key={t.id}
          className="group relative shrink-0 rounded-full border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted hover:border-primary"
          onClick={() =>
            onSelect({
              amount: t.amount,
              bucket: t.bucket,
              category: t.category,
              description: t.description,
            })
          }
        >
          {t.name} · {formatMXN(t.amount)}
          <button
            onClick={(e) => {
              e.stopPropagation();
              handleRemove(t.id);
            }}
            className="absolute -right-1 -top-1 hidden h-4 w-4 items-center justify-center rounded-full bg-destructive text-destructive-foreground group-hover:flex"
          >
            <X className="h-2.5 w-2.5" />
          </button>
        </button>
      ))}
    </div>
  );
}
