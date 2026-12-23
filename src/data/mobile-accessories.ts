import type { Product } from "@/types/product";

const notPriced = {
  state: "placeholder" as const,
  amount: null,
  currency: null,
};

function accessory(input: {
  id: string;
  slug: string;
  brand: Product["brand"];
  model: string;
  category?: Product["category"];
  summary: string;
  sourceLabel: string;
  sourceUrl: string;
  specifications?: readonly { label: string; value: string }[];
  variants?: readonly { id: string; label: string; value: string }[];
  image?: string;
  gallery?: readonly string[];
  imageSource?: NonNullable<Product["imageSource"]>;
  imageMetadata?: Product["imageMetadata"];
  imageKind?: Product["imageKind"];
}): Product {
  return {
    id: input.id,
    slug: input.slug,
    brand: input.brand,
    model: input.model,
    name: input.brand === "Generic" ? input.model : `${input.brand} ${input.model}`,
    category: input.category ?? "accessories",
    summary: input.summary,
    colors: [],
    variants: input.variants ?? [],
    specifications: input.specifications ?? [],
    price: notPriced,
    availability: "unknown",
    image: input.image ?? null,
    gallery: input.gallery ?? [],
    imageKind: input.imageKind,
    imageSource: input.imageSource,
    imageMetadata: input.imageMetadata,
    model3d: null,
    source: {
      label: input.sourceLabel,
      url: input.sourceUrl,
      checkedAt: "2026-12-23",
    },
    seo: {
      title: input.brand === "Generic" ? input.model : `${input.brand} ${input.model}`,
      description: input.summary,
    },
  };
}

const ANKER_MEDIA_LICENSE =
  "Official Anker product-page media. The project owner confirms NOVA has the required reuse authorization; source-specific conditions still apply. Human file-integrity and rights review remains pending.";

function officialAnkerMedia(model: string, sourceUrl: string, urls: readonly string[]) {
  return {
    image: urls[0],
    gallery: urls,
    imageKind: "brand-official-product-photo" as const,
    imageSource: {
      label: `Anker — ${model} official product gallery`,
      url: sourceUrl,
      license: ANKER_MEDIA_LICENSE,
    },
    imageMetadata: urls.map((url, index) => ({
      url,
      alt: `Anker ${model} — official product image ${index + 1}`,
      sourceUrl,
      sourceName: "Anker official product page",
      license: ANKER_MEDIA_LICENSE,
      verified: false,
    })),
  };
}

/**
 * Product records intentionally remain honest about media coverage:
 * a product is not given a stock image or a mismatched generic GLB.
 * Official image/model assets are attached only after their exact source
 * files and reuse authorization have been verified.
 */
