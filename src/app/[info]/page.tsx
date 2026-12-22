import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { products } from "@/data/products";
import { ProductArchive } from "@/components/product/product-archive";
import { ContactForm } from "@/components/layout/contact-form";
import { AccountPanels } from "@/components/layout/account-panels";
import styles from "./page.module.css";

export const dynamicParams = false;

const infoPages = {
  about: {
    title: "درباره NOVA",
    description: "NOVA یک تجربه مستقل برای کشف و بررسی محصولات دیجیتال است.",
    eyebrow: "ABOUT / OUR PRINCIPLES",
  },
  contact: {
    title: "ارتباط با ما",
    description: "این نسخه فقط رابط نمایشی تماس را در اختیار دارد؛ پیام‌ها به سرور ارسال نمی‌شوند.",
    eyebrow: "CONTACT / DEMO FORM",
  },
  faq: {
    title: "پرسش‌های متداول",
    description: "پاسخ به پرسش‌های رایج درباره کاتالوگ و امکانات نسخه فعلی.",
    eyebrow: "HELP / FAQ",
  },
  privacy: {
    title: "حریم خصوصی",
    description: "این متن، پیش‌نویس اطلاعاتی نسخه نمایشی است و پیش از انتشار عمومی باید حقوقی بازبینی شود.",
    eyebrow: "LEGAL / PRIVACY DRAFT",
  },
  terms: {
    title: "شرایط استفاده",
    description: "این متن، پیش‌نویس شرایط استفاده است و برای انتشار عمومی نیازمند بازبینی حقوقی است.",
    eyebrow: "LEGAL / TERMS DRAFT",
  },
  "new-arrivals": {
    title: "تازه‌واردها",
    description: "محصولات ثبت‌شده در بازه سه‌ساله اخیر؛ سال معرفی فقط در صورت تأیید منبع نمایش داده شده است.",
    eyebrow: "DISCOVER / NEW ARRIVALS",
  },
  "best-sellers": {
    title: "محبوب‌ترین‌ها",
    description: "رتبه‌بندی فروش تا زمانی که داده واقعی فروش در دسترس نباشد ساخته نمی‌شود.",
    eyebrow: "COLLECTION / SALES DATA PENDING",
  },
  accessories: {
    title: "لوازم جانبی",
    description: "لوازم جانبی ثبت‌شده در کاتالوگ؛ سازگاری و مشخصات تنها بر اساس منابع معتبر نمایش داده می‌شود.",
    eyebrow: "COLLECTION / ACCESSORIES",
  },
  shipping: {
    title: "اطلاعات ارسال",
    description: "اطلاعات ارسال در این نسخه صرفاً توضیحی است؛ هیچ سرویس ارسال یا سفارش واقعی فعال نیست.",
    eyebrow: "SHIPPING / DEMO INFORMATION",
  },
  returns: {
    title: "بازگشت کالا",
    description: "شرایط بازگشت در این نسخه پیش‌نویس است و تا راه‌اندازی فروش واقعی تعهد اجرایی ایجاد نمی‌کند.",
    eyebrow: "RETURNS / POLICY DRAFT",
  },
  account: {
    title: "حساب کاربری نمایشی",
    description: "مدیریت محلی اطلاعات پروفایل؛ در این نسخه حساب واقعی یا احراز هویت فعال نیست.",
    eyebrow: "ACCOUNT / LOCAL DEMO",
  },
  login: {
    title: "ورود و ثبت‌نام نمایشی",
    description: "رابط ورود صرفاً برای نمایش فرانت‌اند است و هیچ حسابی ایجاد یا احراز هویت نمی‌شود.",
    eyebrow: "AUTH / FRONTEND PREVIEW",
  },
  orders: {
    title: "سفارش‌های من",
    description: "نمایش وضعیت سفارش‌ها در این نسخه نمایشی؛ هیچ سفارش واقعی ثبت یا بازیابی نمی‌شود.",
    eyebrow: "ORDERS / DEMO HISTORY",
  },
  addresses: {
    title: "نشانی‌های من",
    description: "دفترچه نشانی محلی برای آزمایش رابط کاربری؛ اطلاعات به سرور ارسال نمی‌شوند.",
    eyebrow: "ADDRESSES / LOCAL STORAGE",
  },
  admin: {
    title: "پیش‌نمایش پنل مدیریت",
    description: "داشبورد نمایشی با داده‌های محلی و بدون دسترسی مدیریتی یا عملیات سرور.",
    eyebrow: "ADMIN / UI PREVIEW",
  },
} as const;

type InfoKey = keyof typeof infoPages;
type AccountPanelKind = "account" | "login" | "orders" | "addresses" | "admin";

type Props = {
  params: Promise<{ info: string }>;
};

