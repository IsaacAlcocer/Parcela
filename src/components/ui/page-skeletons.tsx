import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { Skeleton } from "@/components/ui/skeleton";

// ─── Dashboard ───────────────────────────────────────────────────────────────

export function DashboardSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-40" />
          <Skeleton className="h-4 w-28" />
        </div>
        <div className="flex gap-2">
          <Skeleton className="h-9 w-28" />
          <Skeleton className="h-9 w-28" />
        </div>
      </div>

      {/* Total income card */}
      <Card>
        <CardContent className="py-6 text-center">
          <Skeleton className="mx-auto h-4 w-44" />
          <Skeleton className="mx-auto mt-3 h-9 w-52" />
        </CardContent>
      </Card>

      {/* 5 bucket cards grid */}
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5">
        {Array.from({ length: 5 }).map((_, i) => (
          <Card key={i}>
            <CardContent className="py-4 space-y-3">
              <div className="flex items-center justify-between">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-10" />
              </div>
              <Skeleton className="h-6 w-32" />
              <Skeleton className="h-2 w-full" />
              <div className="flex justify-between">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-3 w-16" />
              </div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Bottom grid: chart + upcoming expenses */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Monthly trend chart area */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-32" />
          </CardHeader>
          <CardContent>
            <Skeleton className="h-[300px] w-full" />
          </CardContent>
        </Card>

        {/* Upcoming expenses card */}
        <Card>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-36" />
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="flex items-center justify-between">
                <div className="space-y-1">
                  <Skeleton className="h-4 w-28" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <div className="space-y-1 text-right">
                  <Skeleton className="h-4 w-20" />
                  <Skeleton className="h-4 w-16 ml-auto" />
                </div>
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

// ─── Income Page ─────────────────────────────────────────────────────────────

export function IncomePageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-28" />
          <Skeleton className="h-4 w-44" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      {/* Table card */}
      <Card>
        <CardContent className="p-0">
          <div className="w-full">
            {/* Table header */}
            <div className="border-b px-4 py-3 flex gap-4">
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-24 flex-1" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-32" />
              <Skeleton className="h-4 w-12" />
            </div>
            {/* 5 table rows */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="border-b px-4 py-3 flex items-center gap-4">
                <Skeleton className="h-4 w-24" />
                <div className="flex-1 space-y-1">
                  <Skeleton className="h-4 w-32" />
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-4 w-24" />
                <div className="flex gap-1">
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-20 rounded-full" />
                  <Skeleton className="h-5 w-16 rounded-full" />
                </div>
                <div className="flex gap-1">
                  <Skeleton className="h-7 w-7 rounded" />
                  <Skeleton className="h-7 w-7 rounded" />
                </div>
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Expenses Page ───────────────────────────────────────────────────────────

export function ExpensesPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-32" />
          <Skeleton className="h-4 w-52" />
        </div>
        <Skeleton className="h-9 w-32" />
      </div>

      {/* 2 filter dropdowns */}
      <div className="flex gap-3">
        <Skeleton className="h-10 w-40 rounded-md" />
        <Skeleton className="h-10 w-40 rounded-md" />
      </div>

      {/* Table card */}
      <Card>
        <CardContent className="p-0">
          <div className="w-full">
            {/* Table header */}
            <div className="border-b px-4 py-3 flex gap-4">
              <Skeleton className="h-4 w-16" />
              <Skeleton className="h-4 w-28" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-20" />
              <Skeleton className="h-4 w-10" />
            </div>
            {/* 5 table rows */}
            {Array.from({ length: 5 }).map((_, i) => (
              <div key={i} className="border-b px-4 py-3 flex items-center gap-4">
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-4 w-32 flex-1" />
                <Skeleton className="h-4 w-20" />
                <Skeleton className="h-5 w-24 rounded-full" />
                <Skeleton className="h-4 w-24" />
                <Skeleton className="h-7 w-7 rounded" />
              </div>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Subscriptions Page ──────────────────────────────────────────────────────

export function SubscriptionsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header row */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="space-y-2">
          <Skeleton className="h-8 w-44" />
          <Skeleton className="h-4 w-40" />
        </div>
        <Skeleton className="h-9 w-40" />
      </div>

      {/* Total monthly cost card */}
      <Card>
        <CardContent className="py-4 text-center">
          <Skeleton className="mx-auto h-4 w-56" />
          <Skeleton className="mx-auto mt-3 h-7 w-36" />
        </CardContent>
      </Card>

      {/* Bucket group heading */}
      <div className="space-y-6">
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-4 w-28" />
          </div>
          {/* 3 subscription cards in a grid */}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 3 }).map((_, i) => (
              <Card key={i} className="relative">
                <div className="absolute left-0 top-0 h-full w-1 rounded-l-lg bg-accent" />
                <CardContent className="p-4 pl-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <Skeleton className="h-5 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-5 w-9 rounded-full" />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div className="space-y-1">
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                    <div className="space-y-1 text-right">
                      <Skeleton className="h-5 w-16 rounded-full ml-auto" />
                      <Skeleton className="h-3 w-20 ml-auto" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>

        {/* Second bucket group */}
        <div>
          <div className="mb-3 flex items-center gap-2">
            <Skeleton className="h-3 w-3 rounded-full" />
            <Skeleton className="h-4 w-32" />
          </div>
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {Array.from({ length: 2 }).map((_, i) => (
              <Card key={i} className="relative">
                <div className="absolute left-0 top-0 h-full w-1 rounded-l-lg bg-accent" />
                <CardContent className="p-4 pl-5">
                  <div className="flex items-start justify-between">
                    <div className="space-y-1">
                      <Skeleton className="h-5 w-28" />
                      <Skeleton className="h-3 w-20" />
                    </div>
                    <Skeleton className="h-5 w-9 rounded-full" />
                  </div>
                  <div className="mt-3 flex items-end justify-between">
                    <div className="space-y-1">
                      <Skeleton className="h-6 w-24" />
                      <Skeleton className="h-3 w-12" />
                    </div>
                    <div className="space-y-1 text-right">
                      <Skeleton className="h-5 w-16 rounded-full ml-auto" />
                      <Skeleton className="h-3 w-20 ml-auto" />
                    </div>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Analytics Page ──────────────────────────────────────────────────────────

export function AnalyticsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-32" />
        <Skeleton className="h-4 w-52" />
      </div>

      {/* 2 chart cards side by side */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Spending by bucket donut chart */}
        <Card>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-48" />
          </CardHeader>
          <CardContent>
            <div className="flex items-center justify-center py-4">
              <Skeleton className="h-[200px] w-[200px] rounded-full" />
            </div>
            <div className="mt-2 flex justify-center gap-4">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="flex items-center gap-1">
                  <Skeleton className="h-3 w-3 rounded-sm" />
                  <Skeleton className="h-3 w-16" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>

        {/* Top categories horizontal bars */}
        <Card>
          <CardHeader className="pb-2">
            <Skeleton className="h-4 w-44" />
          </CardHeader>
          <CardContent className="space-y-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <div key={i} className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Skeleton className="h-2 w-2 rounded-full" />
                    <Skeleton className="h-4 w-28" />
                  </div>
                  <Skeleton className="h-3 w-20" />
                </div>
                <Skeleton className="h-2 w-full rounded-full" style={{ width: `${100 - i * 12}%` }} />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Full width monthly comparison chart */}
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-56" />
        </CardHeader>
        <CardContent>
          <Skeleton className="h-[300px] w-full" />
        </CardContent>
      </Card>

      {/* Budget adherence bars */}
      <Card>
        <CardHeader className="pb-2">
          <Skeleton className="h-4 w-48" />
        </CardHeader>
        <CardContent className="space-y-5">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="space-y-1.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Skeleton className="h-4 w-4" />
                  <Skeleton className="h-4 w-24" />
                </div>
                <Skeleton className="h-3 w-20" />
              </div>
              <div className="flex gap-2">
                <Skeleton className="h-3 w-28" />
                <Skeleton className="h-3 w-24" />
              </div>
              <Skeleton className="h-2 w-full rounded-full" />
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Monthly subscription cost card */}
      <Card>
        <CardContent className="py-6 text-center">
          <Skeleton className="mx-auto h-4 w-48" />
          <Skeleton className="mx-auto mt-3 h-7 w-36" />
        </CardContent>
      </Card>
    </div>
  );
}

// ─── Settings Page ───────────────────────────────────────────────────────────

export function SettingsPageSkeleton() {
  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="space-y-2">
        <Skeleton className="h-8 w-28" />
        <Skeleton className="h-4 w-72" />
      </div>

      {/* Bucket configuration card */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-40" />
        </CardHeader>
        <CardContent className="space-y-4">
          {/* 5 bucket config rows */}
          {Array.from({ length: 5 }).map((_, i) => (
            <div
              key={i}
              className="grid grid-cols-1 gap-3 sm:grid-cols-5 items-end"
            >
              <div className="space-y-1 sm:col-span-2">
                <Skeleton className="h-3 w-10" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-12" />
                  <Skeleton className="h-9 flex-1" />
                </div>
              </div>
              <div className="space-y-1">
                <Skeleton className="h-3 w-16" />
                <Skeleton className="h-9 w-full" />
              </div>
              <div className="space-y-1">
                <Skeleton className="h-3 w-10" />
                <div className="flex gap-2">
                  <Skeleton className="h-9 w-9 rounded" />
                  <Skeleton className="h-9 flex-1" />
                </div>
              </div>
            </div>
          ))}

          {/* Separator */}
          <Skeleton className="h-px w-full" />

          {/* Total + save button row */}
          <div className="flex items-center justify-between">
            <Skeleton className="h-4 w-24" />
            <Skeleton className="h-9 w-32" />
          </div>
        </CardContent>
      </Card>

      {/* Data management card */}
      <Card>
        <CardHeader>
          <Skeleton className="h-5 w-36" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-col gap-3 sm:flex-row">
            <Skeleton className="h-9 w-44" />
            <Skeleton className="h-9 w-44" />
          </div>
          <Skeleton className="h-3 w-80" />
        </CardContent>
      </Card>
    </div>
  );
}
