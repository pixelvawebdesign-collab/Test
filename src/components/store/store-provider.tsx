"use client";

import {
  createContext,
  useCallback,
  useContext,
  useMemo,
  useSyncExternalStore,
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
  favoriteIds: string[];
  recentlyViewedIds: string[];
  isReady: boolean;
  addToCart: (entry: Omit<CartEntry, "quantity"> & { quantity?: number }) => void;
  setQuantity: (productId: string, quantity: number, variantId?: string, color?: string) => void;
  removeFromCart: (productId: string, variantId?: string, color?: string) => void;
  removeCartEntries: (entries: readonly CartEntry[]) => void;
  clearCart: () => void;
  toggleCompare: (productId: string) => boolean;
  removeFromCompare: (productId: string) => void;
  clearCompare: () => void;
  toggleFavorite: (productId: string) => boolean;
  clearFavorites: () => void;
  recordViewedProduct: (productId: string) => void;
};

const CART_STORAGE_KEY = "nova-store-cart-v1";
const COMPARE_STORAGE_KEY = "nova-store-compare-v1";
const FAVORITES_STORAGE_KEY = "nova-store-favorites-v1";
const RECENTLY_VIEWED_STORAGE_KEY = "nova-store-recently-viewed-v1";
const MAX_COMPARE_ITEMS = 4;
const MAX_RECENTLY_VIEWED_ITEMS = 8;
const STORAGE_EVENT = "nova-store-storage-change";
const EMPTY_SNAPSHOT = "[]";
const memorySnapshots = new Map<string, string>();

const StoreContext = createContext<StoreContextValue | null>(null);

function subscribeToStorage(callback: () => void) {
  if (typeof window === "undefined") return () => undefined;

  const handleStorage = (event: StorageEvent) => {
    if (
      event.key === CART_STORAGE_KEY ||
      event.key === COMPARE_STORAGE_KEY ||
      event.key === FAVORITES_STORAGE_KEY ||
      event.key === RECENTLY_VIEWED_STORAGE_KEY
    ) {
      memorySnapshots.set(event.key, event.newValue ?? EMPTY_SNAPSHOT);
    } else if (event.key === null) {
      memorySnapshots.clear();
    }
    callback();
  };

  window.addEventListener("storage", handleStorage);
  window.addEventListener(STORAGE_EVENT, callback);

  return () => {
    window.removeEventListener("storage", handleStorage);
    window.removeEventListener(STORAGE_EVENT, callback);
  };
}

