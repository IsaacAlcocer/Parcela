"use client";

import { useState, useMemo, useRef } from "react";
import { useFetch } from "@/lib/hooks";
import { AddIncomeModal } from "@/components/modals/add-income-modal";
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
import { IncomePageSkeleton } from "@/components/ui/page-skeletons";
import { formatDate } from "@/lib/utils";
import { useCurrency } from "@/lib/currency-context";
import { Plus, Pencil, Trash2, Search, DollarSign, ChevronLeft, ChevronRight } from "lucide-react";
import { IncomeType, BucketConfigType } from "@/types";
import { toast } from "sonner";

const ITEMS_PER_PAGE = 10;

export default function IncomePage() {
  const { data: incomes, loading, refetch } = useFetch<IncomeType[]>("/api/income");
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<IncomeType | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [dateFilter, setDateFilter] = useState("all");
  const [page, setPage] = useState(1);
  const undoRef = useRef<Record<string, boolean>>({});
  const { format: formatMXN } = useCurrency();

  const bucketMap = (buckets || []).reduce(
    (acc, b) => ({ ...acc, [b.key]: b }),
    {} as Record<string, BucketConfigType>
  );

  const filteredIncomes = useMemo(() => {
    if (!incomes) return [];
    let filtered = [...incomes];

    if (dateFilter !== "all") {
      const now = new Date();
      if (dateFilter === "this-month") {
        const start = new Date(now.getFullYear(), now.getMonth(), 1);
        filtered = filtered.filter((i) => new Date(i.date) >= start);
      } else if (dateFilter === "last-month") {
        const start = new Date(now.getFullYear(), now.getMonth() - 1, 1);
        const end = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59);
        filtered = filtered.filter((i) => {
          const d = new Date(i.date);
          return d >= start && d <= end;
        });
      } else if (dateFilter === "last-3") {
        const start = new Date(now.getFullYear(), now.getMonth() - 2, 1);
        filtered = filtered.filter((i) => new Date(i.date) >= start);
      }
    }

    if (searchQuery) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter((i) =>
        i.source.toLowerCase().includes(q) ||
        i.notes?.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [incomes, dateFilter, searchQuery]);

  const totalPages = Math.ceil(filteredIncomes.length / ITEMS_PER_PAGE);
  const paginatedIncomes = filteredIncomes.slice(
    (page - 1) * ITEMS_PER_PAGE,
    page * ITEMS_PER_PAGE
  );
  const totalAmount = filteredIncomes.reduce((sum, i) => sum + i.amount, 0);

  function handleDelete(id: string, source: string, amount: number) {
    const key = `delete-${id}`;
    undoRef.current[key] = false;
    toast(`"${source}" (${formatMXN(amount)}) deleted`, {
      action: {
        label: "Undo",
        onClick: () => { undoRef.current[key] = true; },
      },
      duration: 5000,
      onDismiss: async () => {
        if (undoRef.current[key]) { delete undoRef.current[key]; return; }
        delete undoRef.current[key];
        try { await fetch(`/api/income?id=${id}`, { method: "DELETE" }); refetch(); }
        catch { toast.error("Failed to delete"); }
      },
      onAutoClose: async () => {
        if (undoRef.current[key]) { delete undoRef.current[key]; return; }
        delete undoRef.current[key];
        try { await fetch(`/api/income?id=${id}`, { method: "DELETE" }); refetch(); }
        catch { toast.error("Failed to delete"); }
      },
    });
  }

  if (loading) {
    return <IncomePageSkeleton />;
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Income</h1>
          <p className="text-sm text-muted-foreground">
            {filteredIncomes.length} entries totaling {formatMXN(totalAmount)}
          </p>
        </div>
        <Button onClick={() => { setEditData(null); setModalOpen(true); }} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add Income
        </Button>
      </div>

      {/* Search and Filters */}
      {(incomes && incomes.length > 0) && (
        <div className="flex flex-col gap-3 sm:flex-row">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by source or notes..."
              value={searchQuery}
              onChange={(e) => { setSearchQuery(e.target.value); setPage(1); }}
              className="pl-9"
            />
          </div>
          <Select value={dateFilter} onValueChange={(v) => { setDateFilter(v); setPage(1); }}>
            <SelectTrigger className="w-full sm:w-44">
              <SelectValue placeholder="All time" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All time</SelectItem>
              <SelectItem value="this-month">This month</SelectItem>
              <SelectItem value="last-month">Last month</SelectItem>
              <SelectItem value="last-3">Last 3 months</SelectItem>
            </SelectContent>
          </Select>
        </div>
      )}

      {!incomes?.length ? (
        <Card>
          <EmptyState
            icon={DollarSign}
            title="No income recorded yet"
            description="Start tracking your earnings by adding your first income entry. Parcela will automatically allocate it across your buckets."
            actionLabel="Add Your First Income"
            onAction={() => { setEditData(null); setModalOpen(true); }}
          />
        </Card>
      ) : filteredIncomes.length === 0 ? (
        <Card>
          <EmptyState
            icon={Search}
            title="No results found"
            description="Try adjusting your search or filter criteria."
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
                    <TableHead>Source</TableHead>
                    <TableHead className="text-right">Amount</TableHead>
                    <TableHead>Allocation</TableHead>
                    <TableHead className="w-20"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {paginatedIncomes.map((income) => (
                    <TableRow key={income.id}>
                      <TableCell className="text-sm">
                        {formatDate(income.date)}
                      </TableCell>
                      <TableCell>
                        <div>
                          <p className="text-sm font-medium">{income.source}</p>
                          {income.notes && (
                            <p className="text-xs text-muted-foreground">{income.notes}</p>
                          )}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-mono text-sm">
                        {formatMXN(income.amount)}
                      </TableCell>
                      <TableCell>
                        <div className="flex flex-wrap gap-1">
                          {income.allocations.map((alloc) => {
                            const b = bucketMap[alloc.bucket];
                            return (
                              <Badge
                                key={alloc.id}
                                variant="outline"
                                className="text-[10px] font-mono"
                                style={{ borderColor: b?.color, color: b?.color }}
                              >
                                {b?.emoji} {formatMXN(alloc.amount)}
                              </Badge>
                            );
                          })}
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8"
                            onClick={() => {
                              setEditData(income);
                              setModalOpen(true);
                            }}
                            aria-label={`Edit income from ${income.source}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="icon"
                            className="h-8 w-8 text-destructive hover:text-destructive"
                            onClick={() => handleDelete(income.id, income.source, income.amount)}
                            aria-label={`Delete income from ${income.source}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </CardContent>
          </Card>

          {/* Mobile Card View */}
          <div className="space-y-3 md:hidden">
            {paginatedIncomes.map((income) => (
              <Card key={income.id}>
                <CardContent className="p-4">
                  <div className="flex items-start justify-between">
                    <div className="flex-1 min-w-0">
                      <p className="font-medium truncate">{income.source}</p>
                      <p className="text-xs text-muted-foreground">{formatDate(income.date)}</p>
                      {income.notes && (
                        <p className="text-xs text-muted-foreground mt-1 truncate">{income.notes}</p>
                      )}
                    </div>
                    <p className="text-base font-bold font-mono ml-3">{formatMXN(income.amount)}</p>
                  </div>
                  <div className="mt-3 flex flex-wrap gap-1">
                    {income.allocations.map((alloc) => {
                      const b = bucketMap[alloc.bucket];
                      return (
                        <Badge
                          key={alloc.id}
                          variant="outline"
                          className="text-[10px] font-mono"
                          style={{ borderColor: b?.color, color: b?.color }}
                        >
                          {b?.emoji} {formatMXN(alloc.amount)}
                        </Badge>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex justify-end gap-1 border-t border-border pt-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-8 text-xs"
                      onClick={() => {
                        setEditData(income);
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
                      onClick={() => handleDelete(income.id, income.source, income.amount)}
                    >
                      <Trash2 className="mr-1 h-3 w-3" />
                      Delete
                    </Button>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          {/* Pagination */}
          {totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-muted-foreground">
                Showing {(page - 1) * ITEMS_PER_PAGE + 1}-{Math.min(page * ITEMS_PER_PAGE, filteredIncomes.length)} of {filteredIncomes.length}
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

      <AddIncomeModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={refetch}
        editData={editData}
      />
    </div>
  );
}
