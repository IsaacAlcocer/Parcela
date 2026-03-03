"use client";

import { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { formatCurrency } from "@/lib/utils";

interface CurrencyContextValue {
  currency: string;
  setCurrency: (c: string) => void;
  format: (amount: number) => string;
}

const CurrencyContext = createContext<CurrencyContextValue>({
  currency: "MXN",
  setCurrency: () => {},
  format: (amount) => formatCurrency(amount, "MXN"),
});

export function CurrencyProvider({ children }: { children: ReactNode }) {
  const [currency, setCurrencyState] = useState("MXN");

  useEffect(() => {
    fetch("/api/settings")
      .then((r) => r.json())
      .then((data) => {
        if (data.currency) setCurrencyState(data.currency);
      })
      .catch(() => {});
  }, []);

  function setCurrency(c: string) {
    setCurrencyState(c);
    fetch("/api/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ key: "currency", value: c }),
    }).catch(() => {});
  }

  function format(amount: number) {
    return formatCurrency(amount, currency);
  }

  return (
    <CurrencyContext.Provider value={{ currency, setCurrency, format }}>
      {children}
    </CurrencyContext.Provider>
  );
}

export function useCurrency() {
  return useContext(CurrencyContext);
}
