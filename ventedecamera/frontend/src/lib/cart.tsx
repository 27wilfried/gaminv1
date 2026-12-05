"use client";

import { containerDemo } from "./demo";
import { createContext, useCallback, useContext, useMemo, useSyncExternalStore } from "react";

export type CartLine = {
  slug: string;
  name: string;
  variantLabel: string;
  unitPrice: number;
  quantity: number;
  /** Optional thumbnail — lines saved before it existed simply have none. */
  image?: string;
  brand?: string;
};

type CartContextValue = {
  lines: CartLine[];
  addItem: (line: Omit<CartLine, "quantity">, quantity: number) => void;
  removeItem: (slug: string, variantLabel: string) => void;
  setQuantity: (slug: string, variantLabel: string, quantity: number) => void;
  clear: () => void;
  itemCount: number;
  subtotal: number;
  /** False during server rendering / before hydration (avoids an empty-cart flash). */
  hydrated: boolean;
};

const STORAGE_KEY = containerDemo ? "player-one-demo-cart" : "numerique-photo-cart";
const EMPTY: CartLine[] = [];

// --- localStorage-backed store (shared by every component, synced across tabs) ---

let cache: CartLine[] | null = null;
const listeners = new Set<() => void>();

function isLine(value: unknown): value is CartLine {
  const l = value as CartLine;
  return (
    !!l &&
    typeof l.slug === "string" &&
    typeof l.name === "string" &&
    typeof l.variantLabel === "string" &&
    Number.isFinite(l.unitPrice) &&
    Number.isInteger(l.quantity) &&
    l.quantity > 0
  );
}

function readLines(): CartLine[] {
  if (cache === null) {
    try {
      const parsed: unknown = JSON.parse(localStorage.getItem(STORAGE_KEY) ?? "[]");
      cache = Array.isArray(parsed) ? parsed.filter(isLine) : [];
    } catch {
      cache = []; // corrupted or blocked storage
    }
  }
  return cache;
}

function writeLines(next: CartLine[]) {
  cache = next;
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // storage full or blocked (private mode): the cart still works for this visit
  }
  listeners.forEach((notify) => notify());
}

function subscribe(notify: () => void) {
  listeners.add(notify);
  const onStorage = (e: StorageEvent) => {
    if (e.key === STORAGE_KEY) {
      cache = null;
      notify();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(notify);
    window.removeEventListener("storage", onStorage);
  };
}

const noopSubscribe = () => () => {};

// --- React binding ---

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const lines = useSyncExternalStore(subscribe, readLines, () => EMPTY);
  const hydrated = useSyncExternalStore(noopSubscribe, () => true, () => false);

  const addItem = useCallback<CartContextValue["addItem"]>((line, quantity) => {
    const prev = readLines();
    const existing = prev.find((l) => l.slug === line.slug && l.variantLabel === line.variantLabel);
    writeLines(
      existing
        ? prev.map((l) => (l === existing ? { ...l, ...line, quantity: l.quantity + quantity } : l))
        : [...prev, { ...line, quantity }]
    );
  }, []);

  const removeItem = useCallback((slug: string, variantLabel: string) => {
    writeLines(readLines().filter((l) => !(l.slug === slug && l.variantLabel === variantLabel)));
  }, []);

  const setQuantity = useCallback((slug: string, variantLabel: string, quantity: number) => {
    writeLines(
      readLines().map((l) =>
        l.slug === slug && l.variantLabel === variantLabel ? { ...l, quantity: Math.max(1, quantity) } : l
      )
    );
  }, []);

  const clear = useCallback(() => writeLines([]), []);

  const itemCount = useMemo(() => lines.reduce((sum, l) => sum + l.quantity, 0), [lines]);
  const subtotal = useMemo(() => lines.reduce((sum, l) => sum + l.quantity * l.unitPrice, 0), [lines]);

  const value = useMemo(
    () => ({ lines, addItem, removeItem, setQuantity, clear, itemCount, subtotal, hydrated }),
    [lines, addItem, removeItem, setQuantity, clear, itemCount, subtotal, hydrated]
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
