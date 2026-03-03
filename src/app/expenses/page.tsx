"use client";

import { useState } from "react";
import { useFetch } from "@/lib/hooks";
import { AddExpenseModal } from "@/components/modals/add-expense-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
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
import { formatMXN, formatDate } from "@/lib/utils";
import { Plus, Trash2, RefreshCw } from "lucide-react";
import { ExpenseType, BucketConfigType, BucketSummary } from "@/types";
import { toast } from "sonner";

export default function ExpensesPage() {
  const [bucketFilter, setBucketFilter] = useState("all");
  const [recurringFilter, setRecurringFilter] = useState("all");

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

  async function handleDelete(id: string) {
    if (!confirm("Delete this expense?")) return;
    try {
      await fetch(`/api/expenses?id=${id}`, { method: "DELETE" });
      toast.success("Expense deleted");
      refetch();
    } catch {
      toast.error("Failed to delete");
    }
  }

  const totalSpent = (expenses || []).reduce((sum, e) => sum + e.amount, 0);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Expenses</h1>
          <p className="text-sm text-muted-foreground">
            {expenses?.length || 0} expenses totaling {formatMXN(totalSpent)}
          </p>
        </div>
        <Button onClick={() => setModalOpen(true)} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add Expense
        </Button>
      </div>

      {/* Filters */}
      <div className="flex gap-3">
        <Select value={bucketFilter} onValueChange={setBucketFilter}>
          <SelectTrigger className="w-40">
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

        <Select value={recurringFilter} onValueChange={setRecurringFilter}>
          <SelectTrigger className="w-40">
            <SelectValue placeholder="All types" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All types</SelectItem>
            <SelectItem value="true">Recurring</SelectItem>
            <SelectItem value="false">One-time</SelectItem>
          </SelectContent>
        </Select>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : !expenses?.length ? (
            <div className="p-8 text-center text-muted-foreground">
              No expenses found. Add your first one!
            </div>
          ) : (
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
                {expenses.map((expense) => {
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
                            <RefreshCw className="h-3 w-3 text-muted-foreground" />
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
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleDelete(expense.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AddExpenseModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={refetch}
        bucketSummaries={dashData?.bucketSummaries}
      />
    </div>
  );
}
