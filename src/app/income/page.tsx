"use client";

import { useState } from "react";
import { useFetch } from "@/lib/hooks";
import { AddIncomeModal } from "@/components/modals/add-income-modal";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { formatMXN, formatDate } from "@/lib/utils";
import { Plus, Pencil, Trash2 } from "lucide-react";
import { IncomeType, BucketConfigType } from "@/types";
import { toast } from "sonner";

export default function IncomePage() {
  const { data: incomes, loading, refetch } = useFetch<IncomeType[]>("/api/income");
  const { data: buckets } = useFetch<BucketConfigType[]>("/api/buckets");
  const [modalOpen, setModalOpen] = useState(false);
  const [editData, setEditData] = useState<IncomeType | null>(null);

  const bucketMap = (buckets || []).reduce(
    (acc, b) => ({ ...acc, [b.key]: b }),
    {} as Record<string, BucketConfigType>
  );

  async function handleDelete(id: string) {
    if (!confirm("Delete this income entry?")) return;
    try {
      await fetch(`/api/income?id=${id}`, { method: "DELETE" });
      toast.success("Income deleted");
      refetch();
    } catch {
      toast.error("Failed to delete");
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Income</h1>
          <p className="text-sm text-muted-foreground">Track all income sources</p>
        </div>
        <Button onClick={() => { setEditData(null); setModalOpen(true); }} size="sm">
          <Plus className="mr-1 h-4 w-4" />
          Add Income
        </Button>
      </div>

      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-8 text-center text-muted-foreground">Loading...</div>
          ) : !incomes?.length ? (
            <div className="p-8 text-center text-muted-foreground">
              No income entries yet. Add your first one!
            </div>
          ) : (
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
                {incomes.map((income) => (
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
                          className="h-7 w-7"
                          onClick={() => {
                            setEditData(income);
                            setModalOpen(true);
                          }}
                        >
                          <Pencil className="h-3 w-3" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-7 w-7 text-destructive"
                          onClick={() => handleDelete(income.id)}
                        >
                          <Trash2 className="h-3 w-3" />
                        </Button>
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      <AddIncomeModal
        open={modalOpen}
        onOpenChange={setModalOpen}
        onSuccess={refetch}
        editData={editData}
      />
    </div>
  );
}
