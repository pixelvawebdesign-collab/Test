"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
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
    <div className={styles.gallery} role="group" aria-label={`گالری تصاویر ${product.name}`}>
      <div className={styles.stage}>
        {resolvedImage ? (
          <Image
            className={styles.image}
            src={resolvedImage}
            alt={`تصویر ${product.name} — نمای ${activeIndex + 1}`}
            width={1200}
            height={1200}
            sizes="(max-width: 650px) 100vw, 50vw"
            unoptimized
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
              <Image src={resolveImageUrl(image)} alt="" width={150} height={150} sizes="68px" unoptimized loading="lazy" decoding="async" />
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
          {resolvedImage ? <Image className={styles.zoomImage} src={resolvedImage} alt={product.name} width={1600} height={1600} sizes="94vw" unoptimized /> : null}
        </div>
      </dialog>
    </div>
  );
}
