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
  const [confirmPassword, setConfirmPassword] = useState("");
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
    event.preventDefault();
    setBusy(true);
    setLocalError(null);
    setNotice(null);
    try {
      if (updating) {
        await auth.updatePassword(password);
        setNotice("گذرواژه با موفقیت تغییر کرد.");
        router.replace("/account");
      } else if (mode === "login") {
        await auth.signIn(email.trim(), password);
        router.replace(returnPath);
      } else if (mode === "register") {
        if (password !== confirmPassword) {
          setLocalError("تکرار گذرواژه با گذرواژه یکسان نیست.");
          return;
        }
        const signedIn = await auth.signUp(email.trim(), password);
        if (signedIn) {
          setNotice("حساب شما با موفقیت ساخته شد. در حال بازگشت…");
          router.replace(returnPath);
        } else {
          setNotice("درخواست ثبت‌نام پذیرفته شد. برای فعال‌سازی حساب، ایمیل تأیید را بررسی کنید؛ سپس وارد شوید.");
        }
      } else {
        await auth.recover(email.trim());
        setNotice("اگر این ایمیل در سامانه ثبت شده باشد، پیام بازیابی برای آن ارسال می‌شود.");
      }
    } catch (cause) {
      setLocalError(cause instanceof Error ? cause.message : "عملیات انجام نشد.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className={styles.page}>
      <div className={styles.authLayout}>
        <aside className={styles.authAside}>
          <Link className={styles.authBrand} href="/" aria-label="بازگشت به NOVA">
            <span className={styles.authBrandMark}>N</span>
            <span><strong>NOVA</strong><small>TECHNOLOGY, REDEFINED</small></span>
          </Link>
          <p className={styles.kicker}>YOUR NOVA ID</p>
          <h1>تجربه‌ای هوشمندتر از خرید.</h1>
          <p className={styles.authDescription}>
            سفارش‌ها و اطلاعات حساب خود را در یک فضای امن و یکپارچه مدیریت کنید.
          </p>
          <div className={styles.authBenefits}>
            <div><span className={styles.benefitIndex}>01</span><span><strong>پیگیری سفارش‌ها</strong><small>وضعیت سفارش‌ها همیشه در دسترس شماست.</small></span></div>
            <div><span className={styles.benefitIndex}>02</span><span><strong>تجربه خرید یکپارچه</strong><small>سبد خریدتان پس از ورود همراه شما می‌ماند.</small></span></div>
            <div><span className={styles.benefitIndex}>03</span><span><strong>حساب امن و شخصی</strong><small>ورود با ایمیل و گذرواژه؛ بدون شماره موبایل.</small></span></div>
          </div>
          <span className={styles.authFootnote}>DISCOVER · EXPLORE · SHOP</span>
        </aside>

        <section className={styles.authPanel}>
          <header className={styles.authPanelHeading}>
            <p className={styles.kicker}>NOVA / ACCOUNT SECURITY</p>
            <h2>{title}</h2>
            <p>{updating
              ? "گذرواژه جدیدی انتخاب کنید."
              : mode === "login"
                ? "برای ادامه خرید و مشاهده سفارش‌ها وارد حساب خود شوید."
                : mode === "register"
                  ? "برای ساخت حساب، فقط ایمیل و گذرواژه خود را وارد کنید."
                  : "نشانی ایمیل حساب خود را وارد کنید تا لینک بازیابی ارسال شود."}</p>
          </header>

          {!auth.isEnabled ? <p className={styles.error}>سرویس حساب کاربری در این محیط فعال نیست.</p> : null}
          {localError || auth.error ? <p className={styles.error} role="alert">{localError || auth.error}</p> : null}
          {notice ? <p className={styles.success} role="status">{notice}</p> : null}

          <form className={styles.form} onSubmit={submit}>
            {!updating && <label className={styles.field}>نشانی ایمیل
              <input type="email" autoComplete="email" inputMode="email" required maxLength={254} placeholder="name@example.com" value={email} onChange={(e) => setEmail(e.target.value)} />
            </label>}
            {(mode !== "recover" || updating) && <label className={styles.field}>گذرواژه
              <input type="password" autoComplete={mode === "login" ? "current-password" : "new-password"} required minLength={mode === "login" && !updating ? 1 : 10} maxLength={128} placeholder={mode === "login" ? "گذرواژه حساب شما" : "حداقل ۱۰ نویسه"} value={password} onChange={(e) => setPassword(e.target.value)} />
            </label>}
            {mode === "register" && <label className={styles.field}>تکرار گذرواژه
              <input type="password" autoComplete="new-password" required minLength={10} maxLength={128} placeholder="گذرواژه را دوباره وارد کنید" value={confirmPassword} onChange={(e) => setConfirmPassword(e.target.value)} />
            </label>}
            <button className={styles.button} disabled={busy || !auth.isEnabled} type="submit">
              {busy ? "در حال انجام…" : updating ? "ذخیره گذرواژه" : mode === "login" ? "ورود امن به NOVA" : mode === "register" ? "ایجاد حساب کاربری" : "ارسال لینک بازیابی"}
            </button>
          </form>

          <nav className={styles.links}>
            {mode !== "login" && <Link href={`/account/login${returnQuery}`}>قبلاً حساب ساخته‌اید؟ ورود</Link>}
            {mode !== "register" && <Link href={`/account/register${returnQuery}`}>حساب ندارید؟ ثبت‌نام</Link>}
            {mode !== "recover" && <Link href={`/account/recover${returnQuery}`}>فراموشی گذرواژه</Link>}
          </nav>
          <Link className={styles.backToStore} href="/">بازگشت به فروشگاه <span aria-hidden="true">←</span></Link>
        </section>
      </div>
    </main>
  );
}
