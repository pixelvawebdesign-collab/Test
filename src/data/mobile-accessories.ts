import type { Product } from "@/types/product";

const notPriced = {
  state: "placeholder" as const,
  amount: null,
  currency: null,
};

const MEDIA_REVIEW_NOTE =
  "Official manufacturer-hosted product media. Source page and image URL are retained; per-file identity, integrity and redistribution-rights review remains pending.";

function officialMedia(
  brand: string,
  model: string,
  sourceName: string,
  sourceUrl: string,
  urls: readonly string[],
  altDescriptions: readonly string[],
) {
  return {
    image: urls[0],
    gallery: urls,
    imageKind: "brand-official-product-photo" as const,
    imageSource: {
      label: `${sourceName} — ${model} official product gallery`,
      url: sourceUrl,
      license: MEDIA_REVIEW_NOTE,
    },
    imageMetadata: urls.map((url, index) => ({
      url,
      alt: `${brand} ${model} — ${altDescriptions[index] ?? `official product image ${index + 1}`}`,
      sourceUrl,
      sourceName,
      license: MEDIA_REVIEW_NOTE,
      verified: false,
    })),
  };
}

function accessory(input: {
  id: string;
  slug: string;
  sku?: string;
  brand: Product["brand"];
  model: string;
  category?: Product["category"];
  summary: string;
  sourceLabel: string;
  sourceUrl: string;
  specifications?: readonly { label: string; value: string }[];
  specificationSources?: readonly string[];
  variants?: readonly { id: string; label: string; value: string }[];
  image: string;
  gallery: readonly string[];
  imageSource: NonNullable<Product["imageSource"]>;
  imageMetadata: NonNullable<Product["imageMetadata"]>;
  imageKind: NonNullable<Product["imageKind"]>;
}): Product {
  return {
    id: input.id,
    slug: input.slug,
    sku: input.sku,
    brand: input.brand,
    model: input.model,
    name: `${input.brand} ${input.model}`,
    category: input.category ?? "accessories",
    summary: input.summary,
    colors: [],
    variants: input.variants ?? [],
    specifications: input.specifications ?? [],
    specificationSources: input.specificationSources ?? [input.sourceUrl],
    price: notPriced,
    availability: "unknown",
    image: input.image,
    gallery: input.gallery,
    imageKind: input.imageKind,
    imageSource: input.imageSource,
    imageMetadata: input.imageMetadata,
    research: {
      manufacturerUrl: input.sourceUrl,
      specificationSources: input.specificationSources ?? [input.sourceUrl],
      imageSources: [input.sourceUrl],
      pricingSources: [],
      researchedAt: "2026-12-23",
      verificationStatus: "partially-verified",
    },
    model3d: null,
    source: {
      label: input.sourceLabel,
      url: input.sourceUrl,
      checkedAt: "2026-12-23",
    },
    seo: {
      title: `${input.brand} ${input.model}`,
      description: input.summary,
    },
  };
}

const anker = "Anker official product page";
const ugreen = "UGREEN official product page";
const spigen = "Spigen official product page";
const belkin = "Belkin official product page";

/**
 * Only exact branded accessory models with manufacturer product pages and
 * manufacturer-hosted photography belong here. Images are intentionally
 * marked unverified until a human checks each file and its reuse terms.
 */
