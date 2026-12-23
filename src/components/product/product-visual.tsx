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
  const manufacturerUrl = product.research?.manufacturerUrl;
  const verifiedImage = product.imageMetadata?.find((image) => image.verified);
  const pendingManufacturerImage =
    !verifiedImage && manufacturerUrl
      ? product.imageMetadata?.find(
          (image) => !image.verified && image.sourceUrl === manufacturerUrl,
        )
      : undefined;
  const displayImage = verifiedImage ?? pendingManufacturerImage;
  const isPendingImage = Boolean(displayImage && !displayImage.verified);
  const imageSrc = displayImage
    ? displayImage.url.startsWith("/")
      ? `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${displayImage.url}`
      : displayImage.url
    : null;

  return (
    <div
      className={`${styles.visual} ${size === "detail" ? styles.detail : ""} ${imageSrc ? styles.hasImage : ""}`}
      role="img"
      aria-label={imageSrc ? (isPendingImage ? `تصویر منبع سازنده ${product.name}، در انتظار بازبینی` : `تصویر تأییدشده ${product.name}`) : `تصویر ${product.name} در دسترس نیست` }
    >
      <div className={styles.topline}>
        <span>{product.brand.toUpperCase()}</span>
        <span>{categoryAbbreviations[product.category]}</span>
      </div>
      {imageSrc ? (
        <Image className={styles.productImage} src={imageSrc} alt={displayImage?.alt ?? ""} width={1200} height={1200} sizes={size === "detail" ? "(max-width: 700px) 100vw, 50vw" : "(max-width: 700px) 50vw, 25vw"} unoptimized loading="lazy" decoding="async" />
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
        <span>{isPendingImage ? "تصویر منبع سازنده • در انتظار بازبینی" : imageSrc ? "عکس محصول • منبع سازنده و هویت مدل تأیید شده" : "عکس دقیق این مدل هنوز تأیید نشده است"}</span>
      </div>
      <span className={styles.cornerMark} aria-hidden="true">N.</span>
    </div>
  );
}
