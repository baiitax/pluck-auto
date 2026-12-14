"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useReducer,
  useRef,
  useState,
} from "react";
import type { CartLine, Product } from "@/types";
import { isPurchasable } from "@/lib/pricing";

const STORAGE_KEY = "pluck-cart-v1";

type Action =
  | { type: "hydrate"; lines: CartLine[] }
  | { type: "add"; line: CartLine }
  | { type: "remove"; productId: string }
  | { type: "setQuantity"; productId: string; quantity: number }
  | { type: "clear" };

function reducer(state: CartLine[], action: Action): CartLine[] {
  switch (action.type) {
    case "hydrate":
      return action.lines;
    case "add": {
      const existing = state.find((l) => l.productId === action.line.productId);
      if (existing) {
        return state.map((l) =>
          l.productId === action.line.productId
            ? { ...l, quantity: Math.min(99, l.quantity + action.line.quantity) }
            : l,
        );
      }
      return [...state, action.line];
    }
    case "remove":
      return state.filter((l) => l.productId !== action.productId);
    case "setQuantity": {
      if (action.quantity <= 0) return state.filter((l) => l.productId !== action.productId);
      return state.map((l) =>
        l.productId === action.productId
          ? { ...l, quantity: Math.min(99, action.quantity) }
          : l,
      );
    }
    case "clear":
      return [];
    default:
      return state;
  }
}

type CartContextValue = {
  lines: CartLine[];
  count: number;
  subtotal: number;
  blocked: CartLine[];
  isOpen: boolean;
  lastAddedId: string | null;
  open: () => void;
  close: () => void;
  toggle: () => void;
  addProduct: (product: Product, quantity?: number) => { ok: boolean; reason?: string };
  removeLine: (productId: string) => void;
  setQuantity: (productId: string, quantity: number) => void;
  clear: () => void;
};

const CartContext = createContext<CartContextValue | null>(null);

export function CartProvider({ children }: { children: React.ReactNode }) {
  const [lines, dispatch] = useReducer(reducer, []);
  const [hydrated, setHydrated] = useState(false);
  const [isOpen, setIsOpen] = useState(false);
  const [lastAddedId, setLastAddedId] = useState<string | null>(null);
  const clearTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (raw) dispatch({ type: "hydrate", lines: JSON.parse(raw) as CartLine[] });
    } catch {
      /* corrupted storage — start clean */
    }
    setHydrated(true);
  }, []);

  useEffect(() => {
    if (!hydrated) return;
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(lines));
    } catch {
      /* storage unavailable — cart persists in memory */
    }
  }, [lines, hydrated]);

  const addProduct = useCallback(
    (product: Product, quantity = 1) => {
      // Draft records can never enter the cart. Unverified-price items MAY be
      // added — they are flagged in the cart and converted into a quote
      // request at checkout, never sold at an unverified price.
      if (product.publication === "draft") {
        return { ok: false, reason: "This record is not available for order." };
      }
      const media = product.media[0];
      dispatch({
        type: "add",
        line: {
          productId: product.id,
          slug: product.slug,
          name: product.name,
          partNumber: product.partNumber,
          image: media?.src,
          priceNgn: product.priceNgn ?? null,
          priceStatus: product.priceStatus,
          availability: product.availability,
          quantity,
        },
      });
      setLastAddedId(product.id);
      if (clearTimer.current) clearTimeout(clearTimer.current);
      clearTimer.current = setTimeout(() => setLastAddedId(null), 2200);
      return { ok: true };
    },
    [],
  );

  const value = useMemo<CartContextValue>(() => {
    const subtotal = lines
      .filter(isPurchasable)
      .reduce((sum, l) => sum + (l.priceNgn ?? 0) * l.quantity, 0);
    return {
      lines,
      count: lines.reduce((sum, l) => sum + l.quantity, 0),
      subtotal,
      blocked: lines.filter((l) => !isPurchasable(l)),
      isOpen,
      lastAddedId,
      open: () => setIsOpen(true),
      close: () => setIsOpen(false),
      toggle: () => setIsOpen((v) => !v),
      addProduct,
      removeLine: (productId) => dispatch({ type: "remove", productId }),
      setQuantity: (productId, quantity) => dispatch({ type: "setQuantity", productId, quantity }),
      clear: () => dispatch({ type: "clear" }),
    };
  }, [lines, isOpen, lastAddedId, addProduct]);

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used within CartProvider");
  return ctx;
}
