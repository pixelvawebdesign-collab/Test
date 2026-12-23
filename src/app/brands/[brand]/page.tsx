import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { brandLabels, products } from "@/data/products";
import { getBrandForSlug, getPublishedBrandSlugs } from "@/lib/brand-routing";
import { ProductArchive } from "@/components/product/product-archive";

export const dynamicParams = false;

type Props = {
  params: Promise<{ brand: string }>;
};

export function generateStaticParams() {
  return getPublishedBrandSlugs(products).map((brand) => ({ brand }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const brandName = getBrandForSlug(brand);

  return brandName
    ? {
        title: `${brandLabels[brandName]} — برندها`,
        description: `محصولات ثبت‌شده از برند ${brandLabels[brandName]} در کاتالوگ NOVA.`,
      }
    : { title: "برند پیدا نشد" };
}

export default async function BrandPage({ params }: Props) {
  const { brand } = await params;
  const brandName = getBrandForSlug(brand);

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
