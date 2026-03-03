import { clsx, type ClassValue } from "clsx"
import { twMerge } from "tailwind-merge"
import { format, parseISO } from "date-fns"

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

const CURRENCY_LOCALES: Record<string, string> = {
  MXN: "es-MX",
  USD: "en-US",
  EUR: "de-DE",
};

export function formatCurrency(amount: number, currency: string = "MXN"): string {
  const locale = CURRENCY_LOCALES[currency] || "en-US";
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(amount) + ` ${currency}`;
}

export function formatMXN(amount: number): string {
  return formatCurrency(amount, "MXN");
}

export function formatDate(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "MMM d, yyyy");
}

export function formatDateShort(date: string | Date): string {
  const d = typeof date === "string" ? parseISO(date) : date;
  return format(d, "MMM d");
}

export function getMonthKey(date: Date): string {
  return format(date, "yyyy-MM");
}

export function startOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

export function endOfMonth(date: Date): Date {
  return new Date(date.getFullYear(), date.getMonth() + 1, 0, 23, 59, 59, 999);
}

export function getBucketStatus(spent: number, allocated: number): "healthy" | "warning" | "danger" {
  if (allocated === 0) return "healthy";
  const ratio = spent / allocated;
  if (ratio > 1) return "danger";
  if (ratio > 0.75) return "warning";
  return "healthy";
}

export function statusColor(status: "healthy" | "warning" | "danger"): string {
  switch (status) {
    case "healthy": return "text-green-500";
    case "warning": return "text-yellow-500";
    case "danger": return "text-red-500";
  }
}
