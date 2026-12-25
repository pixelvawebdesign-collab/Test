"use client";

import { SpecValue } from "@/components/product/spec-value";
import { useRef } from "react";
import type { PointerEvent } from "react";
import Link from "next/link";
import type { Product } from "@/types/product";
import { categoryLabels } from "@/data/products";
import { formatProductPrice } from "@/lib/product-pricing";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import { ProductVisual } from "./product-visual";
import { ProductQuickActions } from "@/components/store/product-quick-actions";
import styles from "./product-card.module.css";

export function ProductCard({ product }: { product: Product }) {
  const cardRef = useRef<HTMLElement | null>(null);
  const reducedMotion = usePrefersReducedMotion();
  const highlights = product.specifications.slice(0, 2);

  function handlePointerMove(event: PointerEvent<HTMLElement>) {
    const element = cardRef.current;
    if (!element || reducedMotion || event.pointerType !== "mouse") return;

    const bounds = element.getBoundingClientRect();
    const x = (event.clientX - bounds.left) / bounds.width - 0.5;
    const y = (event.clientY - bounds.top) / bounds.height - 0.5;
    element.style.setProperty("--tilt-x", String(-y * 4) + "deg");
    element.style.setProperty("--tilt-y", String(x * 4) + "deg");
  }

  function resetTilt() {
    const element = cardRef.current;
    if (!element) return;
    element.style.setProperty("--tilt-x", "0deg");
    element.style.setProperty("--tilt-y", "0deg");
  }

  return (
    <article
      ref={cardRef}
      className={styles.card}
      onPointerMove={handlePointerMove}
      onPointerLeave={resetTilt}
    >
      <Link
        className={styles.productLink}
        href={"/products/" + product.slug}
        aria-label={"مشاهده جزئیات " + product.name}
      >
        <div className={styles.productStage}>
          <ProductVisual product={product} />
        </div>
        <div className={styles.meta}>
          <div className={styles.eyebrow}>
            <span>{product.brand}</span>
            <span>{categoryLabels[product.category]}</span>
            {product.model3d ? (
              <span className={styles.threeDBadge}>
                {product.model3d.accuracy === "illustrative" ? "مدل سه‌بعدی مفهومی" : "مدل سه‌بعدی موجود"}
              </span>
            ) : null}
          </div>
          <h2>{product.name}</h2>
          <p>{product.summary}</p>
          {highlights.length > 0 ? (
            <ul className={styles.highlights}>
              {highlights.map((item) => (
                <li key={item.label}>
                  <span>{item.label}</span>
                  <strong><SpecValue value={item.value} /></strong>
                </li>
              ))}
            </ul>
          ) : (
            <span className={styles.pending}>مشخصات تأییدشده در حال تکمیل</span>
          )}
          <div className={styles.bottom}>
            <span>
              {formatProductPrice(product)}
            </span>
            <span className={styles.arrow} aria-hidden="true">↗</span>
          </div>
        </div>
      </Link>
      <ProductQuickActions product={product} />
    </article>
  );
}