export const mobileAccessoryProducts: readonly Product[] = [
  accessory({
    id: "anker-prime-67w-gan",
    slug: "anker-prime-67w-gan",
    brand: "Anker",
    model: "Prime 67W GaN Wall Charger (3 Ports)",
    summary: "شارژر دیواری سه‌درگاه با توان کل ۶۷ وات؛ دو درگاه USB-C و یک USB-A.",
    sourceLabel: anker,
    sourceUrl: "https://www.anker.com/products/a2669-3-port-wall-charger",
    specifications: [
      { label: "توان کل", value: "67 W" },
      { label: "درگاه‌ها", value: "2× USB-C، 1× USB-A" },
      { label: "شارژ هم‌زمان دو درگاه", value: "تا 65 W" },
    ],
    ...officialMedia("Anker", "Prime 67W GaN Wall Charger (3 Ports)", anker, "https://www.anker.com/products/a2669-3-port-wall-charger", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/Rectangle8.png?v=1796799260&width=1600",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A2669111_TD02_V1.jpg?v=1796799260&width=1600",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A2669111_TD03_V1.jpg?v=1796799260&width=1600",
    ], ["front product view", "angled product view", "detail view"]),
  }),
  accessory({
    id: "anker-prime-power-bank-96k",
    slug: "anker-prime-power-bank-96k",
    brand: "Anker",
    model: "Prime Power Bank (9.6K, 65W, Fusion)",
    summary: "پاوربانک فشرده با ظرفیت ۹۶۰۰ میلی‌آمپرساعت و شارژ خروجی تا ۶۵ وات.",
    sourceLabel: anker,
    sourceUrl: "https://www.anker.com/products/a1339-anker-prime-power-bank-9600mah-65w-fusion",
    specifications: [
      { label: "ظرفیت", value: "9,600 mAh" },
      { label: "توان خروجی", value: "تا 65 W" },
      { label: "درگاه‌ها", value: "2× USB-C" },
    ],
    ...officialMedia("Anker", "Prime Power Bank (9.6K, 65W, Fusion)", anker, "https://www.anker.com/products/a1339-anker-prime-power-bank-9600mah-65w-fusion", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Rich_image_TD01_US_V1_3840x.png?v=1796797771",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Richimage_TD03_US_V2_3840x.jpg?v=1796797771",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1339111_Richimage_TD04_US_V2_3840x.jpg?v=1796797771",
    ], ["front product view", "product detail view", "usage view"]),
  }),
  accessory({
    id: "anker-maggo-power-bank-10k",
    slug: "anker-maggo-power-bank-10k",
    brand: "Anker",
    model: "MagGo Power Bank (10K)",
    summary: "پاوربانک مغناطیسی با شارژ بی‌سیم Qi2، نمایشگر وضعیت و پایه نگه‌دارنده.",
    sourceLabel: anker,
    sourceUrl: "https://www.anker.com/products/a1654-maggo-10000mah-qi2-power-bank-magsafe-compatible",
    specifications: [
      { label: "ظرفیت", value: "10,000 mAh" },
      { label: "استاندارد شارژ بی‌سیم", value: "Qi2" },
      { label: "درگاه", value: "USB-C" },
    ],
    ...officialMedia("Anker", "MagGo Power Bank (10K)", anker, "https://www.anker.com/products/a1654-maggo-10000mah-qi2-power-bank-magsafe-compatible", [
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD01_V1-removebg-preview_3840x.png?v=1796799212",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD02_V1_3840x.jpg?v=1796797790",
      "https://cdn.shopify.com/s/files/1/1034/7603/5955/files/A1654011_TD03_V1_3840x.jpg?v=1796799212",
    ], ["front cutout view", "angled product view", "feature view"]),
  }),
  accessory({
    id: "anker-nano-car-charger-75w",
    slug: "anker-nano-car-charger-75w-a2738",
    brand: "Anker",
    model: "Nano Car Charger 75W with Retractable USB-C Cable (A2738)",
    summary: "شارژر خودرو ۷۵ واتی با کابل USB-C جمع‌شونده داخلی و یک درگاه USB-C مجزا.",
    sourceLabel: anker,
    sourceUrl: "https://www.anker.com/eu-en/products/a2738",
    specifications: [
      { label: "توان کل", value: "75 W" },
      { label: "حداکثر توان USB-C", value: "45 W" },
      { label: "خروجی‌ها", value: "کابل USB-C جمع‌شونده + یک درگاه USB-C" },
      { label: "طول کابل", value: "2.3 ft" },
    ],
    ...officialMedia("Anker", "Nano Car Charger 75W with Retractable USB-C Cable (A2738)", anker, "https://www.anker.com/eu-en/products/a2738", [
      "https://cdn.shopify.com/s/files/1/0595/4034/0926/files/A27380A2_Product_Image_04_ANZ_EN.png?v=1755677325&width=1600",
      "https://cdn.shopify.com/s/files/1/0595/4034/0926/files/A27380A2_ProductImage_01_ANZ_EN.jpg?v=1755677325&width=1600",
      "https://cdn.shopify.com/s/files/1/0595/4034/0926/files/A27380A2_ProductImage_02_ANZ_EN.jpg?v=1755677325&width=1600",
    ], ["main product cutout", "front product view", "side and cable detail"]),
  }),
  accessory({
    id: "ugreen-nexode-65w-3-port-charger",
    slug: "ugreen-nexode-65w-3-port-charger",
    brand: "UGREEN",
    model: "Nexode 65W 3-Port GaN Charger",
    summary: "شارژر GaN سه‌درگاه با توان ۶۵ وات، شامل دو خروجی USB-C و یک USB-A.",
    sourceLabel: ugreen,
    sourceUrl: "https://us.ugreen.com/products/65w-3-ports-gan-fast-charger",
    specifications: [
      { label: "توان نامی", value: "65 W" },
      { label: "فناوری", value: "GaN" },
      { label: "درگاه‌ها", value: "2× USB-C، 1× USB-A" },
      { label: "شارژ هم‌زمان", value: "تا 3 دستگاه" },
    ],
    ...officialMedia("UGREEN", "Nexode 65W 3-Port GaN Charger", ugreen, "https://us.ugreen.com/products/65w-3-ports-gan-fast-charger", [
      "https://us.ugreen.com/cdn/shop/products/ugreen-nexode-65w-usb-c-gan-charger-3-ports-wall-charger-276386.png?v=1764234605&width=1024",
      "https://us.ugreen.com/cdn/shop/files/ugreen-nexode-65w-usb-c-gan-charger-3-ports-wall-charger-943713.jpg?v=1764234605&width=1024",
      "https://us.ugreen.com/cdn/shop/files/ugreen-nexode-65w-usb-c-gan-charger-3-ports-wall-charger-712504.jpg?v=1764234605&width=1024",
    ], ["front product view", "angled product view", "port detail view"]),
  }),
  accessory({
    id: "ugreen-nexode-car-charger-90w",
    slug: "ugreen-nexode-car-charger-90w",
    brand: "UGREEN",
    model: "Nexode Car Charger 90W with Retractable USB-C Cable",
    summary: "شارژر خودرو با توان ترکیبی ۹۰ وات، کابل USB-C جمع‌شونده و سه خروجی برای شارژ هم‌زمان.",
    sourceLabel: ugreen,
    sourceUrl: "https://us.ugreen.com/products/ugreen-90w-car-charger-retractable-cable",
    specifications: [
      { label: "توان کل", value: "90 W" },
      { label: "توان کابل داخلی", value: "تا 60 W" },
      { label: "خروجی‌ها", value: "کابل USB-C، USB-C، USB-A" },
      { label: "طول کابل", value: "70 cm" },
      { label: "ولتاژ ورودی خودرو", value: "12–24 V" },
    ],
    ...officialMedia("UGREEN", "Nexode Car Charger 90W with Retractable USB-C Cable", ugreen, "https://us.ugreen.com/products/ugreen-90w-car-charger-retractable-cable", [
      "https://us.ugreen.com/cdn/shop/files/ugreen-nexode-car-charger-90w-with-retractable-usb-c-cable-1148539.webp?v=1753235636&width=3840",
      "https://us.ugreen.com/cdn/shop/files/ugreen-nexode-car-charger-90w-with-retractable-usb-c-cable-7024699.jpg?v=1753168706&width=3840",
      "https://us.ugreen.com/cdn/shop/files/ugreen-nexode-car-charger-90w-with-retractable-usb-c-cable-4851974.jpg?v=1753168706&width=3840",
    ], ["main product view", "retractable cable detail", "three-port product view"]),
  }),
  accessory({
    id: "ugreen-nexode-power-bank-20k-100w",
    slug: "ugreen-nexode-power-bank-20000mah-100w-25188",
    brand: "UGREEN",
    model: "Nexode Power Bank 20000mAh 100W (SKU 25188)",
    summary: "پاوربانک ۲۰٬۰۰۰ میلی‌آمپرساعتی با خروجی USB-C تا ۱۰۰ وات و سه درگاه خروجی.",
    sourceLabel: ugreen,
    sourceUrl: "https://uk.ugreen.com/products/ugreen-nexode-100w-20000mah-3-port-power-bank",
    specifications: [
      { label: "SKU", value: "25188" },
      { label: "ظرفیت", value: "20,000 mAh / 72 Wh" },
      { label: "حداکثر خروجی USB-C1", value: "100 W" },
      { label: "حداکثر خروجی USB-C2", value: "30 W" },
      { label: "حداکثر خروجی USB-A", value: "22.5 W" },
      { label: "درگاه‌ها", value: "2× USB-C، 1× USB-A" },
      { label: "وزن", value: "420 g" },
      { label: "نمایشگر", value: "LED" },
    ],
    ...officialMedia("UGREEN", "Nexode Power Bank 20000mAh 100W (SKU 25188)", ugreen, "https://uk.ugreen.com/products/ugreen-nexode-100w-20000mah-3-port-power-bank", [
      "https://cdn.shopify.com/s/files/1/0697/8207/7746/files/ugreen-nexode-100w-20000mah-3-port-power-bank-m-1.jpg?v=1698833567",
      "https://cdn.shopify.com/s/files/1/0697/8207/7746/files/ugreen-nexode-100w-20000mah-3-port-power-bank-m-2.jpg?v=1698833565",
      "https://cdn.shopify.com/s/files/1/0697/8207/7746/files/ugreen-nexode-100w-20000mah-3-port-power-bank-m-3.jpg?v=1698833566",
    ], ["front product view", "product angle view", "feature detail view"]),
  }),
  accessory({
    id: "spigen-airpods-pro-2-rugged-armor",
    slug: "spigen-airpods-pro-2-rugged-armor-acs05482",
    brand: "Spigen",
    model: "Rugged Armor Case for Apple AirPods Pro 2 (ACS05482)",
    category: "audio",
    summary: "کاور محافظ Rugged Armor برای کیس Apple AirPods Pro نسل دوم با قلاب اتصال.",
    sourceLabel: spigen,
    sourceUrl: "https://www.spigen.com/products/airpods-series-case-rugged-armor",
    specifications: [
      { label: "SKU", value: "ACS05482" },
      { label: "دستگاه سازگار", value: "Apple AirPods Pro 2" },
      { label: "سری", value: "Rugged Armor" },
      { label: "رنگ تصاویر منبع", value: "مشکی مات" },
    ],
    ...officialMedia("Spigen", "Rugged Armor Case for Apple AirPods Pro 2 (ACS05482)", spigen, "https://www.spigen.com/products/airpods-series-case-rugged-armor", [
      "https://www.spigen.com/cdn/shop/products/detail_web_airpods_pro2_ruggedarmor_01.jpg?v=1739475151&width=1946",
      "https://www.spigen.com/cdn/shop/products/detail_web_airpods_pro2_ruggedarmor_02.jpg?v=1739475151&width=1946",
      "https://www.spigen.com/cdn/shop/products/detail_web_airpods_pro2_ruggedarmor_03.jpg?v=1739475151&width=1946",
    ], ["front and side with carabiner", "open case with earbuds", "rear product detail"]),
  }),
  accessory({
    id: "spigen-glas-tr-ez-fit-iphone-16-pro",
    slug: "spigen-glas-tr-ez-fit-iphone-16-pro-agl07928",
    brand: "Spigen",
    model: "GLAS.tR EZ Fit Sensor Protected for iPhone 16 Pro (AGL07928)",
    summary: "محافظ شیشه‌ای حرارت‌دیده با لایه محافظ سنسور و فریم نصب EZ Fit؛ بسته شامل دو محافظ است.",
    sourceLabel: spigen,
    sourceUrl: "https://www.spigen.com/products/iphone-16-series-glas-tr-ez-fit-sensor-protected",
    specifications: [
      { label: "SKU", value: "AGL07928" },
      { label: "سازگاری", value: "iPhone 16 Pro" },
      { label: "جنس", value: "شیشه حرارت‌دیده High Alumina Silicate" },
      { label: "محتویات", value: "2 محافظ صفحه + کیت نصب EZ Fit" },
      { label: "سختی", value: "9H (طبق معرفی سازنده)" },
    ],
    ...officialMedia("Spigen", "GLAS.tR EZ Fit Sensor Protected for iPhone 16 Pro (AGL07928)", spigen, "https://www.spigen.com/products/iphone-16-series-glas-tr-ez-fit-sensor-protected", [
      "https://www.spigen.com/cdn/shop/files/title_web_iphone16_pro_promax_glastr_ezfit_cc_01_b6e77fd0-d57d-46ff-a264-e2ab8084ae58.jpg?v=1772585511&width=1946",
      "https://www.spigen.com/cdn/shop/files/detail_web_iphone16_pro_promax_glastr_ezfit_cc_07_60dc0d7d-0f8e-434f-b46c-bfe6d853c9ef.jpg?v=1772585511&width=1946",
      "https://www.spigen.com/cdn/shop/files/detail_web_iphone16_pro_promax_glastr_ezfit_cc_04_1591b63a-b8fb-4261-83fb-c32872076a26.jpg?v=1772585511&width=1946",
    ], ["product and alignment tray", "installation process", "screen protector installed"]),
  }),
  accessory({
    id: "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max",
    slug: "spigen-ultra-hybrid-magfit-pack-iphone-16-pro-max-acs08141",
    brand: "Spigen",
    model: "Ultra Hybrid MagFit Pack for iPhone 16 Pro Max (ACS08141)",
    summary: "بسته ترکیبی قاب Ultra Hybrid MagFit و یک محافظ صفحه EZ Fit برای iPhone 16 Pro Max.",
    sourceLabel: spigen,
    sourceUrl: "https://www.spigen.com/products/iphone-16-series-ultra-hybrid-pack-magfit",
    specifications: [
      { label: "SKU", value: "ACS08141" },
      { label: "سازگاری", value: "iPhone 16 Pro Max" },
      { label: "جنس قاب", value: "Polycarbonate + TPU" },
      { label: "محتویات", value: "1 قاب Ultra Hybrid MagFit + 1 محافظ صفحه EZ Fit" },
      { label: "قابلیت‌ها", value: "Air Cushion، لبه‌های محافظ، سازگار با شارژ بی‌سیم و MagSafe" },
    ],
    ...officialMedia("Spigen", "Ultra Hybrid MagFit Pack for iPhone 16 Pro Max (ACS08141)", spigen, "https://www.spigen.com/products/iphone-16-series-ultra-hybrid-pack-magfit", [
      "https://www.spigen.com/cdn/shop/files/detail_web_iphone_16pro_ultrahybrid_magfit_pack_01.jpg?v=1725561824&width=1946",
    ], ["case and EZ Fit installation tray"]),
  }),
  accessory({
    id: "belkin-boostcharge-pro-3in1-qi2-15w",
    slug: "belkin-boostcharge-pro-3-in-1-qi2-15w-wiz023ttwh",
    brand: "Belkin",
    model: "BoostCharge Pro 3-in-1 Magnetic Wireless Charging Stand with Qi2 15W (WIZ023ttWH)",
    summary: "پایه شارژ بی‌سیم سه‌کاره با Qi2 تا ۱۵ وات برای گوشی، شارژ ۵ واتی Apple Watch و ۵ واتی هدفون.",
    sourceLabel: belkin,
    sourceUrl: "https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html",
    specifications: [
      { label: "SKU", value: "WIZ023ttWH" },
      { label: "شارژ گوشی", value: "Qi2 تا 15 W" },
      { label: "شارژ ساعت", value: "تا 5 W" },
      { label: "شارژ هدفون", value: "تا 5 W" },
      { label: "آداپتور همراه", value: "36 W USB-C" },
      { label: "طول کابل", value: "1.5 m" },
      { label: "زاویه پایه", value: "قابلیت تنظیم تا 90°" },
    ],
    ...officialMedia("Belkin", "BoostCharge Pro 3-in-1 Magnetic Wireless Charging Stand with Qi2 15W (WIZ023ttWH)", belkin, "https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html", [
      "https://www.belkin.com/dw/image/v2/BGBH_PRD/on/demandware.static/-/Sites-master-product-catalog-blk/default/dw2524e551/images/hi-res/9/37401d13346c101c_WIZ023dqWH-BoostCharge-Pro-3in1Stand-webgg-hero-01__lz__en_US.jpg?sw=700&sh=700&sm=fit&sfrm=png",
      "https://www.belkin.com/dw/image/v2/BGBH_PRD/on/demandware.static/-/Library-Sites-Belkin-Shared-Library/default/dwe07d8de5/img/PDP/WIZ023/WIZ023ttBK-WH/belkin-WIZ023WH-BoostChargePro_3in1Stand-amazon-A++1-v01-r01-2928x1200-us.jpg?sw=1440&sfrm=jpg&q=95",
      "https://www.belkin.com/dw/image/v2/BGBH_PRD/on/demandware.static/-/Library-Sites-Belkin-Shared-Library/default/dwb8157192/img/PDP/WIZ023/WIZ023ttBK-WH/belkin-WIZ023WH-BoostChargePro_3in1Stand-amazon-A++2-v01-r01-2928x1200-us.jpg?sw=1440&sfrm=jpg&q=95",
    ], ["white product hero", "front feature presentation", "charging-stand detail"]),
  }),
  accessory({
    id: "samsung-galaxy-s25-ultra-standing-grip-case",
    slug: "samsung-galaxy-s25-ultra-standing-grip-case-ef-gs938cwegww",
    sku: "EF-GS938CWEGWW",
    brand: "Samsung",
    model: "Galaxy S25 Ultra Standing Grip Case (White)",
    summary: "قاب رسمی Samsung برای Galaxy S25 Ultra با گریپ تاشو و پایه نگه‌دارنده؛ SKU سفید EF-GS938CWEGWW.",
    sourceLabel: "Samsung official product page",
    sourceUrl: "https://www.samsung.com/levant/mobile-accessories/galaxy-s25-ultra-standing-grip-case-white-ef-gs938cwegww/",
    specifications: [
      { label: "SKU", value: "EF-GS938CWEGWW" },
      { label: "دستگاه سازگار", value: "Samsung Galaxy S25 Ultra" },
      { label: "رنگ", value: "White" },
      { label: "قابلیت", value: "Standing grip / kickstand" },
    ],
    ...officialMedia("Samsung", "Galaxy S25 Ultra Standing Grip Case (White)", "Samsung official product page", "https://www.samsung.com/levant/mobile-accessories/galaxy-s25-ultra-standing-grip-case-white-ef-gs938cwegww/", [
      "https://images.samsung.com/is/image/samsung/p6pim/levant/2501/gallery/levant-galaxy-s25ultra-gs938-ef-gs938cwegww-544463441?$Q90_2052_1641_JPG$",
      "https://images.samsung.com/is/image/samsung/p6pim/levant/2501/gallery/levant-galaxy-s25ultra-gs938-ef-gs938cwegww-544463430?$Q90_2052_1641_JPG$",
      "https://images.samsung.com/is/image/samsung/p6pim/levant/2501/gallery/levant-galaxy-s25ultra-gs938-ef-gs938cwegww-544463431?$Q90_2052_1641_JPG$",
    ], ["front view", "rear view", "alternate product view"]),
  }),
  accessory({
    id: "samsung-galaxy-s25-ultra-anti-reflecting-film",
    slug: "samsung-galaxy-s25-ultra-anti-reflecting-film-ef-us938ctegww",
    sku: "EF-US938CTEGWW",
    brand: "Samsung",
    model: "Galaxy S25 Ultra Anti-reflecting Film",
    summary: "محافظ فیلمی ضدبازتاب رسمی سامسونگ برای Galaxy S25 Ultra با تمرکز بر کاهش بازتاب و حفظ وضوح نمایشگر.",
    sourceLabel: "Samsung official product page",
    sourceUrl: "https://www.samsung.com/au/business/mobile-accessories/galaxy-s25-ultra-anti-reflecting-film-transparent-ef-us938ctegww/",
    specifications: [
      { label: "SKU", value: "EF-US938CTEGWW" },
      { label: "دستگاه سازگار", value: "Samsung Galaxy S25 Ultra" },
      { label: "رنگ", value: "Transparent" },
      { label: "ابعاد", value: "74.0 × 183.2 × 0.23 mm" },
      { label: "وزن", value: "3.7 g" },
    ],
    ...officialMedia("Samsung", "Galaxy S25 Ultra Anti-reflecting Film", "Samsung official product page", "https://www.samsung.com/au/business/mobile-accessories/galaxy-s25-ultra-anti-reflecting-film-transparent-ef-us938ctegww/", [
      "https://images.samsung.com/is/image/samsung/p6pim/au/2501/gallery/au-galaxy-s25ultra-us938-ef-us938ctegww-544427998?$Q90_1368_1094_F_JPG$",
      "https://images.samsung.com/is/image/samsung/p6pim/au/2501/gallery/au-galaxy-s25ultra-us938-ef-us938ctegww-544427999?$Q90_1368_1094_F_JPG$",
      "https://images.samsung.com/is/image/samsung/p6pim/au/2501/gallery/au-galaxy-s25ultra-us938-ef-us938ctegww-544428000?$Q90_1368_1094_F_JPG$",
    ], ["packaging and film set", "film product detail", "rear view"]),
  }),
  accessory({
    id: "xiaomi-15-ultra-photography-kit",
    slug: "xiaomi-15-ultra-photography-kit",
    brand: "Xiaomi",
    model: "15 Ultra Photography Kit",
    summary: "کیت عکاسی رسمی Xiaomi شامل قاب محافظ اختصاصی، گریپ عکاسی، حلقه فیلتر ۶۷ میلی‌متری و دکمه شاتر جداشدنی.",
    sourceLabel: "Xiaomi official product page",
    sourceUrl: "https://www.mi.com/uk/product/xiaomi-15-ultra-photography-kit/",
    specifications: [
      { label: "دستگاه سازگار", value: "Xiaomi 15 Ultra" },
      { label: "محتویات", value: "Protective Case، Photography Grip، 67mm Filter Adapter Ring، Detachable Shutter Button" },
      { label: "ظرفیت باتری گریپ", value: "2000 mAh (typ)" },
      { label: "درگاه", value: "USB Type-C" },
      { label: "استاندارد مقاومت", value: "IP54 با گریپ متصل، طبق اعلام سازنده" },
    ],
    ...officialMedia("Xiaomi", "15 Ultra Photography Kit", "Xiaomi official product page", "https://www.mi.com/uk/product/xiaomi-15-ultra-photography-kit/", [
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-15-ultra-photography-kit/pc/358c75af6c7ad837492d01cda1603837.jpg",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-15-ultra-photography-kit/pc/7ab215fdb782c175cba189439e9312b7.png",
      "https://i02.appmifile.com/mi-com-product/fly-birds/xiaomi-15-ultra-photography-kit/pc/pct_1.webp",
    ], ["photography kit overview", "kit and grip detail", "photography grip feature"]),
  }),
  accessory({
    id: "google-pixel-9-9-pro-case",
    slug: "google-pixel-9-9-pro-case",
    brand: "Google",
    model: "Pixel 9 / Pixel 9 Pro Case",
    summary: "قاب رسمی Google Store با فیت اختصاصی مشترک Pixel 9 و Pixel 9 Pro؛ نسخه Pixel 9 Pro XL اندازه جداگانه دارد و در این محصول ادغام نشده است.",
    sourceLabel: "Google Store official product page",
    sourceUrl: "https://store.google.com/us/product/pixel_9_pro_phone_case?hl=en-US",
    specifications: [
      { label: "مدل‌های سازگار", value: "Pixel 9، Pixel 9 Pro" },
      { label: "جنس", value: "Silicone، Polycarbonate، Microfiber lining" },
      { label: "مواد بازیافتی", value: "حداقل 42% وزن محصول طبق اعلام Google" },
      { label: "ابعاد نسخه Pixel 9 / 9 Pro", value: "76.2 × 157.5 × 12.7 mm" },
    ],
    ...officialMedia("Google", "Pixel 9 / Pixel 9 Pro Case", "Google Store official product page", "https://store.google.com/us/product/pixel_9_pro_phone_case?hl=en-US", [
      "https://lh3.googleusercontent.com/w5dJvDPyJGM_WEv5IfLBm-W2vQMCvvgCN1-MI4lesN6UxuiR2BZi1YiZroS5mx4st5BUqX5N13kLukcUQXWVcdPLLxo48Wpy9g=s3000-w3000-e365-rw-v0-nu",
      "https://lh3.googleusercontent.com/dt-2cZn1mLrrV-zhK7WH037iChHUslT9RmuJtBZ-lbnq_JIqDRgusxtvBGl95txjQhMPZWq9W9G06aBULBvrt15tGrfX6_6IEwn2=s2400-w2400-e365-rw-v0-nu",
      "https://lh3.googleusercontent.com/SCcQcxttGmOAYQVQ3ivV38qiLrIWQFSCLJ3Y6Wqwl6bANkaKbDF8cyc2de0k7AJ6JkZi24dQoolaYh5l6X6zCMJaeXTjrDKMO-A=s2400-w2400-e365-rw-v0-nu",
    ], ["official case product view", "alternate case view", "case detail"]),
  }),
];
