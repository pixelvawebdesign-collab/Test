"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import styles from "./account-form.module.css";

export function AuthCallback() {
  const router = useRouter();
  const { acceptSession } = useAuth();
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    const hash = new URLSearchParams(window.location.hash.replace(/^#/, ""));
    const accessToken = hash.get("access_token");
    const refreshToken = hash.get("refresh_token");
    const type = hash.get("type");
    if (!accessToken || !refreshToken) {
      setError("لینک تأیید یا بازیابی معتبر نیست یا منقضی شده است. دوباره درخواست ارسال کنید.");
      return;
    }
    const base = process.env.NEXT_PUBLIC_NOVA_API_BASE_URL;
    if (!base) { setError("سرویس حساب کاربری در دسترس نیست."); return; }
    void fetch(base + "/api/v1/auth/user", {
      headers: { authorization: "Bearer " + accessToken, accept: "application/json" },
      credentials: "omit",
    }).then(async (response) => {
      if (!response.ok) throw new Error("نشست تأیید نشد.");
      const envelope = await response.json() as { data?: { id?: string; email?: string } };
      if (!envelope.data?.id) throw new Error("اطلاعات حساب دریافت نشد.");
      acceptSession({ access_token: accessToken, refresh_token: refreshToken, user: envelope.data as { id: string; email?: string } });
      router.replace(type === "recovery" ? "/account/recover?mode=update" : "/account");
    }).catch(() => setError("تأیید نشست انجام نشد. لینک را دوباره از ایمیل باز کنید."));
  }, [acceptSession, router]);
  return <main className={styles.page}><section className={styles.panel}>
    {error ? <><p className={styles.error} role="alert">{error}</p><Link href="/account/recover">درخواست لینک جدید</Link></> : <p className={styles.muted} role="status">در حال تأیید نشست امن…</p>}
  </section></main>;
}
