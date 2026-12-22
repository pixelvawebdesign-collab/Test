import Image from "next/image";
import type { Product, ProductCategory } from "@/types/product";
import styles from "./product-visual.module.css";

const categoryAbbreviations: Record<ProductCategory, string> = {
  smartphones: "DEVICE / 01",
  tablets: "DEVICE / 02",
  smartwatches: "WEARABLE / 03",
  audio: "AUDIO / 04",
  accessories: "OBJECT / 05",
  computers: "COMPUTING / 06",
  cameras: "IMAGING / 07",
  gaming: "GAMING / 08",
  networking: "NETWORK / 09",
  displays: "DISPLAY / 10",
};

export function ProductVisual({
  product,
  size = "card",
}: {
  product: Product;
  size?: "card" | "detail";
}) {
  const imageSrc = product.image
    ? product.image.startsWith("/")
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${product.image}`
      : product.image
    : null;

  return (
    <div
      className={`${styles.visual} ${size === "detail" ? styles.detail : ""} ${imageSrc ? styles.hasImage : ""}`}
      role="img"
      aria-label={`تصویر ${product.name}`}
    >
      <div className={styles.topline}>
        <span>{product.brand.toUpperCase()}</span>
        <span>{categoryAbbreviations[product.category]}</span>
      </div>
      {imageSrc ? (
        <Image className={styles.productImage} src={imageSrc} alt="" width={1200} height={1200} sizes={size === "detail" ? "(max-width: 700px) 100vw, 50vw" : "(max-width: 700px) 50vw, 25vw"} unoptimized loading="lazy" decoding="async" />
      ) : (
        <div className={styles.symbol} aria-hidden="true">
          {product.category === "smartphones" ? "▯" : null}
          {product.category === "tablets" ? "▭" : null}
          {product.category === "smartwatches" ? "◉" : null}
          {product.category === "audio" ? "⌁" : null}
          {product.category === "accessories" ? "◇" : null}
          {product.category === "computers" ? "▱" : null}
          {product.category === "cameras" ? "◎" : null}
          {product.category === "gaming" ? "⌘" : null}
          {product.category === "networking" ? "⌁" : null}
          {product.category === "displays" ? "▭" : null}
        </div>
      )}
      <div className={styles.caption}>
        <strong>{product.model}</strong>
        <span>{product.imageKind === "generic-cc0" ? "PNG شفاف • رندر سه‌بعدی عمومی • CC0 1.0" : product.imageKind === "brand-official-cutout" ? "تصویر رسمی برند • PNG شفاف و برش‌خورده" : product.imageKind === "brand-official-product-photo" ? "عکس رسمی محصول • منبع سازنده" : product.image ? "تصویر محصول • منبع ثبت‌شده در اطلاعات محصول" : "تصویر دقیق این مدل در انتظار تأیید"}</span>
      </div>
      <span className={styles.cornerMark} aria-hidden="true">N.</span>
    </div>
  );
}
