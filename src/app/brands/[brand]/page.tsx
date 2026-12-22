import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandLabels, products } from "@/data/products";
import type { ProductBrand } from "@/types/product";
import { ProductArchive } from "@/components/product/product-archive";

export const dynamicParams = false;

const brandSlugs: Record<string, ProductBrand> = {
  apple: "Apple",
  samsung: "Samsung",
  xiaomi: "Xiaomi",
  google: "Google",
  oneplus: "OnePlus",
  nothing: "Nothing",
  cmf: "CMF",
  anker: "Anker",
  canon: "Canon",
  gopro: "GoPro",
  dji: "DJI",
  sony: "Sony",
  jbl: "JBL",
  asus: "ASUS",
  playstation: "PlayStation",
  "tp-link": "TP-Link",
};

type Props = {
  params: Promise<{ brand: string }>;
};

export function generateStaticParams() {
  return Object.entries(brandSlugs)
    .filter(([, key]) => products.some((product) => product.brand === key))
    .map(([brand]) => ({ brand }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const brandName = brandSlugs[brand];

  return brandName
    ? {
        title: `${brandLabels[brandName]} — برندها`,
        description: `محصولات ثبت‌شده از برند ${brandLabels[brandName]} در کاتالوگ NOVA.`,
      }
    : { title: "برند پیدا نشد" };
}

export default async function BrandPage({ params }: Props) {
  const { brand } = await params;
  const brandName = brandSlugs[brand];

  if (!brandName) notFound();

  const items = products.filter((product) => product.brand === brandName);

  return (
    <ProductArchive
      eyebrow={`BRANDS / ${brandName.toUpperCase()}`}
      title={brandLabels[brandName]}
      description={`محصولات ثبت‌شده از ${brandLabels[brandName]}؛ اطلاعات فنی تنها در صورت وجود منبع معتبر نمایش داده می‌شود.`}
      items={items}
    />
  );
}
