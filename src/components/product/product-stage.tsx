"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { Product, ProductCategory } from "@/types/product";
import { ProductMediaGallery } from "./product-media-gallery";
import styles from "./product-stage.module.css";

const LazyProductViewer3D = dynamic(
  () => import("@/components/three/ProductViewer3D").then((module) => module.ProductViewer3D),
  {
    ssr: false,
    loading: () => <div className={styles.viewerLoading} role="status">در حال آماده‌سازی نمایش سه‌بعدی…</div>,
  },
);

export type ProductStageProfile =
  | "smartphone"
  | "wearable"
  | "tablet"
  | "audio"
  | "accessory"
  | "general";

export function getProductStageProfile(category: ProductCategory): ProductStageProfile {
  switch (category) {
    case "smartphones":
      return "smartphone";
    case "smartwatches":
      return "wearable";
    case "tablets":
      return "tablet";
    case "audio":
      return "audio";
    case "accessories":
      return "accessory";
    default:
      return "general";
  }
}

function getModelSourceLabel(sourceUrl: string): string {
  try {
    return new URL(sourceUrl).hostname;
  } catch {
    return "مشاهده منبع ثبت‌شده";
  }
}

function hasUsableProductModel(product: Product): boolean {
  const model = product.model3d;
  return Boolean(model?.url.trim() && model.sourceUrl.trim() && model.license.trim());
}

export function ProductStage({ product }: { product: Product }) {
  const [mode, setMode] = useState<"images" | "3d">("images");
  const modelAvailable = hasUsableProductModel(product);
  const profile = getProductStageProfile(product.category);
  const modelIsIllustrative = Boolean(
    product.model3d &&
    (
      product.model3d.accuracy === "illustrative" ||
      product.brand === "Generic" ||
      product.imageKind === "generic-cc0"
    ),
  );

  return (
    <section
      className={`${styles.stage} ${styles[profile]}`}
      aria-label={`محیط نمایش ${product.name}`}
      data-stage-profile={profile}
      data-stage-mode={mode}
    >
      <div className={styles.architecture} aria-hidden="true">
        <span className={styles.orbitLine} />
        <span className={styles.platform} />
        <span className={styles.alignmentMark} />
      </div>

      <header className={styles.stageHeader}>
        <p>PRODUCT / SHOWCASE</p>
        <span>01 — {product.category.toUpperCase()}</span>
      </header>

      <div className={styles.surface}>
        {mode === "images" || !modelAvailable ? (
          <ProductMediaGallery key={product.id} product={product} />
        ) : (
          <LazyProductViewer3D product={product} />
        )}
      </div>

      {modelAvailable ? (
        <div className={styles.modeSwitcher} role="group" aria-label="حالت نمایش محصول">
          <button
            type="button"
            aria-pressed={mode === "images"}
            onClick={() => setMode("images")}
          >
            تصاویر محصول
          </button>
          <button
            type="button"
            aria-pressed={mode === "3d"}
            onClick={() => setMode("3d")}
          >
            {modelIsIllustrative ? "مدل مرجع سه‌بعدی" : "نمایش سه‌بعدی"}
          </button>
        </div>
      ) : null}

      {modelAvailable && product.model3d ? (
        <>
          <p className={styles.modelDisclosure} role="note">
            {modelIsIllustrative
              ? "این یک مدل مرجع عمومی برای نمایش فرم کلی دسته‌بندی است؛ هندسه و جزئیات اختصاصی این محصول را بازسازی نمی‌کند."
              : "مدل سه‌بعدی با منبع و مجوز ثبت‌شده در اطلاعات محصول ارائه می‌شود."}
          </p>
          <details className={styles.modelProvenance}>
            <summary>مشاهده منبع و مجوز مدل سه‌بعدی</summary>
            <a href={product.model3d.sourceUrl} target="_blank" rel="noopener noreferrer">
              {getModelSourceLabel(product.model3d.sourceUrl)}
              <span aria-hidden="true">↗</span>
            </a>
            <p>{product.model3d.license}</p>
          </details>
        </>
      ) : (
        <p className={styles.modelDisclosure} role="note">
          برای این محصول مدل سه‌بعدی با منبع و مجوز ثبت‌شده در دسترس نیست؛ گالری تصاویر همچنان تجربه کامل نمایش محصول را فراهم می‌کند.
        </p>
      )}
    </section>
  );
}
