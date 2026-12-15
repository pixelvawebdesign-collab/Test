import type { Product, ProductCategory } from "@/types/product";
import styles from "./product-visual.module.css";

const categoryAbbreviations: Record<ProductCategory, string> = {
  smartphones: "DEVICE / 01",
  tablets: "DEVICE / 02",
  smartwatches: "WEARABLE / 03",
  audio: "AUDIO / 04",
  accessories: "OBJECT / 05",
};

export function ProductVisual({
  product,
  size = "card",
}: {
  product: Product;
  size?: "card" | "detail";
}) {
  return (
    <div
      className={`${styles.visual} ${size === "detail" ? styles.detail : ""} ${product.image ? styles.hasImage : ""}`}
      role="img"
      aria-label={`تصویر ${product.name}`}
    >
      <div className={styles.topline}>
        <span>{product.brand.toUpperCase()}</span>
        <span>{categoryAbbreviations[product.category]}</span>
      </div>
      {product.image ? (
        <img className={styles.productImage} src={product.image} alt="" loading="lazy" decoding="async" />
      ) : (
        <div className={styles.symbol} aria-hidden="true">
          {product.category === "smartphones" ? "▯" : null}
          {product.category === "tablets" ? "▭" : null}
          {product.category === "smartwatches" ? "◉" : null}
          {product.category === "audio" ? "⌁" : null}
          {product.category === "accessories" ? "◇" : null}
        </div>
      )}
      <div className={styles.caption}>
        <strong>{product.model}</strong>
        <span>{product.image ? "تصویر محصول • منبع ثبت‌شده در اطلاعات محصول" : "تصویر رسمی در انتظار بارگذاری"}</span>
      </div>
      <span className={styles.cornerMark} aria-hidden="true">N.</span>
    </div>
  );
}
