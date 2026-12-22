import type { MetadataRoute } from "next";
import { products } from "@/data/products";

export const dynamic = "force-static";

const siteUrl = "https://pixelvawebdesign-collab.github.io/Test";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "", "/products", "/search", "/favorites", "/cart", "/compare", "/finder", "/about", "/contact", "/shipping", "/returns",
    "/faq", "/privacy", "/terms", "/new-arrivals", "/best-sellers", "/accessories",
    "/brands/apple", "/brands/samsung", "/brands/xiaomi", "/brands/google",
    "/brands/oneplus", "/brands/nothing", "/brands/cmf", "/brands/canon", "/brands/gopro",
    "/brands/dji", "/brands/sony", "/brands/jbl", "/brands/asus", "/brands/playstation", "/brands/tp-link",
    "/categories/smartphones", "/categories/tablets", "/categories/smartwatches",
    "/categories/audio", "/categories/accessories", "/categories/computers", "/categories/cameras",
    "/categories/gaming", "/categories/networking", "/categories/displays",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route}/`,
      changeFrequency: "weekly" as const,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug}/`,
      changeFrequency: "monthly" as const,
    })),
  ];
}
