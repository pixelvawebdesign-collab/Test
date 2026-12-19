"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import type { Product } from "@/types/product";
import { ProductVisual } from "./product-visual";
import styles from "./product-media-gallery.module.css";

function resolveImageUrl(source: string) {
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return source.startsWith("/") ? basePath + source : basePath + "/" + source;
}

export function ProductMediaGallery({ product }: { product: Product }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [zoomOpen, setZoomOpen] = useState(false);

  const images = useMemo(
    () => [...new Set([product.image, ...product.gallery].filter((source): source is string => Boolean(source)))],
    [product.gallery, product.image],
  );
  const activeImage = images[activeIndex];
  const resolvedImage = activeImage ? resolveImageUrl(activeImage) : null;

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (zoomOpen && !dialog.open) {
      dialog.showModal();
    } else if (!zoomOpen && dialog.open) {
      dialog.close();
    }
  }, [zoomOpen]);

  return (
    <div className={styles.gallery} aria-label={`گالری تصاویر ${product.name}`}>
      <div className={styles.stage}>
        {resolvedImage ? (
          <img
            className={styles.image}
            src={resolvedImage}
            alt={`تصویر ${product.name} — نمای ${activeIndex + 1}`}
            loading={activeIndex === 0 ? "eager" : "lazy"}
            decoding="async"
          />
        ) : (
          <ProductVisual product={product} size="detail" />
        )}
        {resolvedImage ? (
          <button
            className={styles.zoomButton}
            type="button"
            onClick={() => setZoomOpen(true)}
            aria-label={`بزرگ‌نمایی تصویر ${product.name}`}
          >
            <span aria-hidden="true">⌕</span>
            بزرگ‌نمایی
          </button>
        ) : null}
        {images.length > 1 ? (
          <span className={styles.counter} aria-live="polite">
            {(activeIndex + 1).toLocaleString("fa-IR")} / {images.length.toLocaleString("fa-IR")}
          </span>
        ) : null}
      </div>

      {images.length > 1 ? (
        <div className={styles.thumbnails} aria-label="انتخاب تصویر محصول">
          {images.map((image, index) => (
            <button
              type="button"
              key={image}
              className={activeIndex === index ? styles.thumbnailActive : styles.thumbnail}
              aria-pressed={activeIndex === index}
              aria-label={`نمایش تصویر شماره ${index + 1}`}
              onClick={() => setActiveIndex(index)}
            >
              <img src={resolveImageUrl(image)} alt="" loading="lazy" decoding="async" />
            </button>
          ))}
        </div>
      ) : null}

      <dialog
        ref={dialogRef}
        className={styles.zoomDialog}
        aria-label={`نمایش بزرگ تصویر ${product.name}`}
        onClose={() => setZoomOpen(false)}
        onCancel={() => setZoomOpen(false)}
      >
        <div className={styles.zoomContent}>
          <div className={styles.zoomHeader}>
            <span>{product.name}</span>
            <button type="button" onClick={() => setZoomOpen(false)} aria-label="بستن بزرگ‌نمایی">×</button>
          </div>
          {resolvedImage ? <img className={styles.zoomImage} src={resolvedImage} alt={product.name} /> : null}
        </div>
      </dialog>
    </div>
  );
}
