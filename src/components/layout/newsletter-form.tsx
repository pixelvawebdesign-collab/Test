"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./newsletter-form.module.css";

export function NewsletterForm() {
  const [email, setEmail] = useState("");
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label htmlFor="newsletter-email">آدرس ایمیل</label>
      <div className={styles.field}>
        <input
          id="newsletter-email"
          name="email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setSubmitted(false);
          }}
          placeholder="name@example.com"
        />
        <button type="submit">ثبت نمایشی</button>
      </div>
      <p className={styles.message} aria-live="polite">
        {submitted
          ? "فرم فقط اعتبارسنجی شد؛ هیچ ایمیلی ارسال یا ذخیره نشد."
          : "عضویت در خبرنامه در این نسخه غیرفعال است و اطلاعاتی ارسال نمی‌شود."}
      </p>
    </form>
  );
}