export function generateStaticParams() {
  return Object.keys(infoPages).map((info) => ({ info }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { info } = await params;
  const content = infoPages[info as InfoKey];

  const isPrivateDemoRoute = ["account", "login", "orders", "addresses", "admin"].includes(info);

  return content
    ? {
        title: content.title,
        description: content.description,
        ...(isPrivateDemoRoute ? { robots: { index: false, follow: false } } : {}),
      }
    : { title: "صفحه پیدا نشد" };
}

export default async function InfoPage({ params }: Props) {
  const { info } = await params;
  const content = infoPages[info as InfoKey];

  if (!content) notFound();

  if (info === "new-arrivals") {
    const currentYear = new Date().getFullYear();
    const items = products
      .filter((product) => product.releaseYear !== undefined && product.releaseYear >= currentYear - 2 && product.releaseYear <= currentYear)
      .sort((a, b) => (b.releaseYear ?? 0) - (a.releaseYear ?? 0));

    return (
      <ProductArchive
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.description}
        items={items}
      />
    );
  }

  if (info === "accessories") {
    return (
      <ProductArchive
        eyebrow={content.eyebrow}
        title={content.title}
        description={content.description}
        items={products.filter((product) => product.category === "accessories")}
      />
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <Link className={styles.brand} href="/"><span>N</span> NOVA</Link>
        <nav className={styles.nav} aria-label="ناوبری">
          <Link href="/products">کاتالوگ</Link>
          <Link href="/search">جست‌وجو</Link>
          <Link href="/cart">سبد خرید</Link>
          <Link href="/compare">مقایسه</Link>
          <Link href="/account">حساب کاربری</Link>
        </nav>
      </header>

      <section className={styles.intro}>
        <p className={styles.kicker}>{content.eyebrow}</p>
        <h1>{content.title}</h1>
        <p>{content.description}</p>
      </section>

      {info === "about" ? (
        <section className={styles.content}>
          <h2>دقت، قبل از جلوه.</h2>
          <p>
            هدف این فروشگاه آن است که محصولات دیجیتال را با اطلاعات روشن،
            ساختار قابل فهم و ارائه‌ای بصری معرفی کند. قیمت، موجودی، تصویر
            و مشخصات تنها پس از تأیید منبع معتبر می‌توانند به‌عنوان داده واقعی نمایش داده شوند.
          </p>
          <h2>تجربه‌ای که از هسته شروع می‌شود.</h2>
          <p>
            کاتالوگ، جست‌وجو، فیلترها، سبد و مقایسه در این نسخه به‌صورت محلی
            و در مرورگر کاربر اجرا می‌شوند. هیچ پرداخت یا سفارش واقعی ایجاد نمی‌شود.
          </p>
        </section>
      ) : null}

      {info === "contact" ? (
        <section className={styles.content}>
          <h2>فرم تماس نمایشی</h2>
          <p>این فرم صرفاً رفتار ورودی‌ها را نشان می‌دهد و پیام را ارسال یا ذخیره نمی‌کند.</p>
          <ContactForm />
        </section>
      ) : null}

      {info === "faq" ? (
        <section className={styles.content}>
          <details>
            <summary>آیا قیمت‌ها در این نسخه واقعی‌اند؟</summary>
            <p>خیر. تا زمان تأیید قیمت توسط منبع معتبر، قیمت و مبلغ سبد نامشخص می‌ماند.</p>
          </details>
          <details>
            <summary>آیا می‌توان سفارش واقعی ثبت کرد؟</summary>
            <p>خیر. سبد خرید و مرحله پرداخت فقط برای نمایش رفتار فرانت‌اند هستند.</p>
          </details>
          <details>
            <summary>آیا همه محصولات مدل سه‌بعدی دارند؟</summary>
            <p>خیر. مدل سه‌بعدی فقط زمانی فعال می‌شود که فایل دقیق همان مدل با اصالت قابل تأیید در دسترس باشد.</p>
          </details>
          <details>
            <summary>آیا تصاویر محصولات بارگذاری شده‌اند؟</summary>
            <p>در این مرحله خیر؛ تا تأیید مدل، رنگ و مجوز استفاده، از placeholder مشخص استفاده می‌شود.</p>
          </details>
          <details>
            <summary>اطلاعات سبد کجا نگهداری می‌شود؟</summary>
            <p>در نسخه فعلی، در حافظه و localStorage مرورگر خود کاربر ذخیره می‌شود.</p>
          </details>
        </section>
      ) : null}

      {info === "privacy" ? (
        <section className={styles.content}>
          <p className={styles.notice}>پیش‌نویس — این متن سیاست حقوقی نهایی نیست.</p>
          <h2>داده‌های واردشده در نسخه فعلی</h2>
          <p>
            سبد خرید، مقایسه، علاقه‌مندی‌ها و نشانی‌های نمایشی در مرورگر اجرا می‌شوند.
            فرم خبرنامه و تماس فقط تعامل نمایشی دارند و اطلاعاتی را به سرور ارسال نمی‌کنند.
          </p>
          <h2>ذخیره‌سازی محلی</h2>
          <p>
            انتخاب‌های سبد، مقایسه، علاقه‌مندی‌ها، پروفایل نمایشی و نشانی‌ها ممکن است
            در localStorage مرورگر باقی بمانند. حذف داده‌های سایت از تنظیمات مرورگر،
            این اطلاعات را نیز پاک می‌کند.
          </p>
          <h2>نسخه نهایی</h2>
          <p>
            پیش از فعال‌سازی هر سرویس تحلیلی، حساب کاربری یا پردازش سفارش،
            سیاست حریم خصوصی باید بر اساس سرویس‌های واقعی و قوانین حوزه فعالیت بازنویسی و بررسی شود.
          </p>
        </section>
      ) : null}

      {info === "terms" ? (
        <section className={styles.content}>
          <p className={styles.notice}>پیش‌نویس — این متن شرایط حقوقی نهایی نیست.</p>
          <h2>ماهیت نسخه آزمایشی</h2>
          <p>
            این وب‌سایت در وضعیت فعلی یک تجربه فرانت‌اند است. قیمت و موجودی
            واقعی ارائه نمی‌شود و سبد خرید به معنی ثبت سفارش یا تعهد فروش نیست.
          </p>
          <h2>اطلاعات محصولات</h2>
          <p>
            اطلاعات محصول باید همراه منبع معتبر نمایش داده شود. داده‌های
            نامشخص در این نسخه به‌صورت placeholder مشخص شده‌اند.
          </p>
          <h2>پرداخت و سفارش</h2>
          <p>در این نسخه هیچ درگاه پرداخت، ثبت سفارش یا عملیات خرید واقعی وجود ندارد.</p>
        </section>
      ) : null}

      {info === "shipping" ? (
        <section className={styles.content}>
          <p className={styles.notice}>اطلاعات نمایشی — سرویس ارسال فعال نیست.</p>
          <h2>وضعیت فعلی</h2>
          <p>
            NOVA در این مرحله یک تجربه فرانت‌اند است و سفارش واقعی ثبت یا پردازش نمی‌کند.
            بنابراین روش ارسال، مناطق تحت پوشش، هزینه حمل، بازه تحویل و کد رهگیری هنوز تعریف نشده‌اند.
          </p>
          <h2>پیش از فعال‌سازی فروش</h2>
          <p>
            جزئیات ارسال باید بر اساس شرکت حمل واقعی، محدوده جغرافیایی، هزینه‌های تأییدشده
            و زمان‌بندی قابل تعهد تکمیل و سپس در این صفحه منتشر شوند.
          </p>
        </section>
      ) : null}

      {info === "returns" ? (
        <section className={styles.content}>
          <p className={styles.notice}>پیش‌نویس سیاست — شرایط حقوقی بازبینی نشده‌اند.</p>
          <h2>وضعیت فعلی</h2>
          <p>
            در نسخه نمایشی هیچ خرید یا سفارش واقعی وجود ندارد؛ در نتیجه درخواست مرجوعی،
            بازپرداخت و تعویض کالا قابل ثبت یا پردازش نیست.
          </p>
          <h2>سیاست نهایی</h2>
          <p>
            مهلت بازگشت، شرایط سلامت کالا، استثناها، هزینه‌های بازگشت و روش بازپرداخت
            تا زمان تعیین فرایندهای فروش و بررسی حقوقی اعلام نخواهند شد.
          </p>
        </section>
      ) : null}

      {info === "best-sellers" ? (
        <section className={styles.noticePanel}>
          <p className={styles.kicker}>SALES RANKING / UNAVAILABLE</p>
          <h2>برای رتبه‌بندی فروش، داده واقعی لازم است.</h2>
          <p>
            چون هنوز داده فروش یا سفارش تأییدشده‌ای وجود ندارد، فهرست پرفروش‌ها
            عمداً ساخته نشده است تا هیچ محصولی به‌اشتباه پرفروش معرفی نشود.
          </p>
          <Link href="/products">مشاهده کاتالوگ کامل</Link>
        </section>
      ) : null}

      {info === "account" || info === "login" || info === "orders" || info === "addresses" || info === "admin" ? (
        <AccountPanels kind={info as AccountPanelKind} />
      ) : null}

      <footer className={styles.footer}>
        <Link href="/">NOVA®</Link>
        <span>INDEPENDENT DIGITAL STORE</span>
      </footer>
    </main>
  );
}
