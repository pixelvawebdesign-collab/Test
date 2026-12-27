"use client";

import Link from "next/link";
import { useSyncExternalStore, useState } from "react";
import { useRouter } from "next/navigation";
import { useAuth } from "./auth-provider";
import { getSafeAccountReturnPath } from "@/lib/account-return-path";
import styles from "./account-form.module.css";

type Mode = "login" | "register" | "recover";
export function AuthForm({ mode }: { mode: Mode }) {
  const router = useRouter();
  const auth = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const search = useSyncExternalStore(
    () => () => undefined,
    () => window.location.search,
    () => "",
  );
  const searchParams = new URLSearchParams(search);
  const updating = mode === "recover" && searchParams.get("mode") === "update";
  const returnPath = getSafeAccountReturnPath(searchParams.get("next"));
  const returnQuery = returnPath === "/account" ? "" : `?next=${encodeURIComponent(returnPath)}`;
  const title = updating ? "تغییر گذرواژه" : mode === "login" ? "ورود به حساب" : mode === "register" ? "ساخت حساب NOVA" : "بازیابی گذرواژه";
  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault(); setBusy(true); setLocalError(null); setNotice(null);
    try {
      if (updating) { await auth.updatePassword(password); setNotice("گذرواژه با موفقیت تغییر کرد."); router.replace("/account"); }
      else if (mode === "login") { await auth.signIn(email, password); router.replace(returnPath); }
      else if (mode === "register") {
        const signedIn = await auth.signUp(email, password);
        setNotice(signedIn ? "حساب ایجاد شد." : "درخواست ثبت‌نام پذیرفته شد. ایمیل خود را برای تأیید نشانی بررسی کنید.");
        if (signedIn) router.replace(returnPath);
      } else {
        await auth.recover(email);
        setNotice("اگر این ایمیل در سامانه ثبت شده باشد، پیام بازیابی برای آن ارسال می‌شود.");
      }
    } catch (cause) { setLocalError(cause instanceof Error ? cause.message : "عملیات انجام نشد."); }
    finally { setBusy(false); }
  }
  return (
    <main className={styles.page}>
      <header className={styles.heading}>
        <p className={styles.kicker}>NOVA / ACCOUNT SECURITY</p>
        <h1>{title}</h1>
        <p>{updating ? "گذرواژه جدیدی انتخاب کنید." : mode === "login" ? "برای مشاهده اطلاعات و سفارش‌های خود وارد شوید." : mode === "register" ? "حساب کاربری شما به سفارش‌ها و نشانی‌ها متصل خواهد بود." : "نشانی ایمیل حساب خود را وارد کنید تا لینک بازیابی ارسال شود."}</p>
      </header>
      <section className={styles.panel}>
        {!auth.isEnabled ? <p className={styles.error}>سرویس حساب کاربری در این محیط فعال نیست.</p> : null}
        {localError || auth.error ? <p className={styles.error} role="alert">{localError || auth.error}</p> : null}
        {notice ? <p className={styles.success} role="status">{notice}</p> : null}
        <form className={styles.form} onSubmit={submit}>
          {!updating && <label className={styles.field}>ایمیل
            <input type="email" autoComplete="email" required maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} />
          </label>}
          {(mode !== "recover" || updating) && <label className={styles.field}>گذرواژه
            <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" && !updating ? 1 : 10} maxLength={128} value={password} onChange={(e) => setPassword(e.target.value)} />
          </label>}
          <button className={styles.button} disabled={busy || !auth.isEnabled} type="submit">{busy ? "در حال انجام…" : updating ? "ذخیره گذرواژه" : mode === "login" ? "ورود امن" : mode === "register" ? "ایجاد حساب" : "ارسال لینک بازیابی"}</button>
        </form>
        <nav className={styles.links}>
          {mode !== "login" && <Link href={`/account/login${returnQuery}`}>ورود</Link>}
          {mode !== "register" && <Link href={`/account/register${returnQuery}`}>ساخت حساب</Link>}
          {mode !== "recover" && <Link href={`/account/recover${returnQuery}`}>فراموشی گذرواژه</Link>}
          <Link href="/">بازگشت به فروشگاه</Link>
        </nav>
      </section>
    </main>
  );
}
