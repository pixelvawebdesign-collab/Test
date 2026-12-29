"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import type { Product } from "@/types/product";
import { ProductMediaGallery } from "@/components/product/product-media-gallery";
import { usePrefersReducedMotion } from "@/hooks/use-prefers-reduced-motion";
import type {
  Product3DLightingPreset,
  ProductViewerApi,
} from "./product-viewer-types";
import styles from "./ProductViewer3D.module.css";

const ProductViewerCanvas = dynamic(() => import("./ProductViewerCanvas"), {
  ssr: false,
  loading: () => (
    <div className={styles.loading} role="status">
      در حال آماده‌سازی نمایشگر سه‌بعدی…
    </div>
  ),
});

function resolveModelUrl(url: string) {
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  const normalized = url.startsWith("/") ? url : "/" + url;
  return basePath + normalized;
}

const lightingLabels: Record<Product3DLightingPreset, string> = {
  studio: "استودیویی",
  soft: "نرم",
  dramatic: "دراماتیک",
};

function ProductViewer3DContent({ product }: { product: Product }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(false);
  const [hasEntered, setHasEntered] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [exploded, setExploded] = useState(false);
  const [lightingPreset, setLightingPreset] =
    useState<Product3DLightingPreset>("studio");
  const [selectedVariantId, setSelectedVariantId] = useState<string | null>(
    product.model3d?.materialVariants?.[0]?.id ?? null,
  );
  const [selectedHotspotId, setSelectedHotspotId] = useState<string | null>(null);
  const [viewerApi, setViewerApi] = useState<ProductViewerApi | null>(null);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [fullscreenNotice, setFullscreenNotice] = useState("");
  const reducedMotion = usePrefersReducedMotion();
  const model = product.model3d;
  const hasVerifiedModel = Boolean(
    model && model.url.trim() && model.sourceUrl.trim() && model.license.trim(),
  );
  const variants = model?.materialVariants ?? [];
  const hotspots = model?.hotspots ?? [];
  const canExplode = (model?.explodedParts?.length ?? 0) > 0;
  const activeHotspot = hotspots.find(
    (hotspot) => hotspot.id === selectedHotspotId,
  );

  useEffect(() => {
    function handleFullscreenChange() {
      setIsFullscreen(document.fullscreenElement === containerRef.current);
      setFullscreenNotice("");
    }

    document.addEventListener("fullscreenchange", handleFullscreenChange);
    return () => document.removeEventListener("fullscreenchange", handleFullscreenChange);
  }, []);

  useEffect(() => {
    function handleFullscreenEscape(event: KeyboardEvent) {
      if (
        event.key !== "Escape" ||
        document.fullscreenElement !== containerRef.current
      ) {
        return;
      }

      event.preventDefault();
      void document.exitFullscreen().catch(() => {
        setFullscreenNotice("برای خروج از تمام‌صفحه از کنترل خروج استفاده کنید.");
      });
    }

    document.addEventListener("keydown", handleFullscreenEscape, true);
    return () => document.removeEventListener("keydown", handleFullscreenEscape, true);
  }, []);

  async function toggleFullscreen() {
    const element = containerRef.current;
    if (!element) return;

    try {
      if (document.fullscreenElement === element) {
        await document.exitFullscreen();
        return;
      }

      if (typeof element.requestFullscreen !== "function") {
        setFullscreenNotice("حالت تمام‌صفحه در این مرورگر پشتیبانی نمی‌شود.");
        return;
      }

      if (document.fullscreenElement) {
        await document.exitFullscreen();
      }
      await element.requestFullscreen();
    } catch {
      setFullscreenNotice("امکان فعال‌سازی تمام‌صفحه وجود نداشت؛ نمایش معمولی همچنان فعال است.");
    }
  }

  useEffect(() => {
    const element = containerRef.current;
    if (!element || !hasVerifiedModel) return;

    if (!("IntersectionObserver" in window)) {
      const frame = globalThis.requestAnimationFrame(() => {
        setInView(true);
        setHasEntered(true);
      });
      return () => globalThis.cancelAnimationFrame(frame);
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
        نمایش سه‌بعدی در دسترس نیست یا بارگذاری نشد؛ تصویر و گالری محصول همچنان قابل استفاده هستند.
      </span>
    </div>
  );

  return (
    <div ref={containerRef} className={styles.viewer}>
      {hasVerifiedModel && model && hasEntered ? (
        <>
          <ProductViewerCanvas
            key={model.url}
            modelUrl={resolveModelUrl(model.url)}
            model={model}
            fallback={imageFallback}
            autoRotate={autoRotate && !reducedMotion}
            active={inView}
            selectedVariantId={selectedVariantId}
            exploded={exploded}
            lightingPreset={lightingPreset}
            selectedHotspotId={selectedHotspotId}
            onHotspotSelect={setSelectedHotspotId}
            onApiReady={setViewerApi}
          />

          <div className={styles.viewerControls} aria-label="کنترل‌های نمایش سه‌بعدی">
            <div className={styles.controlRow} role="group" aria-label="کنترل زاویه و بزرگ‌نمایی">
              <button
                type="button"
                className={styles.controlButton}
                aria-label="بازنشانی زاویه نمایش"
                title="بازنشانی زاویه و بزرگ‌نمایی"
                disabled={!viewerApi}
                onClick={() => viewerApi?.resetView()}
              >
                بازنشانی
              </button>
              <button
                type="button"
                className={styles.controlButton}
                aria-label="بزرگ‌نمایی مدل"
                title="بزرگ‌نمایی"
                disabled={!viewerApi}
                onClick={() => viewerApi?.zoomIn()}
              >
                +
              </button>
              <button
                type="button"
                className={styles.controlButton}
                aria-label="کوچک‌نمایی مدل"
                title="کوچک‌نمایی"
                disabled={!viewerApi}
                onClick={() => viewerApi?.zoomOut()}
              >
                −
              </button>
              <button
                type="button"
                className={styles.controlButton}
                aria-label={isFullscreen ? "خروج از تمام‌صفحه" : "نمایش تمام‌صفحه سه‌بعدی"}
                aria-pressed={isFullscreen}
                onClick={toggleFullscreen}
              >
                {isFullscreen ? "خروج از تمام‌صفحه" : "تمام‌صفحه"}
              </button>
              <button
                type="button"
                className={styles.controlButton}
                aria-pressed={autoRotate && !reducedMotion}
                disabled={reducedMotion}
                title={reducedMotion ? "با تنظیم کاهش حرکت غیرفعال است" : undefined}
                onClick={() => setAutoRotate((value) => !value)}
              >
                {reducedMotion
                  ? "چرخش خودکار خاموش"
                  : autoRotate
                    ? "توقف چرخش"
                    : "چرخش خودکار"}
              </button>
            </div>

            <div className={styles.controlRow} role="group" aria-label="نورپردازی مدل">
              {(Object.keys(lightingLabels) as Product3DLightingPreset[]).map((preset) => (
                <button
                  key={preset}
                  type="button"
                  className={styles.controlButton}
                  aria-pressed={lightingPreset === preset}
                  onClick={() => setLightingPreset(preset)}
                >
                  {lightingLabels[preset]}
                </button>
              ))}
              {canExplode ? (
                <button
                  type="button"
                  className={styles.controlButton}
                  aria-pressed={exploded}
                  onClick={() => setExploded((value) => !value)}
                >
                  {exploded ? "بازگشت قطعات" : "نمای انفجاری"}
                </button>
              ) : null}
            </div>
          </div>

          {variants.length > 1 ? (
            <div className={styles.variantTray} role="group" aria-label="تنظیم متریال مدل سه‌بعدی">
              <span className={styles.trayLabel}>نمایش متریال</span>
              {variants.map((variant) => (
                <button
                  key={variant.id}
                  type="button"
                  className={styles.variantButton}
                  aria-label={"انتخاب " + variant.label}
                  aria-pressed={selectedVariantId === variant.id}
                  title={variant.label}
                  onClick={() => setSelectedVariantId(variant.id)}
                >
                  <span
                    className={styles.variantSwatch}
                    style={{ backgroundColor: variant.color }}
                    aria-hidden="true"
                  />
                  <span>{variant.label}</span>
                </button>
              ))}
            </div>
          ) : null}

          {hotspots.length > 0 && activeHotspot ? (
            <aside className={styles.hotspotInfo} aria-live="polite">
              <div>
                <strong>{activeHotspot.title}</strong>
                <p>{activeHotspot.description}</p>
              </div>
              <button
                type="button"
                className={styles.hotspotClose}
                aria-label="بستن توضیحات نقطه تعاملی"
                onClick={() => setSelectedHotspotId(null)}
              >
                ×
              </button>
            </aside>
          ) : null}

          {fullscreenNotice ? (
            <p className={styles.fullscreenNotice} role="status">{fullscreenNotice}</p>
          ) : null}
          <p className={styles.interactionHint}>
            برای چرخاندن مدل، آن را بکشید؛ برای بزرگ‌نمایی از اسکرول یا دکمه‌ها استفاده کنید.
          </p>
        </>
      ) : (
        imageFallback
      )}
    </div>
  );
}

export function ProductViewer3D({ product }: { product: Product }) {
  return <ProductViewer3DContent key={product.id} product={product} />;
}
