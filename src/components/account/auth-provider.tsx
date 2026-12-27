"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import type { ReactNode } from "react";
import { NOVA_API_ENABLED } from "@/lib/api/config";
import { products } from "@/data/products";
import { useOptionalStore } from "@/components/store/store-provider";
import { AccountApiError, accountApi, type AuthSession } from "@/lib/api/account";

const SESSION_KEY = "nova-auth-session-v1";
type AuthUser = AuthSession["user"];
type AuthContextValue = {
  user: AuthUser | null; accessToken: string | null; isReady: boolean; isEnabled: boolean; error: string | null;
  signIn: (email: string, password: string) => Promise<void>;
  signUp: (email: string, password: string) => Promise<boolean>;
  signOut: () => Promise<void>;
  recover: (email: string) => Promise<void>;
  updatePassword: (password: string) => Promise<void>;
  acceptSession: (session: AuthSession) => void;
  clearError: () => void;
  retryCartSync: () => void;
};
const AuthContext = createContext<AuthContextValue | null>(null);
function readSession(): AuthSession | null {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<AuthSession>;
    if (typeof value.access_token !== "string" || typeof value.refresh_token !== "string" || typeof value.user?.id !== "string") return null;
    return value as AuthSession;
  } catch { return null; }
}
function writeSession(session: AuthSession | null) {
  try { if (session) sessionStorage.setItem(SESSION_KEY, JSON.stringify(session)); else sessionStorage.removeItem(SESSION_KEY); }
  catch { /* Session remains in memory for this tab. */ }
}
function errorMessage(error: unknown) {
  return error instanceof AccountApiError ? error.message : "ارتباط با سرویس حساب کاربری برقرار نشد.";
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<AuthSession | null>(null);
  const [isReady, setIsReady] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [cartSyncRevision, setCartSyncRevision] = useState(0);
  const store = useOptionalStore();
  const lastCartSyncAttempt = useRef<string | null>(null);
  const cartSyncInFlight = useRef(false);
  const pendingCartMerge = useRef<{ fingerprint: string; keys: string[] } | null>(null);
  const acceptSession = useCallback((next: AuthSession) => {
    const normalized = { ...next, expires_at: next.expires_at ?? Math.floor(Date.now() / 1000) + (next.expires_in ?? 3600) };
    setSession(normalized); writeSession(normalized); setError(null);
  }, []);

  useEffect(() => {
    let active = true;
    async function restore() {
      if (!NOVA_API_ENABLED) { setIsReady(true); return; }
      const saved = readSession();
      if (!saved) { setIsReady(true); return; }
      try {
        const user = await accountApi.currentUser(saved.access_token);
        if (active) acceptSession({ ...saved, user });
      } catch {
        try { const next = await accountApi.refresh(saved.refresh_token); if (active) acceptSession(next); }
        catch { if (active) { setSession(null); writeSession(null); } }
      } finally { if (active) setIsReady(true); }
    }
    void restore();
    return () => { active = false; };
  }, [acceptSession]);

  useEffect(() => {
    if (!session?.access_token || !store?.isReady) {
      if (!session) lastCartSyncAttempt.current = null;
      return;
    }
    const localItems = store.cart;
    if (!localItems.length || cartSyncInFlight.current) return;
    const fingerprint = JSON.stringify(localItems);
    const attempt = `${session.user.id}:${fingerprint}`;
    if (lastCartSyncAttempt.current === attempt) return;
    lastCartSyncAttempt.current = attempt;
    cartSyncInFlight.current = true;
    void (async () => {
      const chunkSize = 50;
      const payload = localItems.map((entry) => {
        const product = products.find((candidate) => candidate.id === entry.productId);
        const variant = product?.variants.find((candidate) => candidate.id === entry.variantId);
        return {
          slug: product?.slug ?? entry.productId,
          variant_sku: entry.variantId ?? null,
          variant_label: variant?.value ?? entry.color ?? null,
          quantity: entry.quantity,
        };
      });
      const chunks: Array<typeof payload> = [];
      for (let index = 0; index < payload.length; index += chunkSize) {
        chunks.push(payload.slice(index, index + chunkSize));
      }
      const pendingKey = `nova-cart-merge-v1:${session.user.id}`;
      const validKey = (value: unknown): value is string =>
        typeof value === "string" && /^[A-Za-z0-9._:-]{16,128}$/.test(value);
      let keys = pendingCartMerge.current?.fingerprint === fingerprint
        ? pendingCartMerge.current.keys
        : [];
      if (keys.length !== chunks.length || !keys.every(validKey)) {
        keys = [];
        try {
          const saved = localStorage.getItem(pendingKey);
          if (saved) {
            const parsed = JSON.parse(saved) as { fingerprint?: string; keys?: unknown };
            if (parsed.fingerprint === fingerprint && Array.isArray(parsed.keys)) {
              const savedKeys = parsed.keys.filter(validKey);
              if (savedKeys.length === chunks.length) keys = savedKeys;
            }
          }
        } catch { /* Fall back to an in-memory idempotency set. */ }
      }
      if (keys.length !== chunks.length) keys = chunks.map(() => crypto.randomUUID());
      pendingCartMerge.current = { fingerprint, keys };
      try {
        localStorage.setItem(pendingKey, JSON.stringify({ fingerprint, keys }));
      } catch { /* In-memory keys still protect retries in this tab. */ }

      const mergedIndexes: number[] = [];
      let rejectedCount = 0;
      for (let chunkIndex = 0; chunkIndex < chunks.length; chunkIndex += 1) {
        const chunk = chunks[chunkIndex] ?? [];
        const key = keys[chunkIndex] ?? crypto.randomUUID();
        const result = await accountApi.mergeGuestCart(session.access_token, chunk, key);
        result.results.forEach((item) => {
          if (item.status === "merged") mergedIndexes.push(chunkIndex * chunkSize + item.index);
        });
        rejectedCount += result.rejected_count;
      }

      const mergedEntries = mergedIndexes
        .map((index) => localItems[index])
        .filter((entry): entry is (typeof localItems)[number] => Boolean(entry));
      if (mergedEntries.length) store.removeCartEntries(mergedEntries);
      pendingCartMerge.current = null;
      try { localStorage.removeItem(pendingKey); } catch { /* In-memory sync completed. */ }
      window.dispatchEvent(new Event("nova-account-cart-updated"));
      if (rejectedCount > 0) {
        setError(`${rejectedCount.toLocaleString("fa-IR")} قلم از سبد محلی هنوز با کاتالوگ فعال تطبیق ندارد و در مرورگر حفظ شده است.`);
      }
    })().catch((cause: unknown) => {
      setError(errorMessage(cause));
    }).finally(() => {
      cartSyncInFlight.current = false;
      setCartSyncRevision((value) => value + 1);
    });
  }, [session?.access_token, session?.user.id, store?.isReady, store?.cart, store?.removeCartEntries, cartSyncRevision]);

  useEffect(() => {
    if (!session) return;
    const expiresAt = session.expires_at ?? Math.floor(Date.now() / 1000) + 3600;
    const delay = Math.max(10_000, (expiresAt - Math.floor(Date.now() / 1000) - 60) * 1000);
    const timer = window.setTimeout(() => {
      void accountApi.refresh(session.refresh_token).then(acceptSession).catch(() => {
        setSession(null);
        writeSession(null);
      });
    }, delay);
    return () => window.clearTimeout(timer);
  }, [session, acceptSession]);

  const signIn = useCallback(async (email: string, password: string) => {
    try { acceptSession(await accountApi.login(email, password)); }
    catch (cause) { setError(errorMessage(cause)); throw cause; }
  }, [acceptSession]);
  const signUp = useCallback(async (email: string, password: string) => {
    try {
      const result = await accountApi.signup(email, password);
      if (result.access_token && result.refresh_token && result.user) { acceptSession(result as AuthSession); return true; }
      return false;
    } catch (cause) { setError(errorMessage(cause)); throw cause; }
  }, [acceptSession]);
  const signOut = useCallback(async () => {
    const current = session; setSession(null); writeSession(null);
    if (current) { try { await accountApi.logout(current.access_token); } catch (cause) { setError(errorMessage(cause)); } }
  }, [session]);
  const recover = useCallback(async (email: string) => {
    try { await accountApi.recover(email); } catch (cause) { setError(errorMessage(cause)); throw cause; }
  }, []);
  const updatePassword = useCallback(async (password: string) => {
    if (!session) throw new Error("نشست بازیابی معتبر نیست.");
    try { await accountApi.updatePassword(session.access_token, password); } catch (cause) { setError(errorMessage(cause)); throw cause; }
  }, [session]);
  const clearError = useCallback(() => setError(null), []);
  const retryCartSync = useCallback(() => {
    lastCartSyncAttempt.current = null;
    setError(null);
    setCartSyncRevision((value) => value + 1);
  }, []);
  const value = useMemo<AuthContextValue>(() => ({
    user: session?.user ?? null, accessToken: session?.access_token ?? null, isReady, isEnabled: NOVA_API_ENABLED, error,
    signIn, signUp, signOut, recover, updatePassword, acceptSession, clearError, retryCartSync,
  }), [session, isReady, error, signIn, signUp, signOut, recover, updatePassword, acceptSession, clearError, retryCartSync]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
