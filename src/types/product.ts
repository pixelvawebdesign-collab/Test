export const PRODUCT_CATEGORIES = [
  "smartphones",
  "tablets",
  "smartwatches",
  "audio",
  "accessories",
] as const;

export type ProductCategory = (typeof PRODUCT_CATEGORIES)[number];

export const PRODUCT_BRANDS = [
  "Apple",
  "Samsung",
  "Xiaomi",
  "Google",
  "OnePlus",
  "Nothing",
  "CMF",
] as const;

export type ProductBrand = (typeof PRODUCT_BRANDS)[number];

export type ProductSpecification = {
  label: string;
  value: string;
};

export type ProductVariant = {
  id: string;
  label: string;
  value: string;
};

export type Product = {
  id: string;
  slug: string;
  brand: ProductBrand;
  model: string;
  name: string;
  category: ProductCategory;
  releaseYear?: number;
  summary: string;
  colors: readonly string[];
  variants: readonly ProductVariant[];
  specifications: readonly ProductSpecification[];
  price: {
    state: "placeholder";
    amount: null;
    currency: null;
  };
  availability: "unknown";
  image: string | null;
  gallery: readonly string[];
  model3d: null;
  source: {
    label: string;
    url: string;
    checkedAt: "2026-12-15";
  };
  imageSource?: {
    label: string;
    url: string;
    license: string;
    dimensions?: string;
  };
  seo: {
    title: string;
    description: string;
  };
};
