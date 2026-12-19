"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/types/product";
import { ProductMediaGallery } from "@/components/product/product-media-gallery";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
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
  const [hasEntered, setHasEntered] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const reducedMotion = usePrefersReducedMotion();
  const hasVerifiedModel = Boolean(product.model3d?.url && product.model3d.sourceUrl && product.model3d.license);

  useEffect(() => {
    const element = containerRef.current;
    if (!element || !hasVerifiedModel) return;

    if (!("IntersectionObserver" in window)) {
      setHasEntered(true);
      setInView(true);
      return;
    }

    const observer = new IntersectionObserver(
      ([entry]) => {
        setInView(entry.isIntersecting);
        if (entry.isIntersecting) setHasEntered(true);
      },
      { rootMargin: "200px" },
    );

    observer.observe(element);
    return () => observer.disconnect();
  }, [hasVerifiedModel]);

  const imageFallback = (
    <div className={styles.fallback}>
      <ProductMediaGallery product={product} />
      <span className={styles.note}>
        مدل سه‌بعدی دقیق و دارای مجوز برای این محصول ثبت نشده است؛ تصویر کاتالوگ نمایش داده می‌شود.
      </span>
    </div>
  );

  return (
    <div ref={containerRef} className={styles.viewer}>
      {hasVerifiedModel && hasEntered ? (
        <>
          <ProductViewerCanvas
            key={product.model3d!.url}
            modelUrl={resolveModelUrl(product.model3d!.url)}
            fallback={imageFallback}
            autoRotate={autoRotate && !reducedMotion}
            active={inView}
          />
          <div className={styles.viewerControls}>
            <button
              type="button"
              className={styles.controlButton}
              aria-pressed={autoRotate && !reducedMotion}
              disabled={reducedMotion}
              title={reducedMotion ? "با تنظیم کاهش حرکت غیرفعال است" : undefined}
              onClick={() => setAutoRotate((value) => !value)}
            >
              {reducedMotion ? "چرخش خودکار غیرفعال" : autoRotate ? "توقف چرخش خودکار" : "چرخش خودکار"}
            </button>
          </div>
        </>
      ) : (
        imageFallback
      )}
    </div>
  );
}
