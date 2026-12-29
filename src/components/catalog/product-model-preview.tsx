"use client";

import dynamic from "next/dynamic";
import type { ReactNode } from "react";
import type { Product3DModel } from "@/types/product";
import styles from "./product-model-preview.module.css";

const ProductViewerCanvas = dynamic(() => import("@/components/three/ProductViewerCanvas"), {
  ssr: false,
  loading: () => <div className={styles.state} role="status">در حال آماده‌سازی صحنه سه‌بعدی…</div>,
});

const noHotspotSelect = () => undefined;

export function ProductModelPreview({
  model,
  fallback,
}: {
  model: Product3DModel;
  fallback?: ReactNode;
}) {
  return (
    <div className={styles.preview}>
      <ProductViewerCanvas
        modelUrl={model.url}
        model={model}
        fallback={fallback ?? <div className={styles.state}>پیش‌نمایش سه‌بعدی در دسترس نیست.</div>}
        autoRotate={false}
        active
        selectedVariantId={null}
        exploded={false}
        lightingPreset="studio"
        selectedHotspotId={null}
        onHotspotSelect={noHotspotSelect}
      />
    </div>
  );
}
