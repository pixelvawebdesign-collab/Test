"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import type { ReactNode } from "react";

export type CartEntry = {
  productId: string;
  quantity: number;
  variantId?: string;
  color?: string;
};

type StoreContextValue = {
  cart: CartEntry[];
  compareIds: string[];
  isReady: boolean;
  addToCart: (entry: Omit<CartEntry, "quantity">) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string, color?: string) => void;
  removeFromCart: (productId: string, variantId?: string, color?: string) => void;
  clearCart: () => void;
  toggleCompare: (productId: string) => boolean;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
};

const CART_STORAGE_KEY = "nova-store-cart-v1";
const COMPARE_STORAGE_KEY = "nova-store-compare-v1";
const MAX_COMPARE_ITEMS = 3;

const StoreContext = createContext<StoreContextValue | null>(null);

function isCartEntry(value: unknown): value is CartEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.productId === "string" &&
    typeof entry.quantity === "number" &&
    Number.isInteger(entry.quantity) &&
    entry.quantity > 0 &&
    (entry.variantId === undefined || typeof entry.variantId === "string") &&
    (entry.color === undefined || typeof entry.color === "string")
  );
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const [cart, setCart] = useState<CartEntry[]>([]);
  const [compareIds, setCompareIds] = useState<string[]>([]);
  const [isReady, setIsReady] = useState(false);

  useEffect(() => {
    try {
      const storedCart: unknown = JSON.parse(
        window.localStorage.getItem(CART_STORAGE_KEY) ?? "[]",
      );
      const storedCompare: unknown = JSON.parse(
        window.localStorage.getItem(COMPARE_STORAGE_KEY) ?? "[]",
      );

      if (Array.isArray(storedCart)) {
        setCart(storedCart.filter(isCartEntry));
      }

      if (Array.isArray(storedCompare)) {
        setCompareIds(
          [...new Set(storedCompare.filter((value): value is string => typeof value === "string"))]
            .slice(0, MAX_COMPARE_ITEMS),
        );
      }
    } catch {
      setCart([]);
      setCompareIds([]);
    } finally {
      setIsReady(true);
    }
  }, []);

  useEffect(() => {
    if (!isReady) return;

    try {
      window.localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cart));
      window.localStorage.setItem(COMPARE_STORAGE_KEY, JSON.stringify(compareIds));
    } catch {
      // The store remains usable for the current session when storage is unavailable.
    }
  }, [cart, compareIds, isReady]);

  const addToCart = useCallback((entry: Omit<CartEntry, "quantity">) => {
    setCart((current) => {
      const existing = current.find(
        (item) =>
          item.productId === entry.productId &&
          item.variantId === entry.variantId &&
          item.color === entry.color,
      );

      if (existing) {
        return current.map((item) =>
          item === existing ? { ...item, quantity: item.quantity + 1 } : item,
        );
      }

      return [...current, { ...entry, quantity: 1 }];
    });
  }, []);

  const setQuantity = useCallback((
    productId: string,
    quantity: number,
    variantId?: string,
    color?: string,
  ) => {
    if (quantity <= 0) {
      setCart((current) =>
        current.filter(
          (item) =>
            !(
              item.productId === productId &&
              item.variantId === variantId &&
              item.color === color
            ),
        ),
      );
      return;
    }

    setCart((current) =>
      current.map((item) =>
        item.productId === productId &&
        item.variantId === variantId &&
        item.color === color
          ? { ...item, quantity: Math.max(1, Math.floor(quantity)) }
          : item,
      ),
    );
  }, []);

  const removeFromCart = useCallback((
    productId: string,
    variantId?: string,
    color?: string,
  ) => {
    setCart((current) =>
      current.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.variantId === variantId &&
            item.color === color
          ),
      ),
    );
  }, []);

  const clearCart = useCallback(() => setCart([]), []);

  const toggleCompare = useCallback((productId: string) => {
    let accepted = true;

    setCompareIds((current) => {
      if (current.includes(productId)) {
        return current.filter((id) => id !== productId);
      }

      if (current.length >= MAX_COMPARE_ITEMS) {
        accepted = false;
        return current;
      }

      return [...current, productId];
    });

    return accepted;
  }, []);

  const removeFromCompare = useCallback(
    (productId: string) => {
      setCompareIds((current) => current.filter((id) => id !== productId));
    },
    [],
  );

  const clearCompare = useCallback(() => setCompareIds([]), []);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      compareIds,
      isReady,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      toggleCompare,
      removeFromCompare,
      clearCompare,
    }),
    [
      cart,
      compareIds,
      isReady,
      addToCart,
      setQuantity,
      removeFromCart,
      clearCart,
      toggleCompare,
      removeFromCompare,
      clearCompare,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const context = useContext(StoreContext);

  if (!context) {
    throw new Error("useStore must be used within StoreProvider");
  }

  return context;
}