function getSnapshot(key: string) {
  const cached = memorySnapshots.get(key);
  if (cached !== undefined) return cached;

  try {
    const snapshot = window.localStorage.getItem(key) ?? EMPTY_SNAPSHOT;
    memorySnapshots.set(key, snapshot);
    return snapshot;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

function getCartSnapshot() {
  return getSnapshot(CART_STORAGE_KEY);
}

function getCompareSnapshot() {
  return getSnapshot(COMPARE_STORAGE_KEY);
}

function getFavoritesSnapshot() {
  return getSnapshot(FAVORITES_STORAGE_KEY);
}

function getRecentlyViewedSnapshot() {
  return getSnapshot(RECENTLY_VIEWED_STORAGE_KEY);
}

function getEmptyServerSnapshot() {
  return EMPTY_SNAPSHOT;
}

function readArray(snapshot: string): unknown[] {
  try {
    const value: unknown = JSON.parse(snapshot);
    return Array.isArray(value) ? value : [];
  } catch {
    return [];
  }
}

function readStringIds(snapshot: string) {
  return [
    ...new Set(
      readArray(snapshot).filter(
        (value): value is string => typeof value === "string" && value.length > 0,
      ),
    ),
  ];
}

function isCartEntry(value: unknown): value is CartEntry {
  if (typeof value !== "object" || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry.productId === "string" &&
    entry.productId.trim().length > 0 &&
    typeof entry.quantity === "number" &&
    Number.isInteger(entry.quantity) &&
    entry.quantity > 0 &&
    entry.quantity <= 99 &&
    (entry.variantId === undefined || typeof entry.variantId === "string") &&
    (entry.color === undefined || typeof entry.color === "string")
  );
}

/** Parse persisted cart JSON defensively using the same quantity bounds as cart actions. */
export function parseCartSnapshot(snapshot: string): CartEntry[] {
  return readArray(snapshot).filter(isCartEntry);
}

function writeSnapshot(key: string, value: unknown) {
  const snapshot = JSON.stringify(value);
  memorySnapshots.set(key, snapshot);

  try {
    window.localStorage.setItem(key, snapshot);
  } catch {
    // In-memory snapshots keep the store usable for this browser session.
  }

  window.dispatchEvent(new Event(STORAGE_EVENT));
}

export function StoreProvider({ children }: { children: ReactNode }) {
  const cartSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getCartSnapshot,
    getEmptyServerSnapshot,
  );
  const compareSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getCompareSnapshot,
    getEmptyServerSnapshot,
  );
  const favoritesSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getFavoritesSnapshot,
    getEmptyServerSnapshot,
  );
  const recentlyViewedSnapshot = useSyncExternalStore(
    subscribeToStorage,
    getRecentlyViewedSnapshot,
    getEmptyServerSnapshot,
  );
  const isReady = useSyncExternalStore(
    subscribeToStorage,
    () => true,
    () => false,
  );

  const cart = useMemo(() => parseCartSnapshot(cartSnapshot), [cartSnapshot]);
  const compareIds = useMemo(
    () => readStringIds(compareSnapshot).slice(0, MAX_COMPARE_ITEMS),
    [compareSnapshot],
  );
  const favoriteIds = useMemo(
    () => readStringIds(favoritesSnapshot),
    [favoritesSnapshot],
  );
  const recentlyViewedIds = useMemo(
    () => readStringIds(recentlyViewedSnapshot).slice(0, MAX_RECENTLY_VIEWED_ITEMS),
    [recentlyViewedSnapshot],
  );

  const addToCart = useCallback((entry: Omit<CartEntry, "quantity"> & { quantity?: number }) => {
    const quantity = Math.min(99, Math.max(1, Math.floor(entry.quantity ?? 1)));
    const details = { productId: entry.productId, variantId: entry.variantId, color: entry.color };

    const existing = cart.find(
      (item) =>
        item.productId === details.productId &&
        item.variantId === details.variantId &&
        item.color === details.color,
    );

    const next = existing
      ? cart.map((item) =>
          item === existing ? { ...item, quantity: Math.min(99, item.quantity + quantity) } : item,
        )
      : [...cart, { ...details, quantity }];

    writeSnapshot(CART_STORAGE_KEY, next);
  }, [cart]);

  const setQuantity = useCallback((
    productId: string,
    quantity: number,
    variantId?: string,
    color?: string,
  ) => {
    const next = quantity <= 0
      ? cart.filter(
          (item) =>
            !(
              item.productId === productId &&
              item.variantId === variantId &&
              item.color === color
            ),
        )
      : cart.map((item) =>
          item.productId === productId &&
          item.variantId === variantId &&
          item.color === color
            ? { ...item, quantity: Math.min(99, Math.max(1, Math.floor(quantity))) }
            : item,
        );

    writeSnapshot(CART_STORAGE_KEY, next);
  }, [cart]);

  const removeFromCart = useCallback((
    productId: string,
    variantId?: string,
    color?: string,
  ) => {
    writeSnapshot(
      CART_STORAGE_KEY,
      cart.filter(
        (item) =>
          !(
            item.productId === productId &&
            item.variantId === variantId &&
            item.color === color
          ),
      ),
    );
  }, [cart]);

  const removeCartEntries = useCallback((entries: readonly CartEntry[]) => {
    const imported = new Map(entries.map((entry) => [
      JSON.stringify([entry.productId, entry.variantId ?? null, entry.color ?? null]),
      entry.quantity,
    ]));
    const latestCart = parseCartSnapshot(getCartSnapshot());
    const next = latestCart.flatMap((entry) => {
      const key = JSON.stringify([entry.productId, entry.variantId ?? null, entry.color ?? null]);
      const importedQuantity = imported.get(key);
      if (importedQuantity === undefined) return [entry];
      const remaining = entry.quantity - importedQuantity;
      imported.delete(key);
      return remaining > 0 ? [{ ...entry, quantity: remaining }] : [];
    });
    writeSnapshot(CART_STORAGE_KEY, next);
  }, []);

  const clearCart = useCallback(() => writeSnapshot(CART_STORAGE_KEY, []), []);

  const toggleCompare = useCallback((productId: string) => {
    if (compareIds.includes(productId)) {
      writeSnapshot(
        COMPARE_STORAGE_KEY,
        compareIds.filter((id) => id !== productId),
      );
      return true;
    }

    if (compareIds.length >= MAX_COMPARE_ITEMS) {
      return false;
    }

    writeSnapshot(COMPARE_STORAGE_KEY, [...compareIds, productId]);
    return true;
  }, [compareIds]);

  const removeFromCompare = useCallback(
    (productId: string) => {
      writeSnapshot(
        COMPARE_STORAGE_KEY,
        compareIds.filter((id) => id !== productId),
      );
    },
    [compareIds],
  );

  const clearCompare = useCallback(
    () => writeSnapshot(COMPARE_STORAGE_KEY, []),
    [],
  );

  const clearFavorites = useCallback(() => writeSnapshot(FAVORITES_STORAGE_KEY, []), []);

  const toggleFavorite = useCallback((productId: string) => {
    if (favoriteIds.includes(productId)) {
      writeSnapshot(
        FAVORITES_STORAGE_KEY,
        favoriteIds.filter((id) => id !== productId),
      );
      return false;
    }

    writeSnapshot(FAVORITES_STORAGE_KEY, [...favoriteIds, productId]);
    return true;
  }, [favoriteIds]);

  const recordViewedProduct = useCallback((productId: string) => {
    const next = [
      productId,
      ...recentlyViewedIds.filter((id) => id !== productId),
    ].slice(0, MAX_RECENTLY_VIEWED_ITEMS);

    if (next.length !== recentlyViewedIds.length || next.some((id, index) => id !== recentlyViewedIds[index])) {
      writeSnapshot(RECENTLY_VIEWED_STORAGE_KEY, next);
    }
  }, [recentlyViewedIds]);

  const value = useMemo<StoreContextValue>(
    () => ({
      cart,
      compareIds,
      favoriteIds,
      recentlyViewedIds,
      isReady,
      addToCart,
      setQuantity,
      removeFromCart,
      removeCartEntries,
      clearCart,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      toggleFavorite,
      clearFavorites,
      recordViewedProduct,
    }),
    [
      cart,
      compareIds,
      favoriteIds,
      recentlyViewedIds,
      isReady,
      addToCart,
      setQuantity,
      removeFromCart,
      removeCartEntries,
      clearCart,
      toggleCompare,
      removeFromCompare,
      clearCompare,
      toggleFavorite,
      clearFavorites,
      recordViewedProduct,
    ],
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
}

export function useOptionalStore() {
  return useContext(StoreContext);
}

export function useStore() {
  const context = useOptionalStore();

  if (!context) {
    throw new Error("useStore must be used within StoreProvider");
  }

  return context;
}
