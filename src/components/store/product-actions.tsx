"use client";

import { useState } from "react";
import type { Product } from "@/types/product";
import { useStore } from "./store-provider";
import styles from "./product-actions.module.css";

export function ProductActions({ product }: { product: Product }) {
  const { addToCart, compareIds, toggleCompare, favoriteIds, toggleFavorite } = useStore();
  const [selectedVariantId, setSelectedVariantId] = useState(product.variants[0]?.id ?? "");
  const [selectedColor, setSelectedColor] = useState(product.colors[0] ?? "");
  const [quantity, setQuantity] = useState(1);
  const [message, setMessage] = useState("");

  const isCompared = compareIds.includes(product.id);
  const isFavorite = favoriteIds.includes(product.id);

  function handleAdd() {
    addToCart({
      productId: product.id,
      variantId: selectedVariantId || undefined,
      color: selectedColor || undefined,
      quantity,
    });
    setMessage(`${quantity} عدد از محصول به سبد نمایشی اضافه شد.`);
  }

  function handleFavorite() {
    const added = toggleFavorite(product.id);
    setMessage(added ? "محصول به علاقه‌مندی‌ها اضافه شد." : "محصول از علاقه‌مندی‌ها حذف شد.");
  }

  function handleCompare() {
    const accepted = toggleCompare(product.id);
    if (!accepted) {
      setMessage("حداکثر چهار محصول را می‌توان مقایسه کرد.");
      return;
    }
    setMessage(isCompared ? "محصول از مقایسه حذف شد." : "محصول به مقایسه اضافه شد.");
  }

  return (
    <div className={styles.actions}>
      {product.colors.length > 0 ? (
        <fieldset className={styles.choiceGroup}>
          <legend>انتخاب رنگ</legend>
          <div className={styles.choices}>
            {product.colors.map((color) => (
              <button
                type="button"
                key={color}
                className={selectedColor === color ? styles.selected : ""}
                aria-pressed={selectedColor === color}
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
          <span>انتخاب پیکربندی</span>
          <select
            value={selectedVariantId}
            onChange={(event) => setSelectedVariantId(event.target.value)}
          >
            {product.variants.map((variant) => (
              <option value={variant.id} key={variant.id}>
                {variant.label}: {variant.value}
              </option>
            ))}
          </select>
        </label>
      ) : null}

      <div className={styles.quantityControl}>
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

      <div className={styles.buttons}>
        <button className={styles.addButton} type="button" onClick={handleAdd}>
          افزودن به سبد نمایشی
        </button>
        <button
          className={styles.favoriteButton}
          type="button"
          aria-pressed={isFavorite}
          onClick={handleFavorite}
        >
          {isFavorite ? "♥ ذخیره‌شده" : "♡ افزودن به علاقه‌مندی‌ها"}
        </button>
        <button
          className={styles.compareButton}
          type="button"
          aria-pressed={isCompared}
          onClick={handleCompare}
        >
          {isCompared ? "حذف از مقایسه" : "مقایسه محصول"}
        </button>
      </div>
      <p className={styles.notice} aria-live="polite">{message}</p>
      <p className={styles.localCartNote}>
        سبد نمایشی فقط در همین مرورگر ذخیره می‌شود؛ ثبت سفارش، پرداخت و بررسی موجودی در این نسخه فعال نیست.
      </p>
    </div>
  );
}
