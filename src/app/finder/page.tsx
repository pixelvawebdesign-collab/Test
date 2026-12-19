import type { Metadata } from "next";
import { ProductFinder } from "@/components/product/product-finder";

export const metadata: Metadata = {
  title: "راهنمای انتخاب محصول",
  description: "فیلتر محصولات NOVA بر اساس دسته‌بندی، برند، رنگ و مشخصات ثبت‌شده.",
};

export default function FinderPage() {
  return <ProductFinder />;
}
