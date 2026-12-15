"use client";

import { useState } from "react";
import type { FormEvent } from "react";
import styles from "./contact-form.module.css";

export function ContactForm() {
  const [submitted, setSubmitted] = useState(false);

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setSubmitted(true);
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <label>
        نام
        <input name="name" autoComplete="name" required />
      </label>
      <label>
        ایمیل
        <input name="email" type="email" autoComplete="email" required />
      </label>
      <label>
        موضوع پیام
        <select name="subject" defaultValue="general">
          <option value="general">پرسش عمومی</option>
          <option value="product">پرسش درباره محصول</option>
          <option value="feedback">بازخورد درباره سایت</option>
        </select>
      </label>
      <label>
        پیام
        <textarea name="message" rows={5} required />
      </label>
      <button type="submit">ارسال آزمایشی فرم</button>
      <p className={styles.status} aria-live="polite">
        {submitted
          ? "فرم اعتبارسنجی شد؛ پیام به جایی ارسال یا ذخیره نشده است."
          : "این فرم فقط برای نمایش رابط کاربری است و سرویس ارسال پیام ندارد."}
      </p>
    </form>
  );
}
