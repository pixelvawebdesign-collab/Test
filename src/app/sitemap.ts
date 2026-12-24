import type { MetadataRoute } from "next";
import { products } from "@/data/products";
import { getPublishedBrandSlugs } from "@/lib/brand-routing";

export const dynamic = "force-static";

const siteUrl = "https://pixelvawebdesign-collab.github.io/Test";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticRoutes = [
    "", "/products", "/search", "/brands", "/favorites", "/cart", "/compare", "/finder", "/about", "/contact", "/shipping", "/returns",
    "/faq", "/privacy", "/terms", "/new-arrivals", "/best-sellers", "/accessories",
  ];

  return [
    ...staticRoutes.map((route) => ({
      url: `${siteUrl}${route}/`,
      changeFrequency: "weekly" as const,
    })),
    ...[...new Set(products.map((product) => product.category))].map((category) => ({
      url: `${siteUrl}/categories/${category}/`,
      changeFrequency: "weekly" as const,
    })),
    ...getPublishedBrandSlugs(products).map((brand) => ({
      url: `${siteUrl}/brands/${brand}/`,
      changeFrequency: "weekly" as const,
    })),
    ...products.map((product) => ({
      url: `${siteUrl}/products/${product.slug}/`,
      changeFrequency: "monthly" as const,
    })),
  ];
}
