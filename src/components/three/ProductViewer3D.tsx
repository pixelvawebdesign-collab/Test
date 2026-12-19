"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/types/product";
import { ProductVisual } from "@/components/product/product-visual";
import styles from "./ProductViewer3D.module.css";

const ProductViewerCanvas = dynamic(() => import("./ProductViewerCanvas"), {
  ssr: false,
  loading: () => <div className={styles.loading} role="status">در حال آماده‌سازی نمایشگر سه‌بعدی…</div>,
});

function resolveModelUrl(url: string) {
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const normalized = url.startsWith("/") ? url : "/" + url;
  return basePath + normalized;
}

export function ProductViewer3D({ product }: { product: Product }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const hasVerifiedModel = Boolean(product.model3d?.url && product.model3d.sourceUrl && product.model3d.license);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || !hasVerifiedModel) return;

    if (!("IntersectionObserver" in window)) {
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [hasVerifiedModel]);

  const imageFallback = (
    <div className={styles.fallback}>
      <ProductVisual product={product} size="detail" />
      <span className={styles.note}>
        مدل سه‌بعدی دقیق و دارای مجوز برای این محصول ثبت نشده است؛ تصویر کاتالوگ نمایش داده می‌شود.
      </span>
    </div>
  );

  return (
    <div ref={containerRef} className={styles.viewer}>
      {hasVerifiedModel && inView ? (
        <ProductViewerCanvas
          key={product.model3d!.url}
          modelUrl={resolveModelUrl(product.model3d!.url)}
          fallback={imageFallback}
        />
      ) : (
        imageFallback
      )}
    </div>
  );
}
