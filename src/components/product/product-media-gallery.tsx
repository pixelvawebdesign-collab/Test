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
        updateInteraction({ zoomOpen: false });
      }
    }
    document.addEventListener("click", handleDocumentClick);
    return () => {
      document.removeEventListener("click", handleDocumentClick);
    };
  }, [zoomOpen]);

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
    >
      <div className={styles.stage}>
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
              onError={() => {
                updateInteraction({ imageLoading: false });
                updateInteraction({ imageError: true });
              }}
            />
            {imageLoading ? (
              <div className={styles.loadingOverlay} aria-hidden="true" />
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
              updateInteraction({ zoomOpen: true });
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
        onCancel={() => updateInteraction({ zoomOpen: false })}
      >
        <div className={styles.zoomContent}>
          <div className={styles.zoomHeader}>
            <span>{product.name}</span>
            <button type="button" onClick={() => updateInteraction({ zoomOpen: false })} aria-label="بستن بزرگ‌نمایی">×</button>
          </div>
          {resolvedImage ? <Image className={styles.zoomImage} src={resolvedImage} alt={activeImageMetadata?.alt ?? product.name} width={1600} height={1600} sizes="94vw" unoptimized /> : null}
        </div>
      </dialog>
    </div>
  );
}
