"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { getSafeAccountReturnPath } from "@/lib/account-return-path";
import styles from "./account-form.module.css";

function subscribe() { return () => undefined; }
function getHash() { return window.location.hash || "__missing_hash__"; }
export function AuthCallback() {
  const router = useRouter();
  const { acceptSession } = useAuth();
  const hashValue = useSyncExternalStore(subscribe, getHash, () => "");
  const params = new URLSearchParams(hashValue === "__missing_hash__" ? "" : hashValue.replace(/^#/, ""));
  const accessToken = params.get("access_token");
  const refreshToken = params.get("refresh_token");
  const type = params.get("type");
  const expiresIn = Number(params.get("expires_in")) || 3600;
  const [asyncError, setAsyncError] = useState<string | null>(null);
  const base = process.env.NEXT_PUBLIC_NOVA_API_BASE_URL;
  const error = asyncError || (hashValue === "__missing_hash__" ? "لینک تأیید یا بازیابی فاقد توکن است." : !accessToken || !refreshToken ? "لینک تأیید یا بازیابی معتبر نیست یا منقضی شده است." : !base ? "سرویس حساب کاربری در دسترس نیست." : null);

  useEffect(() => {
    if (!accessToken || !refreshToken || !base) return;
    window.history.replaceState(null, "", window.location.pathname + window.location.search);
    void fetch(base + "/api/v1/auth/user", {
      headers: { authorization: "Bearer " + accessToken, accept: "application/json" },
      credentials: "omit",
    }).then(async (response) => {
      if (!response.ok) throw new Error("نشست تأیید نشد.");
      const envelope = await response.json() as { data?: { id?: string; email?: string } };
      if (!envelope.data?.id) throw new Error("اطلاعات حساب دریافت نشد.");
      acceptSession({ access_token: accessToken, refresh_token: refreshToken, expires_in: expiresIn, user: envelope.data as { id: string; email?: string } });
      const returnPath = getSafeAccountReturnPath(new URLSearchParams(window.location.search).get("next"));
      router.replace(type === "recovery" ? "/account/recover?mode=update" : returnPath);
    }).catch(() => setAsyncError("تأیید نشست انجام نشد. لینک را دوباره از ایمیل باز کنید."));
  }, [accessToken, refreshToken, type, base, acceptSession, router]);

  return <main className={styles.page}><section className={styles.panel}>
    {error ? <><p className={styles.error} role="alert">{error}</p><Link href="/account/recover">درخواست لینک جدید</Link></> : <p className={styles.muted} role="status">در حال تأیید نشست امن…</p>}
  </section></main>;
}
