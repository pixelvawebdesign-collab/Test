"use client";

import { useEffect, useId, useRef, useState } from "react";
import Link from "next/link";
import type { Product } from "@/types/product";
import { useStore } from "./store-provider";
import { ProductMediaGallery } from "@/components/product/product-media-gallery";
import { formatProductPrice } from "@/lib/product-pricing";
import { compatibilityRecords, deviceModels } from "@/data/device-compatibility";
import { compatibilityRelationLabels, getExactDeviceForProduct, getVerifiedCompatibilityRecords } from "@/lib/device-compatibility";
import { products } from "@/data/products";
import styles from "./product-quick-view.module.css";

export function ProductQuickView({ product }: { product: Product }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const titleId = useId();
  const [open, setOpen] = useState(false);
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id ?? "");
  const [selectedColor, setSelectedColor] = useState(product.colors[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");
  const { addToCart, favoriteIds, toggleFavorite, compareIds, toggleCompare } = useStore();

  const isFavorite = favoriteIds.includes(product.id);
  const isCompared = compareIds.includes(product.id);
  const exactDevice = getExactDeviceForProduct(product, deviceModels);
  const verifiedAccessoryRecords = exactDevice ? getVerifiedCompatibilityRecords(exactDevice.id, compatibilityRecords) : [];
  const verifiedDeviceRecords = compatibilityRecords.filter((record) => record.productId === product.id && record.status === "verified");
  const verifiedAccessoryMatches = verifiedAccessoryRecords
    .map((record) => ({ record, accessory: products.find((item) => item.id === record.productId) }))
    .filter((match): match is { record: typeof verifiedAccessoryRecords[number]; accessory: Product } => Boolean(match.accessory));
  const verifiedDeviceMatches = verifiedDeviceRecords
    .map((record) => ({ record, device: deviceModels.find((item) => item.id === record.deviceId) }))
    .filter((match): match is { record: typeof verifiedDeviceRecords[number]; device: (typeof deviceModels)[number] } => Boolean(match.device));

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (open && !dialog.open) {
      if (typeof dialog.showModal === "function") {
        dialog.showModal();
      } else {
        dialog.setAttribute("open", "");
      }
    } else if (!open && dialog.open) {
      if (typeof dialog.close === "function") {
        dialog.close();
      } else {
        dialog.removeAttribute("open");
      }
    }
  }, [open]);

  function closeDialog() {
    setOpen(false);
  }

  function addProductToCart() {
    addToCart({
      productId: product.id,
      variantId: selectedVariantId || undefined,
      color: selectedColor || undefined,
      quantity,
    });
    setMessage("محصول به سبد نمایشی اضافه شد؛ سفارش یا پرداختی انجام نشد.");
  }

  function toggleProductFavorite() {
    const added = toggleFavorite(product.id);
    setMessage(added ? "به علاقه‌مندی‌ها اضافه شد." : "از علاقه‌مندی‌ها حذف شد.");
  }

  function toggleProductComparison() {
    const accepted = toggleCompare(product.id);
    if (!accepted) {
      setMessage("حداکثر چهار محصول را می‌توان هم‌زمان مقایسه کرد.");
      return;
    }
    setMessage(isCompared ? "از فهرست مقایسه حذف شد." : "به فهرست مقایسه اضافه شد.");
  }

  return (
    <>
      <button
        className={styles.trigger}
        type="button"
        aria-haspopup="dialog"
        onClick={() => {
          setMessage("");
          setOpen(true);
        }}
      >
        نمایش سریع
      </button>

      <dialog
        ref={dialogRef}
        className={styles.dialog}
        aria-labelledby={titleId}
        onClose={() => setOpen(false)}
        onCancel={() => setOpen(false)}
      >
        <div className={styles.content}>
          <div className={styles.dialogHeader}>
            <span className={styles.eyebrow}>NOVA / QUICK VIEW</span>
            <button
              className={styles.close}
              type="button"
              aria-label="بستن نمایش سریع"
              onClick={closeDialog}
            >
              ×
            </button>
          </div>

          <div className={styles.layout}>
            <div className={styles.media}>
              <ProductMediaGallery key={product.id} product={product} />
            </div>

            <div className={styles.details}>
              <p className={styles.brand}>{product.brand} / {product.model}</p>
              <h2 id={titleId}>{product.name}</h2>
              <p className={styles.summary}>{product.summary}</p>

              {(verifiedAccessoryMatches.length > 0 || verifiedDeviceMatches.length > 0) ? (
                <section className={styles.compatibility} aria-label="سازگاری مستند محصول">
                  <strong>سازگاری تأییدشده</strong>
                  <ul className={styles.compatibilityList}>
                    {verifiedAccessoryMatches.map(({ record, accessory }) => (
                      <li className={styles.compatibilityItem} key={`${record.productId}:${record.deviceId}`}>
                        <div className={styles.compatibilityDetails}>
                          <Link href={`/products/${accessory.slug}`} onClick={closeDialog}>{accessory.name}</Link>
                          <span>{compatibilityRelationLabels[record.relationType]}</span>
                        </div>
                        <a
                          className={styles.compatibilitySource}
                          href={record.evidence[0]?.sourceUrl ?? exactDevice?.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          مشاهده مدرک سازگاری ↗
                        </a>
                      </li>
                    ))}
                    {verifiedDeviceMatches.map(({ record, device }) => (
                      <li className={styles.compatibilityItem} key={`${record.productId}:${record.deviceId}`}>
                        <div className={styles.compatibilityDetails}>
                          <strong>{device.manufacturer} {device.model}</strong>
                          <span>{compatibilityRelationLabels[record.relationType]}</span>
                        </div>
                        <a
                          className={styles.compatibilitySource}
                          href={record.evidence[0]?.sourceUrl ?? device.sourceUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          مشاهده مدرک سازگاری ↗
                        </a>
                      </li>
                    ))}
                  </ul>
                  <small>هر پیوند به مدرک سازنده برای همان رابطه دقیق باز می‌شود؛ نبودن رابطه به معنی ناسازگاری نیست.</small>
                </section>
              ) : null}

              <div className={styles.notice}>
                <span>قیمت</span>
                <strong>{formatProductPrice(product)}</strong>
              </div>
              <div className={styles.notice}>
                <span>موجودی</span>
                <strong>هنوز تأیید نشده</strong>
              </div>

              {product.colors.length > 0 ? (
                <fieldset className={styles.choiceGroup}>
                  <legend>رنگ معرفی‌شده</legend>
                  <div className={styles.choices}>
                    {product.colors.map((color) => (
                      <button
                        type="button"
                        key={color}
                        aria-pressed={selectedColor === color}
                        className={selectedColor === color ? styles.selected : ""}
                        onClick={() => setSelectedColor(color)}
                      >
                        {color}
                      </button>
                    ))}
                  </div>
                </fieldset>
              ) : null}

              {product.variants.length > 0 ? (
                <label className={styles.variantField}>
                  <span>پیکربندی</span>
                  <select
                    value={selectedVariantId}
                    onChange={(event) => setSelectedVariantId(event.target.value)}
                  >
                    {product.variants.map((variant) => (
                      <option key={variant.id} value={variant.id}>
                        {variant.label}: {variant.value}
                      </option>
                    ))}
                  </select>
                </label>
              ) : null}

              <div className={styles.quantity}>
                <span>تعداد</span>
                <button
                  type="button"
                  aria-label="کاهش تعداد"
                  disabled={quantity <= 1}
                  onClick={() => setQuantity((value) => Math.max(1, value - 1))}
                >
                  −
                </button>
                <output aria-live="polite">{quantity}</output>
                <button
                  type="button"
                  aria-label="افزایش تعداد"
                  disabled={quantity >= 99}
                  onClick={() => setQuantity((value) => Math.min(99, value + 1))}
                >
                  +
                </button>
              </div>

              <div className={styles.actions}>
                <button className={styles.addButton} type="button" onClick={addProductToCart}>
                  افزودن به سبد نمایشی
                </button>
                <button type="button" aria-pressed={isFavorite} onClick={toggleProductFavorite}>
                  {isFavorite ? "♥ ذخیره‌شده" : "♡ علاقه‌مندی"}
                </button>
                <button type="button" aria-pressed={isCompared} onClick={toggleProductComparison}>
                  {isCompared ? "در مقایسه" : "افزودن به مقایسه"}
                </button>
              </div>

              <p className={styles.message} role="status" aria-live="polite">{message}</p>
              <Link className={styles.detailsLink} href={"/products/" + product.slug} onClick={closeDialog}>
                مشاهده جزئیات کامل محصول <span aria-hidden="true">↗</span>
              </Link>
              <p className={styles.disclaimer}>
                این تعامل فقط در مرورگر انجام می‌شود؛ قیمت، موجودی، پرداخت و سفارش واقعی در دسترس نیستند.
              </p>
            </div>
          </div>
        </div>
      </dialog>
    </>
  );
}
