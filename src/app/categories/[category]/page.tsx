import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { categoryLabels, products } from "@/data/products";
import type { ProductCategory } from "@/types/product";
import { ProductArchive } from "@/components/product/product-archive";

export const dynamicParams = false;

const categorySlugs: Record<string, ProductCategory> = {
  smartphones: "smartphones",
  tablets: "tablets",
  smartwatches: "smartwatches",
  audio: "audio",
  accessories: "accessories",
  computers: "computers",
  cameras: "cameras",
  gaming: "gaming",
  networking: "networking",
  displays: "displays",
};

type Props = {
  params: Promise<{ category: string }>;
};

export function generateStaticParams() {
  return Object.entries(categorySlugs)
    .filter(([, key]) => products.some((product) => product.category === key))
    .map(([category]) => ({ category }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { category } = await params;
  const key = categorySlugs[category];

  return key
    ? {
        title: `${categoryLabels[key]} — دسته‌بندی`,
        description: `مشاهده محصولات ثبت‌شده در دسته ${categoryLabels[key]}.`,
      }
    : { title: "دسته‌بندی پیدا نشد" };
}

export default async function CategoryPage({ params }: Props) {
  const { category } = await params;
  const key = categorySlugs[category];

  if (!key) notFound();

  const items = products.filter((product) => product.category === key);

  return (
    <ProductArchive
      eyebrow={`CATEGORIES / ${category.toUpperCase()}`}
      title={categoryLabels[key]}
      description={`محصولات ثبت‌شده در دسته ${categoryLabels[key]}؛ جزئیات تأییدنشده به‌عنوان اطلاعات واقعی نمایش داده نمی‌شوند.`}
      items={items}
    />
  );
}
