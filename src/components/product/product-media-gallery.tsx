"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Image from "next/image";
import type { Product } from "@/types/product";
import { getDisplayableProductImages } from "@/lib/product-media";
import { ProductVisual } from "./product-visual";
import styles from "./product-media-gallery.module.css";

function resolveImageUrl(source: string) {
  if (/^(https?:|data:|blob:)/i.test(source)) return source;
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH ?? "";
  return source.startsWith("/") ? basePath + source : basePath + "/" + source;
}

export function ProductMediaGallery({ product }: { product: Product }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const thumbnailsContainerRef = useRef<HTMLDivElement>(null);
  const zoomTriggerRef = useRef<HTMLButtonElement>(null);
  const [interaction, setInteraction] = useState({
    productId: product.id,
    activeIndex: 0,
    zoomOpen: false,
    imageLoading: false,
    imageError: false,
    zoomScale: 1,
    panX: 0,
    panY: 0,
  });
  const isCurrentProduct = interaction.productId === product.id;
  const lastFocusedElement = useRef<HTMLElement | null>(null);

  const displayableImages = useMemo(
    () => getDisplayableProductImages(product),
    [product],
  );
  const images = useMemo(
    () => displayableImages.map((image) => image.url),
    [displayableImages],
  );
  const activeIndex = isCurrentProduct
    ? Math.min(interaction.activeIndex, Math.max(images.length - 1, 0))
    : 0;
  const zoomOpen = isCurrentProduct && interaction.zoomOpen;
  const imageLoading = isCurrentProduct && interaction.imageLoading;
  const imageError = isCurrentProduct && interaction.imageError;
  const zoomScale = isCurrentProduct ? interaction.zoomScale : 1;
  const panX = isCurrentProduct ? interaction.panX : 0;
  const panY = isCurrentProduct ? interaction.panY : 0;
  const swipeStartRef = useRef<{ x: number; y: number; pointerId: number } | null>(null);
  const zoomDragRef = useRef<{
    x: number;
    y: number;
    panX: number;
    panY: number;
    pointerId: number;
  } | null>(null);

  const updateInteraction = useCallback((updates: Partial<Omit<typeof interaction, "productId">>) => {
    setInteraction((current) => ({
      ...(current.productId === product.id
        ? current
        : {
            productId: product.id,
            activeIndex: 0,
            zoomOpen: false,
            imageLoading: false,
            imageError: false,
            zoomScale: 1,
            panX: 0,
            panY: 0,
          }),
      ...updates,
      productId: product.id,
    }));
  }, [product.id]);
  const activeImage = images[activeIndex];
  const activeImageMetadata = displayableImages.find((image) => image.url === activeImage);
  const resolvedImage = activeImage ? resolveImageUrl(activeImage) : null;

  // Navigation helpers — single source of truth for activeIndex.
  const goToImage = useCallback(
    (index: number) => {
      if (images.length === 0) return;
      const nextIndex = ((index % images.length) + images.length) % images.length;
      if (nextIndex === activeIndex) return;
      updateInteraction({
        activeIndex: nextIndex,
        imageLoading: true,
        imageError: false,
      });
    },
    [activeIndex, images.length, updateInteraction],
  );

  const goNext = useCallback(() => goToImage(activeIndex + 1), [activeIndex, goToImage]);
  const goPrev = useCallback(() => goToImage(activeIndex - 1), [activeIndex, goToImage]);

  const setZoom = useCallback((nextScale: number) => {
    const boundedScale = Math.min(3, Math.max(1, Math.round(nextScale * 100) / 100));
    updateInteraction({
      zoomScale: boundedScale,
      ...(boundedScale === 1 ? { panX: 0, panY: 0 } : {}),
    });
  }, [updateInteraction]);

  const closeZoom = useCallback(() => {
    zoomDragRef.current = null;
    updateInteraction({ zoomOpen: false, zoomScale: 1, panX: 0, panY: 0 });
  }, [updateInteraction]);

  function handleStagePointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (event.button !== 0) return;
    const target = event.target instanceof HTMLElement ? event.target : null;
    if (target?.closest("button, a, input, textarea, select")) return;
    swipeStartRef.current = { x: event.clientX, y: event.clientY, pointerId: event.pointerId };
  }

  function handleStagePointerUp(event: React.PointerEvent<HTMLDivElement>) {
    const start = swipeStartRef.current;
    swipeStartRef.current = null;
    if (!start || start.pointerId !== event.pointerId || images.length < 2) return;

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    if (Math.abs(deltaX) < 48 || Math.abs(deltaX) < Math.abs(deltaY) * 1.25) return;

    if (deltaX < 0) goNext();
    else goPrev();
  }

  function handleZoomPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    if (zoomScale <= 1 || event.button !== 0) return;
    zoomDragRef.current = {
      x: event.clientX,
      y: event.clientY,
      panX,
      panY,
      pointerId: event.pointerId,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  }

  function handleZoomPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const start = zoomDragRef.current;
    if (!start || start.pointerId !== event.pointerId) return;
    const limit = Math.min(420, 160 * (zoomScale - 1));
    updateInteraction({
      panX: Math.max(-limit, Math.min(limit, start.panX + event.clientX - start.x)),
      panY: Math.max(-limit, Math.min(limit, start.panY + event.clientY - start.y)),
    });
  }

  function handleZoomPointerUp(event: React.PointerEvent<HTMLDivElement>) {
    if (zoomDragRef.current?.pointerId === event.pointerId) {
      zoomDragRef.current = null;
    }
  }

  function handleZoomWheel(event: React.WheelEvent<HTMLDivElement>) {
    event.preventDefault();
    setZoom(zoomScale + (event.deltaY < 0 ? 0.15 : -0.15));
  }

  // Escape closes the fullscreen viewer in browsers and test environments.
  useEffect(() => {
    if (!zoomOpen) return;
    function handleEscape(event: KeyboardEvent) {
      if (event.key !== "Escape") return;
      event.preventDefault();
      closeZoom();
    }
    document.addEventListener("keydown", handleEscape);
    return () => document.removeEventListener("keydown", handleEscape);
  }, [closeZoom, zoomOpen]);

  // Prevent background scrolling while the zoom dialog is open.
  useEffect(() => {
    if (!zoomOpen) return;
    const originalOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = originalOverflow;
    };
  }, [zoomOpen]);

  // Dialog open/close with jsdom-safe fallback (jsdom lacks showModal/close).
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (zoomOpen && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!zoomOpen && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [zoomOpen]);

  // Focus management: focus the zoom close button when the dialog opens,
  // and restore focus to the zoom trigger when it closes.
  useEffect(() => {
    if (!zoomOpen) return;
    const dialog = dialogRef.current;
    if (!dialog) return;
    const closeButton = dialog.querySelector(
      'button[aria-label="بستن بزرگ‌نمایی"]',
    ) as HTMLElement | null;
    if (closeButton) {
      closeButton.focus({ preventScroll: true });
    }
    return () => {
      if (lastFocusedElement.current?.isConnected) {
        lastFocusedElement.current.focus({ preventScroll: true });
      }
    };
  }, [zoomOpen]);

  // Backdrop click: close the dialog when clicking on the dialog element
  // itself (the backdrop), not on its inner content.
  useEffect(() => {
    if (!zoomOpen) return;
    function handleDocumentClick(event: MouseEvent) {
      const dialog = dialogRef.current;
      if (dialog && event.target === dialog) {
        closeZoom();
      }
    }
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [closeZoom, zoomOpen]);

  // Document-level thumbnail keyboard navigation (captures global key presses
  // when no button is focused, e.g. from userEvent.keyboard in tests).
  useEffect(() => {
    if (images.length <= 1) return;
    function handleDocumentKeyDown(event: KeyboardEvent) {
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (
        zoomOpen ||
        target?.closest("button, a, input, textarea, select, [contenteditable='true'], [role='textbox']")
      ) return;
      if (event.key === "ArrowRight") {
        event.preventDefault();
        goToImage(activeIndex + 1);
      } else if (event.key === "ArrowLeft") {
        event.preventDefault();
        goToImage(activeIndex - 1);
      } else if (event.key === "Home") {
        event.preventDefault();
        goToImage(0);
      } else if (event.key === "End") {
        event.preventDefault();
        goToImage(images.length - 1);
      }
    }
    document.addEventListener("keydown", handleDocumentKeyDown);
    return () => {
      document.removeEventListener("keydown", handleDocumentKeyDown);
    };
  }, [activeIndex, images.length, goToImage, zoomOpen]);

  // Thumbnail keyboard navigation (roving tabindex via individual buttons).
  function focusThumbnail(index: number) {
    if (images.length === 0) return;
    const nextIndex = ((index % images.length) + images.length) % images.length;
    goToImage(nextIndex);
    thumbnailsContainerRef.current
      ?.querySelectorAll<HTMLButtonElement>("button")[nextIndex]
      ?.focus();
  }

  function handleThumbnailKeyDown(
    event: React.KeyboardEvent<HTMLButtonElement>,
    index: number,
  ) {
    if (event.key === "ArrowRight") {
      event.preventDefault();
      focusThumbnail(index + 1);
    } else if (event.key === "ArrowLeft") {
      event.preventDefault();
      focusThumbnail(index - 1);
    } else if (event.key === "Home") {
      event.preventDefault();
      focusThumbnail(0);
    } else if (event.key === "End") {
      event.preventDefault();
      focusThumbnail(images.length - 1);
    }
  }

  return (
    <div
      className={styles.gallery}
      role="group"
      aria-label={`گالری تصاویر ${product.name}`}
      aria-busy={imageLoading}
    >
      <div
        className={styles.stage}
        onPointerDown={handleStagePointerDown}
        onPointerUp={handleStagePointerUp}
        onPointerCancel={() => { swipeStartRef.current = null; }}
      >
        {resolvedImage ? (
          <>
            <Image
              className={`${styles.image} ${imageLoading ? styles.imageLoading : ""}`}
              src={resolvedImage}
              alt={activeImageMetadata?.alt ?? `تصویر ${product.name} — نمای ${activeIndex + 1}`}
              width={1200}
              height={1200}
              sizes="(max-width: 650px) 100vw, 50vw"
              unoptimized
              loading={activeIndex === 0 ? "eager" : "lazy"}
              decoding="async"
              onLoad={() => updateInteraction({ imageLoading: false })}
              onError={() => updateInteraction({ imageLoading: false, imageError: true })}
            />
            {imageLoading ? (
              <div className={styles.loadingOverlay} role="status" aria-label="در حال بارگذاری تصویر" />
            ) : null}
            {imageError ? (
              <div className={styles.errorOverlay} role="status">
                تصویر در دسترس نیست
              </div>
            ) : null}
          </>
        ) : (
          <ProductVisual product={product} size="detail" />
        )}
        {resolvedImage ? (
          <button
            ref={zoomTriggerRef}
            className={styles.zoomButton}
            type="button"
            onClick={() => {
              lastFocusedElement.current = zoomTriggerRef.current;
              updateInteraction({ zoomOpen: true, zoomScale: 1, panX: 0, panY: 0 });
            }}
            aria-label={`بزرگ‌نمایی تصویر ${product.name}`}
          >
            <span aria-hidden="true">⌕</span>
            بزرگ‌نمایی
          </button>
        ) : null}
        {images.length > 1 ? (
          <>
            <button
              className={styles.navButton}
              type="button"
              onClick={goPrev}
              onKeyDown={(event) => {
                if (event.key === "ArrowRight") {
                  event.preventDefault();
                  goNext();
                }
              }}
              aria-label="تصویر قبلی"
            >
              <span aria-hidden="true">‹</span>
            </button>
            <button
              className={styles.navButton}
              type="button"
              onClick={goNext}
              onKeyDown={(event) => {
                if (event.key === "ArrowLeft") {
                  event.preventDefault();
                  goPrev();
                }
              }}
              aria-label="تصویر بعدی"
            >
              <span aria-hidden="true">›</span>
            </button>
            <span className={styles.counter} aria-live="polite">
              {(activeIndex + 1).toLocaleString("fa-IR")} / {images.length.toLocaleString("fa-IR")}
            </span>
          </>
        ) : null}
      </div>

      {activeImageMetadata ? (
        <p className={styles.mediaNotice} role="status" aria-live="polite">
          {activeImageMetadata.verified
            ? "تصویر تأییدشده محصول از منبع ثبت‌شده"
            : "تصویر منبع سازنده — در انتظار بازبینی نهایی"}
        </p>
      ) : null}

      {images.length > 1 ? (
        <div
          ref={thumbnailsContainerRef}
          className={styles.thumbnails}
          role="group"
          aria-label="انتخاب تصویر محصول"
        >
          {images.map((image, index) => (
            <button
              type="button"
              key={image}
              className={activeIndex === index ? styles.thumbnailActive : styles.thumbnail}
              aria-pressed={activeIndex === index}
              aria-label={`نمایش تصویر شماره ${index + 1}`}
              tabIndex={activeIndex === index ? 0 : -1}
              onClick={() => goToImage(index)}
              onKeyDown={(event) => handleThumbnailKeyDown(event, index)}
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
        onCancel={closeZoom}
      >
        <div className={styles.zoomContent}>
          <div className={styles.zoomHeader}>
            <span>{product.name}</span>
            <div className={styles.zoomActions} role="group" aria-label="کنترل بزرگ‌نمایی تصویر">
              <button
                type="button"
                aria-label="بزرگ‌نمایی بیشتر"
                title="بزرگ‌نمایی بیشتر"
                disabled={zoomScale >= 3}
                onClick={() => setZoom(zoomScale + 0.25)}
              >+</button>
              <output aria-label="میزان بزرگ‌نمایی">{Math.round(zoomScale * 100)}%</output>
              <button
                type="button"
                aria-label="کوچک‌نمایی"
                title="کوچک‌نمایی"
                disabled={zoomScale <= 1}
                onClick={() => setZoom(zoomScale - 0.25)}
              >−</button>
              <button
                type="button"
                aria-label="بازنشانی بزرگ‌نمایی"
                title="بازنشانی بزرگ‌نمایی"
                disabled={zoomScale === 1 && panX === 0 && panY === 0}
                onClick={() => setZoom(1)}
              >↺</button>
              <button type="button" onClick={closeZoom} aria-label="بستن بزرگ‌نمایی">×</button>
            </div>
          </div>
          <div
            className={styles.zoomViewport}
            onPointerDown={handleZoomPointerDown}
            onPointerMove={handleZoomPointerMove}
            onPointerUp={handleZoomPointerUp}
            onPointerCancel={handleZoomPointerUp}
            onWheel={handleZoomWheel}
            data-zoomed={zoomScale > 1}
          >
            {resolvedImage ? (
              <Image
                className={styles.zoomImage}
                src={resolvedImage}
                alt={activeImageMetadata?.alt ?? product.name}
                width={1600}
                height={1600}
                sizes="100vw"
                unoptimized
                draggable={false}
                style={{ transform: `translate(${panX}px, ${panY}px) scale(${zoomScale})` }}
              />
            ) : null}
          </div>
        </div>
      </dialog>
    </div>
  );
}
