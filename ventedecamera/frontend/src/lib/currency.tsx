"use client";

import { createContext, useCallback, useContext } from "react";
import { formatPrice } from "./format";

const CurrencyContext = createContext("CHF");

/** Shares the shop currency (edited in the Django admin) with client components. */
export function CurrencyProvider({ currency, children }: { currency: string; children: React.ReactNode }) {
  return <CurrencyContext.Provider value={currency}>{children}</CurrencyContext.Provider>;
}

export function useCurrency(): string {
  return useContext(CurrencyContext);
}

/** formatPrice() bound to the shop currency. */
export function useFormatPrice(): (value: number) => string {
  const currency = useCurrency();
  return useCallback((value: number) => formatPrice(value, currency), [currency]);
}
