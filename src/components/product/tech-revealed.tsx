import type { Product } from "@/types/product";
import { groupProductSpecifications } from "@/lib/product-specifications";
import { SpecValue } from "./spec-value";
import styles from "./tech-revealed.module.css";

function getSourceLabel(source: string): string {
  try {
    return new URL(source).hostname;
  } catch {
    return source;
  }
}

function getRecordedSources(product: Product): string[] {
  const primarySource = product.source.url;
  return [
    ...new Set([
      ...(product.research?.specificationSources ?? []),
      ...(product.specificationSources ?? []),
    ].filter((source) => Boolean(source?.trim()) && source !== primarySource)),
  ];
}

export function TechRevealed({ product }: { product: Product }) {
  const groups = groupProductSpecifications(product.category, product.specifications);
  if (groups.length === 0) return null;

  const sources = getRecordedSources(product);

  return (
    <section className={styles.section} aria-labelledby="tech-revealed-title">
      <header className={styles.heading}>
        <p className={styles.kicker}>TECH / REVEALED</p>
        <h2 id="tech-revealed-title">جزئیات فنی، دسته‌بندی‌شده.</h2>
        <p className={styles.intro}>
          اطلاعات زیر از مشخصات ثبت‌شده همین محصول استخراج شده‌اند؛ گروه‌های خالی نمایش داده نمی‌شوند.
        </p>
      </header>

      <div className={styles.groups}>
        {groups.map((group, index) => (
          <details className={styles.group} key={group.id} open={index === 0}>
            <summary>
              <span className={styles.groupTitle}>{group.label}</span>
              <span className={styles.itemCount}>{group.items.length.toLocaleString("fa-IR")} مورد</span>
              <span className={styles.disclosureMark} aria-hidden="true">+</span>
            </summary>
            <dl className={styles.specifications}>
              {group.items.map((item, itemIndex) => (
                <div className={styles.specification} key={`${group.id}-${item.label}-${itemIndex}`}>
                  <dt>{item.label}</dt>
                  <dd><SpecValue value={item.value} /></dd>
                </div>
              ))}
            </dl>
          </details>
        ))}
      </div>

      {sources.length > 0 ? (
        <footer className={styles.sources}>
          <div>
            <h3>منابع تکمیلی ثبت‌شده برای این محصول</h3>
            <p>
              این پیوندها به‌عنوان منابع سطح محصول در کاتالوگ ثبت شده‌اند؛ منشأ مستقل هر ردیف مشخصات در داده فعلی تعریف نشده است.
            </p>
          </div>
          <ul>
            {sources.map((source) => (
              <li key={source}>
                <a href={source} target="_blank" rel="noopener noreferrer">
                  {getSourceLabel(source)}
                  <span aria-hidden="true">↗</span>
                </a>
              </li>
            ))}
          </ul>
        </footer>
      ) : null}
    </section>
  );
}
