"use client";

import { useState } from "react";
import type { Product } from "@/types/product";
import { useStore } from "./store-provider";
import styles from "./product-quick-actions.module.css";

export function ProductQuickActions({ product }: { product: Product }) {
  const { addToCart, compareIds, toggleCompare } = useStore();
  const [message, setMessage] = useState("");
  const isCompared = compareIds.includes(product.id);

  function add() {
    addToCart({
      productId: product.id,
      variantId: product.variants[0]?.id,
      color: product.colors[0],
    });
    setMessage("به سبد اضافه شد");
  }

  function compare() {
    const accepted = toggleCompare(product.id);
    if (!accepted) {
      setMessage("حداکثر ۳ محصول");
    } else {
      setMessage(isCompared ? "از مقایسه حذف شد" : "به مقایسه اضافه شد");
    }
  }

  return (
    <div className={styles.actions}>
      <button type="button" onClick={add}>افزودن به سبد</button>
      <button type="button" onClick={compare} aria-pressed={isCompared}>
        {isCompared ? "در مقایسه ✓" : "مقایسه"}
      </button>
      <span className={styles.message} aria-live="polite">{message}</span>
    </div>
  );
}
