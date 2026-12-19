"use client";

import { useState } from "react";
import type { Product } from "@/types/product";
import { useStore } from "./store-provider";
import { ProductQuickView } from "./product-quick-view";
import styles from "./product-quick-actions.module.css";

export function ProductQuickActions({ product }: { product: Product }) {
  const { addToCart, compareIds, toggleCompare, favoriteIds, toggleFavorite } = useStore();
  const [message, setMessage] = useState("");
  const isCompared = compareIds.includes(product.id);
  const isFavorite = favoriteIds.includes(product.id);

  function add() {
    addToCart({
      productId: product.id,
      variantId: product.variants[0]?.id,
      color: product.colors[0],
    });
    setMessage("به سبد نمایشی اضافه شد");
  }

  function compare() {
    const accepted = toggleCompare(product.id);
    if (!accepted) {
      setMessage("حداکثر ۴ محصول");
    } else {
      setMessage(isCompared ? "از مقایسه حذف شد" : "به مقایسه اضافه شد");
    }
  }

  function favorite() {
    const added = toggleFavorite(product.id);
    setMessage(added ? "به علاقه‌مندی‌ها اضافه شد" : "از علاقه‌مندی‌ها حذف شد");
  }

  return (
    <div className={styles.actions}>
      <ProductQuickView product={product} />
      <button type="button" onClick={add}>افزودن به سبد</button>
      <button type="button" onClick={compare} aria-pressed={isCompared}>
        {isCompared ? "در مقایسه ✓" : "مقایسه"}
      </button>
      <button type="button" onClick={favorite} aria-pressed={isFavorite}>
        {isFavorite ? "♥ ذخیره‌شده" : "♡ علاقه‌مندی"}
      </button>
      <span className={styles.message} aria-live="polite">{message}</span>
    </div>
  );
}
