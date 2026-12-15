import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: { userAgent: "*", allow: "/" },
    sitemap: "https://pixelvawebdesign-collab.github.io/Test/sitemap.xml",
  };
}
