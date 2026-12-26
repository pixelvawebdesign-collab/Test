"use client";

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import type { ReactNode } from "react";
import { NOVA_API_ENABLED } from "@/lib/api/config";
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
  const acceptSession = useCallback((next: AuthSession) => {\n    const normalized = { ...next, expires_at: next.expires_at ?? Math.floor(Date.now() / 1000) + (next.expires_in ?? 3600) };\n    setSession(normalized); writeSession(normalized); setError(null);\n  }, []);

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
  const value = useMemo<AuthContextValue>(() => ({
    user: session?.user ?? null, accessToken: session?.access_token ?? null, isReady, isEnabled: NOVA_API_ENABLED, error,
    signIn, signUp, signOut, recover, updatePassword, acceptSession, clearError,
  }), [session, isReady, error, signIn, signUp, signOut, recover, updatePassword, acceptSession, clearError]);
  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) throw new Error("useAuth must be used within AuthProvider");
  return context;
}
