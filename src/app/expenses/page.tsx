"use client";

import { useState, useMemo, useRef } from "react";
import { useFetch } from "@/lib/hooks";
import { AddExpenseModal } from "@/components/modals/add-expense-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Badge } from "@/components/ui/badge";
import { EmptyState } from "@/components/ui/empty-state";
import { ExpensesPageSkeleton } from "@/components/ui/page-skeletons";
import { formatDate } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { Plus, Pencil, Trash2, RefreshCw, Search, Receipt, ChevronLeft, ChevronRight } from "lucide-react";
import { ExpenseType, BucketConfigType, BucketSummary } from "@/types";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 15;

export default function ExpensesPage() {
  const [bucketFilter, setBucketFilter] = useState("all");
  const [recurringFilter, setRecurringFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const [editExpense, setEditExpense] = useState<ExpenseType | null>(null);
  const undoRef = useRef<Record<string, boolean>>({});
  const { format: formatMXN } = useCurrency();

  const query = new URLSearchParams();
  if (bucketFilter !== "all") query.set("bucket", bucketFilter);
  if (recurringFilter !== "all") query.set("recurring", recurringFilter);

  const { data: expenses, loading, refetch } = useFetch<ExpenseType[]>(
    `/api/expenses?${query.toString()}`,
    [bucketFilter, recurringFilter]
  );
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");
  const { data: dashData } = useFetch<{ bucketSummaries: BucketSummary[] }>("/api/dashboard");

  const [modalOpen, setModalOpen] = useState(false);

  const bucketMap = (buckets || []).reduce(
    (acc, b) => ({ ...acc, [b.key]: b }),
    {} as Record<string, BucketConfigType>
  );

  // Client-side search and date filter
  const filteredExpenses = useMemo(() => {
    if (!expenses) return [];
    let filtered = [...expenses];

    if (dateFilter !== "all") {
      const now = new Date();
      if (dateFilter === "this-month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        filtered = filtered.filter((e) => new Date(e.date) >= start);
      } else if (dateFilter === "last-month") {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        filtered = filtered.filter((e) => {
          const d = new Date(e.date);
          return d >= start && d <= end;
        });
      } else if (dateFilter === "last-3") {
        const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        filtered = filtered.filter((e) => new Date(e.date) >= start);
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((e) =>
        e.description.toLowerCase().includes(q) ||
        e.category.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [expenses, dateFilter, searchQuery]);

  const totalPages = Math.ceil(filteredExpenses.length / ITEMS_PER_PAGE);
  const paginatedExpenses = filteredExpenses.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );
  const totalSpent = filteredExpenses.reduce((sum, e) => sum + e.amount, 0);

  function handleDelete(id: string, description: string, amount: number) {
    const key = `delete-${id}`;
    undoRef.current[key] = false;
    toast(`"${description}" (${formatMXN(amount)}) deleted`, {
      action: {
        label: "Undo",
        onClick: () => { undoRef.current[key] = true; },
      },
      duration: 5000,
      onDismiss: async () => {
        if (undoRef.current[key]) {
          delete undoRef.current[key];
          return;
        }
        delete undoRef.current[key];
        try {
          await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
          refetch();
        } catch {
          toast.error("Failed to delete");
        }
      },
      onAutoClose: async () => {
        if (undoRef.current[key]) {
          delete undoRef.current[key];
          return;
        }
        delete undoRef.current[key];
        try {
          await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
          refetch();
        } catch {
          toast.error("Failed to delete");
        }
      },
    });
  }

  if (loading) {
    return <ExpensesPageSkeleton />;
  }

  const hasAnyExpenses = expenses && expenses.length > 0;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            {filteredExpenses.length} expenses totaling {formatMXN(totalSpent)}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Search and Filters */}
      {hasAnyExpenses && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by description or category..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={dateFilter} onValueChange={(v) => { setDateFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="this-month">This month</SelectItem>
              <SelectItem value="last-month">Last month</SelectItem>
              <SelectItem value="last-3">Last 3 months</SelectItem>
            </SelectContent>
          </Select>
          <Select value={bucketFilter} onValueChange={(v) => { setBucketFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-36">
              <SelectValue placeholder="All buckets" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All buckets</SelectItem>
              {(buckets || []).map((b) => (
                <SelectItem key={b.key} value={b.key}>
                  {b.emoji} {b.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
          <Select value={recurringFilter} onValueChange={(v) => { setRecurringFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-32">
              <SelectValue placeholder="All types" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All types</SelectItem>
              <SelectItem value="true">Recurring</SelectItem>
              <SelectItem value="false">One-time</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {!hasAnyExpenses ? (
        <Card>
          <EmptyState
            icon={Receipt}
            title="No expenses tracked yet"
            description="Start logging your purchases to see where your money goes. Each expense is assigned to a bucket so you always know your remaining budget."
            actionLabel="Add Your First Expense"
            onAction={() => setModalOpen(true)}
          />
        </Card>
      ) : filteredExpenses.length === 0 ? (
        <Card>
          <EmptyState
            icon={Search}
            title="No matching expenses"
            description="Try adjusting your search, date range, or filter criteria."
          />
        </Card>
      ) : (
        <>
          {/* Desktop Table */}
          <Card className="hidden md:block">
            <CardContent className="p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Date</TableHead>
                    <TableHead>Description</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Bucket</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead className="w-16"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedExpenses.map((expense) => {
                    const b = bucketMap[expense.bucket];
                    return (
                      <TableRow key={expense.id}>
                        <TableCell className="text-sm">
                          {formatDate(expense.date)}
                        </TableCell>
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <span className="text-sm">{expense.description}</span>
                            {expense.isRecurring && (
                              <RefreshCw className="h-3 w-3 text-muted-foreground" aria-label="Recurring expense" />
                            )}
                          </div>
                        </TableCell>
                        <TableCell>
                          <span className="text-sm text-muted-foreground">
                            {expense.category}
                          </span>
                        </TableCell>
                        <TableCell>
                          <Badge
                            variant="outline"
                            className="text-xs"
                            style={{ borderColor: b?.color, color: b?.color }}
                          >
                            {b?.emoji} {b?.name}
                          </Badge>
                        </TableCell>
                        <TableCell className="text-right font-mono text-sm">
                          {formatMXN(expense.amount)}
                        </TableCell>
                        <TableCell>
                          <div className="flex gap-1">
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8"
                              onClick={() => {
                                setEditExpense(expense);
                                setModalOpen(true);
                              }}
                              aria-label={`Edit expense: ${expense.description}`}
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </Button>
                            <Button
                              variant="ghost"
                              size="icon"
                              className="h-8 w-8 text-destructive hover:text-destructive"
                              onClick={() => handleDelete(expense.id, expense.description, expense.amount)}
                              aria-label={`Delete expense: ${expense.description}`}
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </Button>
                          </div>
                        </TableCell>
                      </TableRow>
                    );
                  })}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {paginatedExpenses.map((expense) => {
              const b = bucketMap[expense.bucket];
              return (
                <Card key={expense.id}>
                  <CardContent className="p-4">
                    <div className="flex items-start justify-between">
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <p className="font-medium truncate">{expense.description}</p>
                          {expense.isRecurring && (
                            <RefreshCw className="h-3 w-3 shrink-0 text-muted-foreground" />
                          )}
                        </div>
                        <p className="text-xs text-muted-foreground">{formatDate(expense.date)}</p>
                      </div>
                      <p className="text-base font-bold font-mono ml-3">{formatMXN(expense.amount)}</p>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className="text-xs"
                        style={{ borderColor: b?.color, color: b?.color }}
                      >
                        {b?.emoji} {b?.name}
                      </Badge>
                      <span className="text-xs text-muted-foreground">{expense.category}</span>
                    </div>
                    <div className="mt-3 flex justify-end gap-1 border-t border-border pt-2">
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs"
                        onClick={() => {
                          setEditExpense(expense);
                          setModalOpen(true);
                        }}
                      >
                        <Pencil className="mr-1 h-3 w-3" />
                        Edit
                      </Button>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="h-8 text-xs text-destructive hover:text-destructive"
                        onClick={() => handleDelete(expense.id, expense.description, expense.amount)}
                      >
                        <Trash2 className="mr-1 h-3 w-3" />
                        Delete
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * ITEMS_PER_PAGE + 1}-{Math.min(page * ITEMS_PER_PAGE, filteredExpenses.length)} of {filteredExpenses.length}
              </p>
              <div className="flex gap-1">
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  size="icon"
                  className="h-8 w-8"
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          )}
        </>
      )}

      <AddExpenseModal
        open={modalOpen}
        onOpenChange={(open) => {
          setModalOpen(open);
          if (!open) setEditExpense(null);
        }}
        onSuccess={refetch}
        bucketSummaries={dashData?.bucketSummaries}
        editExpense={editExpense}
      />
    </div>
  );
}