export const mobileAccessoryProducts: readonly Product[] = [
  accessory({
    id: "anker-prime-67w-gan",
    slug: "anker-prime-67w-gan",
    brand: "Anker",
    model: "Prime 67W GaN Wall Charger (3 Ports)",
    summary: "شارژر دیواری سه‌درگاه با توان کل ۶۷ وات؛ دو درگاه USB-C و یک USB-A.",
    sourceLabel: "Anker official product page",
    sourceUrl: "https://www.anker.com/products/a2669-3-port-wall-charger",
    ...officialAnkerMedia("Prime 67W GaN Wall Charger (3 Ports)", "https://www.anker.com/products/a2669-3-port-wall-charger", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/Rectangle8.png?v=1796799260&width=1600",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A2669111_TD02_V1.jpg?v=1796799260&width=1600",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A2669111_TD03_V1.jpg?v=1796799260&width=1600",
    ]),
    specifications: [
      { label: "توان کل", value: "67 W" },
      { label: "درگاه‌ها", value: "2× USB-C، 1× USB-A" },
      { label: "شارژ هم‌زمان دو درگاه", value: "تا 65 W" },
    ],
  }),
  accessory({
    id: "anker-prime-power-bank-96k",
    slug: "anker-prime-power-bank-96k",
    brand: "Anker",
    model: "Prime Power Bank (9.6K, 65W, Fusion)",
    summary: "پاوربانک فشرده با ظرفیت ۹۶۰۰ میلی‌آمپرساعت و شارژ خروجی تا ۶۵ وات.",
    sourceLabel: "Anker official product page",
    sourceUrl: "https://www.anker.com/products/a1339-anker-prime-power-bank-9600mah-65w-fusion",
    ...officialAnkerMedia("Prime Power Bank (9.6K, 65W, Fusion)", "https://www.anker.com/products/a1339-anker-prime-power-bank-9600mah-65w-fusion", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Rich_image_TD01_US_V1_3840x.png?v=1796797771",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Richimage_TD03_US_V2_3840x.jpg?v=1796797771",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Richimage_TD04_US_V2_3840x.jpg?v=1796797771",
    ]),
    specifications: [
      { label: "ظرفیت", value: "9,600 mAh" },
      { label: "توان خروجی", value: "تا 65 W" },
      { label: "درگاه‌ها", value: "2× USB-C" },
    ],
  }),
  accessory({
    id: "anker-maggo-power-bank-10k",
    slug: "anker-maggo-power-bank-10k",
    brand: "Anker",
    model: "MagGo Power Bank (10K)",
    summary: "پاوربانک مغناطیسی با شارژ بی‌سیم Qi2، نمایشگر وضعیت و پایه نگه‌دارنده.",
    sourceLabel: "Anker official product page",
    sourceUrl: "https://www.anker.com/products/a1654-maggo-10000mah-qi2-power-bank-magsafe-compatible",
    ...officialAnkerMedia("MagGo Power Bank (10K)", "https://www.anker.com/products/a1654-maggo-10000mah-qi2-power-bank-magsafe-compatible", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD01_V1-removebg-preview_3840x.png?v=1796799212",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD02_V1_3840x.jpg?v=1796797790",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD03_V1_3840x.jpg?v=1796799212",
    ]),
    specifications: [
      { label: "ظرفیت", value: "10,000 mAh" },
      { label: "استاندارد شارژ بی‌سیم", value: "Qi2" },
      { label: "درگاه", value: "USB-C" },
    ],
  }),
  accessory({
    id: "generic-usbc-cable",
    slug: "usb-c-braided-cable",
    brand: "Generic",
    model: "کابل USB-C بافته‌شده",
    summary: "کابل شارژ و انتقال داده USB-C؛ توان و نرخ انتقال باید بر اساس SKU واقعی تعیین شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
  accessory({
    id: "generic-usbc-to-lightning",
    slug: "usb-c-to-lightning-cable",
    brand: "Generic",
    model: "کابل USB-C به Lightning",
    summary: "کابل اتصال USB-C به Lightning؛ گواهی و توان شارژ برای هر مدل باید جداگانه ثبت شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.apple.com/",
  }),
  accessory({
    id: "generic-car-charger",
    slug: "dual-port-car-charger",
    brand: "Generic",
    model: "شارژر فندکی دو درگاه",
    summary: "شارژر خودرو با دو خروجی؛ توان هر درگاه و پروتکل شارژ در انتظار انتخاب SKU.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
  accessory({
    id: "generic-wireless-charger",
    slug: "qi2-wireless-charging-pad",
    brand: "Generic",
    model: "پد شارژ بی‌سیم مغناطیسی",
    summary: "پد شارژ بی‌سیم مغناطیسی؛ سازگاری و توان باید مطابق گواهی محصول واقعی درج شود.",
    sourceLabel: "Wireless Power Consortium",
    sourceUrl: "https://www.wirelesspowerconsortium.com/",
  }),
  accessory({
    id: "generic-3in1-charger",
    slug: "3-in-1-wireless-charging-station",
    brand: "Generic",
    model: "پایه شارژ بی‌سیم سه‌کاره",
    summary: "ایستگاه شارژ هم‌زمان گوشی، ساعت و هدفون؛ توان و سازگاری وابسته به مدل انتخابی است.",
    sourceLabel: "Wireless Power Consortium",
    sourceUrl: "https://www.wirelesspowerconsortium.com/",
  }),
  accessory({
    id: "generic-screen-protector",
    slug: "tempered-glass-screen-protector",
    brand: "Generic",
    model: "محافظ صفحه شیشه‌ای",
    summary: "محافظ صفحه شیشه‌ای؛ انتخاب دقیق باید بر اساس مدل گوشی و ابعاد نمایشگر انجام شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.gsmarena.com/",
  }),
  accessory({
    id: "generic-privacy-protector",
    slug: "privacy-screen-protector",
    brand: "Generic",
    model: "محافظ صفحه حریم خصوصی",
    summary: "محافظ صفحه با محدودسازی زاویه دید؛ سازگاری به مدل دقیق گوشی وابسته است.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.gsmarena.com/",
  }),
  accessory({
    id: "generic-camera-protector",
    slug: "camera-lens-protector",
    brand: "Generic",
    model: "محافظ لنز دوربین",
    summary: "محافظ لنز دوربین؛ طراحی و چیدمان برش‌ها باید با نسخه دقیق گوشی تطبیق داده شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.gsmarena.com/",
  }),
  accessory({
    id: "generic-magnetic-car-mount",
    slug: "magnetic-car-phone-mount",
    brand: "Generic",
    model: "پایه نگه‌دارنده مغناطیسی خودرو",
    summary: "پایه نگه‌دارنده گوشی برای خودرو؛ نوع اتصال و سازگاری مغناطیسی باید بر اساس مدل واقعی مشخص شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
  accessory({
    id: "generic-foldable-stand",
    slug: "foldable-phone-tablet-stand",
    brand: "Generic",
    model: "پایه رومیزی تاشو گوشی و تبلت",
    summary: "پایه رومیزی چندزاویه‌ای برای گوشی و تبلت؛ جنس و محدوده ابعاد باید برای SKU واقعی ثبت شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://mint.gg/free-3d-models/smartphone-desk-stand",
  }),
  accessory({
    id: "generic-phone-grip",
    slug: "magnetic-phone-grip",
    brand: "Generic",
    model: "گریپ و حلقه نگه‌دارنده گوشی",
    summary: "گریپ پشت گوشی برای کنترل بهتر؛ سازگاری با قاب و اتصال مغناطیسی باید بررسی شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
  accessory({
    id: "generic-phone-wallet",
    slug: "magnetic-phone-wallet",
    brand: "Generic",
    model: "کیف کارت مغناطیسی گوشی",
    summary: "کیف کارت متصل‌شونده به پشت گوشی؛ سازگاری به قاب و استاندارد اتصال وابسته است.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
  accessory({
    id: "generic-earbuds-case-cover",
    slug: "earbuds-silicone-case-cover",
    brand: "Generic",
    model: "کاور سیلیکونی کیس هندزفری",
    category: "audio",
    summary: "کاور محافظ سیلیکونی کیس هندزفری؛ باید برای مدل دقیق کیس انتخاب شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://mint.gg/free-3d-models/wireless-earbuds-case",
  }),
  accessory({
    id: "generic-watch-strap",
    slug: "smartwatch-replacement-strap",
    brand: "Generic",
    model: "بند جایگزین ساعت هوشمند",
    summary: "بند جایگزین ساعت هوشمند؛ عرض اتصال، طول و سازگاری با نسل ساعت باید مشخص شود.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.apple.com/watch/bands/",
  }),
  accessory({
    id: "generic-watch-charger",
    slug: "smartwatch-magnetic-charger",
    brand: "Generic",
    model: "شارژر مغناطیسی ساعت هوشمند",
    summary: "شارژر مغناطیسی ساعت هوشمند؛ مدل اتصال و توان باید با ساعت مقصد مطابقت داشته باشد.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.samsung.com/",
  }),
  accessory({
    id: "generic-usbc-hub",
    slug: "usb-c-multiport-hub",
    brand: "Generic",
    model: "هاب چنددرگاه USB-C",
    summary: "هاب چنددرگاه برای گوشی و تبلت‌های سازگار؛ پشتیبانی تصویر و توان عبوری به SKU وابسته است.",
    sourceLabel: "NOVA accessory category — awaiting exact SKU",
    sourceUrl: "https://www.usb.org/",
  }),
];
