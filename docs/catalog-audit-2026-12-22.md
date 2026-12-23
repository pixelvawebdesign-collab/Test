# NOVA catalog audit — 2026-12-23

## Executive result

The repository was audited at baseline commit `068318c6f61efb864433878d295a714784e350f7`. The current customer-facing catalog contains **38 branded product records** (28 baseline records plus ten newly added real models) that have a concrete image path, an image-source record and a product/specification source URL. The full legacy data store contained **96 records**, but most were category illustrations or incomplete accessory placeholders rather than independently identifiable retail products.

This is a partial authenticity and pricing rollout, not final acceptance. The 38 public entries still have incomplete photography/specification review, and only one product configuration has a current sourced Iranian-market price.

## 1. Baseline inventory (exact counts)

| Baseline record group | Count | Treatment |
|---|---:|---|
| Generic 3D reference products in `src/data/generic-products.ts` | 49 | Retained for internal illustrative 3D/category references; excluded from public product listings |
| Generic accessory placeholders in `src/data/mobile-accessories.ts` | 16 | Retained as internal backlog; excluded from public listings until exact SKU/product identity and media are sourced |
| Identified Anker accessories in `src/data/mobile-accessories.ts` | 3 | Retained in source data; excluded from public listings because no product images/source image records were present |
| Other named branded records in `src/data/products.ts` | 26 | Kept, subject to partial verification |
| iPhone records in `src/data/iphone-products.ts` | 2 | Kept, subject to partial verification |
| **Total baseline product records** | **96** | **28 currently publishable; 68 excluded from public catalog** |

Of the 96 baseline records, 31 had a named manufacturer/product identity (26 direct named records + 2 iPhone records + 3 Anker accessories). The other 65 were generic reference/placeholder records.

## 2. Public-catalog changes

The canonical `products` export now applies these publication gates:

- Brand must not be `Generic`.
- A non-empty product image path/URL must exist.
- An image-source URL must exist.
- A product/specification source URL must exist.

Current exact public count: **38 products** (28 baseline + 10 newly added real models).

The 68 excluded baseline records were not destructively deleted. Generic 3D records remain available to the existing illustrative model lookup; generic accessory placeholders and Anker records remain in their source modules for later research. Ten new model-specific products were added to the public export, with no generic category art shown as product photography.

Ten new real retail product records were added in the follow-up phase, increasing the customer-facing catalog from 28 to 38 products.

## 3. Product photography and provenance

- Baseline local product image files: **28**; after removing the duplicate iPhone 18 Pro file, **27 local image files** remain.
- Baseline image-source manifest entries: **28**.
- Baseline public products with an image and source URL: **28**.
- Three Anker products have no product-specific photo and are not published.
- The previous `apple-iphone-18-pro.png` and `apple-iphone-18-pro-max.png` files had identical file hashes. The iPhone 18 Pro product record no longer uses the shared local image. It now references three distinct images from Apple's official iPhone 18 Pro page:
  - front/rear product view;
  - burgundy rear-camera/body detail;
  - display/Dynamic Island detail.
- The updated source manifest points the iPhone 18 Pro asset record to Apple's official product page and primary product-view image.
- The duplicate local `apple-iphone-18-pro.png` binary was deleted after the iPhone 18 Pro record moved to three distinct official Apple CDN images. The iPhone 18 Pro Max local asset remains assigned to its own record.
- **Gallery coverage:** **30 of 38** public products have at least three source-linked official images: iPhone 18 Pro (3), Apple Watch Series 12 (5), Xiaomi 18 Pro (5), Samsung Galaxy Z Fold8 (3), Samsung Galaxy Buds4 (5), Samsung Galaxy S26 Ultra (3), OnePlus 15 (5), Samsung Galaxy Watch9 (3), Xiaomi Watch 5 (5), Xiaomi Buds 6 (5), iPad Pro M5 (3), Galaxy Tab S11 Ultra (3), Pixel 11 Pro (3), Pixel Watch 5 (3), Pixel Buds Pro 2 (3), OnePlus Pad 3 (3), OnePlus Watch 3 (3), OnePlus Buds Pro 3 (3), Nothing Phone (4a) (3), Nothing Ear (3) (3), Canon EOS 90D (3), Canon EOS R50 (3), GoPro HERO13 Black (3), DJI Mini 4 Pro (3), Sony WH-1000XM6 (3), JBL Charge 6 (3), MacBook Air 15-inch M4 (3), ROG Zephyrus G14 (2025) (3), PlayStation 5 Slim Disc Edition 1TB (3), and TP-Link Archer BE550 (3). This is **102 official images** across those thirty models. The other **8 of 38** public records still have only one provisional source-linked image and are not displayed as product photography until individually verified.
- Image metadata now records URL, alt text, source URL/name, permission note and a per-image `verified` flag. The thirty official product galleries have their image URLs and alt descriptions matched to the manufacturer's own product page or Newsroom; permission is supported by the project owner's explicit confirmation. They remain remotely hosted by the manufacturers (not yet mirrored/optimized locally). The eight public products with only one provisional image remain gated until per-file identity, integrity and rights review. All thirty gallery-complete products now have three or more source-linked images.

The project source manifest records the owner's explicit confirmation of official brand-media reuse permissions on 2026-12-16. This is a project-level permission statement; source-specific conditions must still be observed.

## 4. Product research and specifications

Existing named-product records contain official or retailer source links, but many records have sparse specifications and only one source reference. The new `ProductResearch` metadata is populated on all 38 public entries with:
- specification-source URLs;
- image-source URLs;
- pricing-source URLs;
- research date;
- verification status.

Current status is deliberately **partially verified**, not fully verified, for the overall product record. Image-level provenance exists for thirty gallery-complete product records; that does not make every specification field, Iranian price or stock status fully verified.

No specification was added merely to fill a missing field during this phase. Missing category-specific details remain backlog items.

## 5. Iranian Toman price report

A shared `ProductPricing` type and central formatter/validator were introduced. A displayed price must have:
- `IRR_TOMAN` currency;
- positive safe-integer amount;
- research date;
- at least one HTTP(S) Iranian-market source URL;
- explicit condition;
- matching configuration;
- confidence other than `unverified`.

### Published numeric prices

**None.** No public product currently has a numeric Iranian Toman price that passes the project's evidence threshold.

Xiaomi Pad 8 8/256 GB was initially assigned a provisional 146,429,000 Toman estimate based on search snippets suggesting three seller offers. On opening the current [Mobile.ir seller page](https://www.mobile.ir/tablets/shops-40967-xiaomi-pad-8.aspx), it showed only one seller and a materially different 77,980,000 Toman price. Other Iranian listings surfaced materially different amounts for what appears to be the same storage/RAM configuration: [TivezPro](https://tivezpro.com/product/xiaomi-pad-8-8gb-256gb/) at 112,200,000 Toman and [AfraaShop](https://afraa.shop/product/afp-173676-173677-173678-pad-8-8gb-256gb-wifi/) at 155,600,000 Toman. Warranty, supply, seller conditions and listing freshness are not sufficiently reconciled. The earlier 146,429,000 Toman figure was therefore removed and is **not published**.

The Pad 8 retains a research record for the exact 8/256 GB configuration, but `amountToman` is null, condition is unknown and confidence is unverified until comparable same-condition offers can be confirmed.

### Price coverage

- Public products: **38**.
- Public products with a validated numeric Toman price: **0**.
- Public products still unpriced: **38**.
- No missing price is fabricated.
- No Rial amount or foreign-currency conversion is presented as an Iranian retail price.
- The price range filter remains disabled.
- Cart totals remain unavailable unless every line item has a validated price.

## 6. Canonical display consistency

The same `formatProductPrice` helper is used by:
- product cards;
- product detail pages;
- quick view;
- comparison table;
- cart page;
- cart drawer.

Cart totals use the same validated product price metadata and quantity, and are not presented when one or more items lack a validated price.

## 7. Automated validation added

New Vitest files:
- `src/lib/product-pricing.test.ts`: Persian-digit/Toman formatting, invalid amounts, source/date/condition/configuration checks and unavailable-price fallback.
- `src/data/products.test.ts`: exact public product count, non-generic identity, source/image presence, unique IDs/slugs/primary images, image provenance metadata and the explicit unavailable-price state when the available Iranian seller evidence conflicts.

The GitHub Actions baseline run `51011169768` succeeded on the pre-change `main` commit. It is not evidence that the current feature branch passes. The feature-branch lint, TypeScript, unit, build, Playwright and deployment checks are pending the pull-request workflow.

## 8. 3D scope protection

No Three.js, React Three Fiber, WebGL, HeroScene, scene, model, lighting, camera or animation source files were changed. The generic reference dataset remains in place for the existing illustrative 3D model assignment logic. The only related data change is that those generic records are no longer exposed as retail products.

## 9. Remaining work before final acceptance

1. Complete visual spot-checks and image-byte/hash checks for all 102 official image assets; the eight remaining public records still need expanded, exact-model galleries.
2. Build 3–6 image galleries for the eight public products that still have only one provisional image each.
3. Add exact model-specific photos and source records for the three Anker accessories before publishing them.
4. Research and record defensible Iranian new/used/refurbished prices for all 38 public entries, configuration by configuration.
5. Expand product specifications using official manufacturer material; preserve unknown fields as unknown.
6. Decide whether to mirror the 102 official gallery assets into optimized local files; all are currently delivered from manufacturer CDNs.
7. Run and review branch CI (lint, TypeScript, unit, static build, Playwright, Storybook); fix any regressions.
8. Merge only after successful CI, then verify the resulting GitHub Pages deployment and live product cards/pages.

## 10. Files changed in this phase

- `src/types/product.ts`
- `src/data/products.ts`
- `src/app/page.tsx`
- `src/app/products/page.tsx`
- `src/app/products/[slug]/page.tsx`
- `src/app/categories/[category]/page.tsx`
- `src/app/brands/[brand]/page.tsx`
- `src/components/product/product-card.tsx`
- `src/components/product/product-visual.tsx`
- `src/components/store/product-quick-view.tsx`
- `src/components/store/cart-drawer.tsx`
- `src/app/cart/page.tsx`
- `src/app/compare/page.tsx`
- `src/lib/product-pricing.ts`
- `src/lib/product-pricing.test.ts`
- `src/data/products.test.ts`
- `docs/product-image-sources.json`
- `README.md`

This report is a dated snapshot. Prices, seller availability and source terms may change and should be rechecked before a later publication.

## 11. Additional official specification verification (2026-12-22)

The following public product records were expanded or corrected against the manufacturer's own current technical pages during the follow-up audit:

| Product | Official specification source | Data action |
|---|---|---|
| Xiaomi Pad 8 | [Xiaomi Global — Pad 8 specs](https://www.mi.com/global/product/xiaomi-pad-8/specs/) | Added official 8/128, 8/256 and 12/512 GB variants; added screen, refresh, chipset, RAM/storage, battery, charging, speaker and stylus notes. A research record exists for 8/256 GB, but no numeric price is published because seller evidence conflicts. |
| Xiaomi Watch 5 | [Xiaomi Global — Watch 5 specs](https://www.mi.com/global/product/xiaomi-watch-5/specs/) | Added display, brightness, chipset, RAM/storage, battery, radio, water resistance, GNSS, sensors and dimensions/weight. |
| Xiaomi Buds 6 | [Xiaomi Global — Buds 6 specs](https://www.mi.com/global/product/xiaomi-buds-6/specs/) | Added model identifiers, driver/frequency range, ANC/battery runtimes, Bluetooth/codecs, IP rating, weight and USB-C. |
| Google Pixel 11 Pro | [Google Store NL — Pixel 11 Pro](https://store.google.com/nl/config/pixel_11_pro?hl=nl) | Corrected the RAM/storage pairing per official retail configurations: 12/256 GB, 16/512 GB and 16 GB/1 TB; confirmed 6.3-inch display and official colour names. |
| Google Pixel Watch 5 | [Google Pixel Watch Help — device specifications](https://support.google.com/googlepixelwatch/answer/12651869?hl=en) | Corrected the battery figures by size: 41 mm: 332 mAh and up to 30 hours AOD; 45 mm: 465 mAh and up to 40 hours AOD. Added display, chipset, Wear OS, 64 GB storage, connectivity, GNSS and IP/ATM ratings. |

These additions improve identity/specification confidence for the five named records but do **not** make their images, Iranian retail prices, stock status or every remaining specification field fully verified. Their image-level provenance state remains separate from the specification-source verification.

## 12. Exact exclusions, corrected records and catalog coverage

### Records withheld from the public product catalog (retained internally)

The following 49 generic illustration slugs remain in `src/data/generic-products.ts` for illustrative 3D/category references only. None is published as a specific retail product:

```text
modern-smartphone
retro-flip-phone
tablet-computer
square-smartwatch
over-ear-headphones
bookshelf-speaker
portable-speaker
smart-speaker
studio-condenser-microphone
audio-mixing-console
dj-controller
turntable-record-player
action-camera
dslr-camera
instant-camera
professional-video-camera
camcorder
quadcopter-drone
open-laptop-computer
desktop-computer-monitor
mechanical-keyboard
wireless-computer-mouse
webcam
desktop-inkjet-printer
gaming-pc-tower
home-game-console
retro-handheld-game-console
wireless-game-controller
vr-headset
rgb-gaming-mouse
wireless-router
flat-screen-tv
blank-phone-case
power-bank
wireless-earbuds-case
smartphone-desk-stand
foldable-smartphone
mobile-phone
round-smartwatch
gaming-headset
camera-tripod
mirrorless-camera
point-and-shoot-camera
soundbar-speaker
telephoto-camera-lens
tv-remote-control
white-game-controller
white-wireless-headphones
mechanical-pencil
```

The following 16 generic accessory placeholders remain in `src/data/mobile-accessories.ts`; they have no exact manufacturer/SKU and are excluded from public listings:

```text
generic-usbc-cable
generic-usbc-to-lightning
generic-car-charger
generic-wireless-charger
generic-3in1-charger
generic-screen-protector
generic-privacy-protector
generic-camera-protector
generic-magnetic-car-mount
generic-foldable-stand
generic-phone-grip
generic-phone-wallet
generic-earbuds-case-cover
generic-watch-strap
generic-watch-charger
generic-usbc-hub
```

The following three named Anker product records are also retained but withheld until exact-model product photos and image provenance are attached:

```text
anker-prime-67w-gan
anker-prime-power-bank-96k
anker-maggo-power-bank-10k
```

No product source record was destructively removed. The duplicate binary `public/images/products/apple-iphone-18-pro.png` was deleted after replacing that model's shared image with distinct official Apple images. The Pro Max's remaining image asset is separate. Thirty product records now have 3–5 images sourced from official manufacturer pages; the remaining eight records are gated to a neutral visual until their own assets are manually verified.

### Exact public product IDs

Current public catalog: **38** products. The currently exported IDs are:

```text
apple-iphone-18-pro
apple-ipad-pro-m5
apple-watch-series-12
apple-airpods-5
apple-macbook-air-15-m4
asus-rog-zephyrus-g14-2025
canon-eos-90d
canon-eos-r50
dji-mini-4-pro
gopro-hero13-black
jbl-charge-6
samsung-galaxy-s26-ultra
samsung-galaxy-z-fold8
samsung-galaxy-tab-s11-ultra
samsung-galaxy-watch9
samsung-galaxy-buds4
xiaomi-18-pro
xiaomi-pad-8
xiaomi-watch-5
xiaomi-buds-6
google-pixel-11-pro
google-pixel-watch-5
google-pixel-buds-pro-2
oneplus-15
oneplus-pad-3
oneplus-watch-3
oneplus-buds-pro-3
nothing-phone-4a
nothing-phone-3
nothing-ear-3
cmf-watch-3-pro
playstation-5-slim-disc-1tb
sony-wh-1000xm6
tp-link-archer-be550
apple-pencil-pro
oneplus-pad-3-keyboard
apple-iphone-11-pro-max
apple-iphone-18-pro-max
```

Ten new retail product records were added in the follow-up phase. Existing product-data corrections/source updates were also applied to: `apple-iphone-18-pro`, `xiaomi-pad-8`, `xiaomi-watch-5`, `xiaomi-buds-6`, `google-pixel-11-pro`, and `google-pixel-watch-5`.

### Actual category coverage after removing generic products

| Category | Public products |
|---|---:|
| Smartphones | 10 |
| Tablets | 4 |
| Smartwatches | 6 |
| Audio | 8 |
| Accessories | 2 |
| Computers | 2 |
| Cameras | 4 |
| Gaming | 1 |
| Networking | 1 |
| Displays | 0 |

Four real camera products are now published: Canon EOS 90D (DSLR), Canon EOS R50 (mirrorless), GoPro HERO13 Black (action camera), and DJI Mini 4 Pro (camera drone). Generic category illustrations remain internal 3D references only; no generic camera is presented as a retail model.

## 13. Further official specification corrections (2026-12-22)

| Product | Primary official source | Confirmed fields added or corrected | Limitation retained |
|---|---|---|---|
| Xiaomi 18 Pro | [Xiaomi Global specs](https://www.mi.com/global/product/xiaomi-18-pro/specs/) | 12/256 and 12/512 GB configurations, front/back displays, Snapdragon 8 Elite Gen 6, Leica camera system, 6,000 mAh battery, 90 W/50 W charging and IP68 | Market pricing and exact image galleries still unverified |
| Samsung Galaxy Z Fold8 | [Samsung Netherlands product listing](https://www.samsung.com/nl/smartphones/galaxy-z/galaxy-z-fold8-pistachio-256gb-sm-f971bzgbeub/) | 7.6-inch inner and 5.5-inch cover display, camera, 4,800 mAh battery, dimensions/weight and connectivity; retained only the 12/256 GB listing variant | Processor name is not stated by the cited product spec page, so it remains unidentified; page represents the 256 GB regional configuration |
| Samsung Galaxy Watch9 | [Samsung Netherlands 44 mm specs](https://www.samsung.com/nl/watches/galaxy-watch/galaxy-watch9-44mm-graphite-bluetooth-sm-l350nzkaeub/) | 44 mm display, dual-core frequency, 32 GB storage, Bluetooth 6.0, NFC, GNSS, Wear OS and sensors | The listed specifications are explicitly for the 44 mm Bluetooth version, not a full combined spec sheet for both sizes |
| Samsung Galaxy Buds4 | [Samsung Netherlands specs](https://www.samsung.com/nl/audio-sound/galaxy-buds/galaxy-buds4-black-sm-r540nzkaeub/) | Bluetooth 6.1, 6 microphones, ANC/adaptive ANC, battery runtimes, case/earbud weights and IP54 | Only the black Netherlands listing was directly checked |
| OnePlus 15 | [OnePlus Global specs](https://www.oneplus.com/global/15/specs) | Corrected exact 12/256 and 16/512 GB variants; added display, Snapdragon 8 Elite Gen 5, camera sensors, battery, charging, connectivity and IP66/IP68/IP69/IP69K ratings | Regional bands and adapter/charger bundle may vary |

These are source-backed specification improvements, not image or market-price verification. The corresponding records remain partially verified overall until image permissions, exact product-photo identity, and Iranian retail pricing are completed.


## 14. Official product gallery expansion and public image gate (2026-12-22)

Thirty customer-facing products now have **3–5 official manufacturer-hosted images each** (102 images total). The full product-by-product list and gallery counts are in Section 3; exact source-page URLs, primary image URLs, full gallery URLs and per-image provenance are stored in `docs/product-image-sources.json` and each product's `imageMetadata`.

The storefront's `ProductVisual` and `ProductMediaGallery` now display only images whose `imageMetadata[].verified` flag is true. The remaining 8 products currently have source-linked candidate assets but no image-level approval, so their cards and product pages display a neutral “image not yet verified” state instead of presenting those files as authentic product photography. This keeps incomplete research out of the public visual catalog.

Image hosts are the official manufacturer CDNs for Apple, Canon, Google, Samsung, Xiaomi, OnePlus, Nothing, GoPro, DJI, Sony, JBL, ASUS, PlayStation and TP-Link. Local mirroring, image-byte/hash checks, responsive conversion and offline fallback for these 102 external gallery files remain outstanding. The Playwright gallery test has been expanded to visit all thirty gallery-complete product pages and check all 102 image URLs.

The Samsung Galaxy Watch9 gallery was added from [Samsung Netherlands' official 44 mm product page](https://www.samsung.com/nl/watches/galaxy-watch/galaxy-watch9-44mm-graphite-bluetooth-sm-l350nzkaeub/), using three official product-in-use/design images with page alt descriptions identifying Watch9 and its 40 mm/44 mm variants.

The Xiaomi Watch 5 and Xiaomi Buds 6 galleries were added from their exact official Xiaomi product pages. The Watch 5 set includes five manufacturer-hosted images within the `xiaomi-watch-5/pc/` asset path (including model-specific black/green view filenames). The Buds 6 set includes five manufacturer-hosted images within `xiaomi-buds-6/pc/`, including the product hero, semi-in-ear comfort design and three colour slides. Exact image URLs, source pages and captions are recorded in `docs/product-image-sources.json` and the product records.


## 15. Follow-up official gallery rollout — 2026-12-22

Ten additional existing product records now have three distinct manufacturer-hosted images each; separately, ten new retail products were added with their own three-image official galleries. Their canonical product names and IDs were retained; generic category art and unrelated stock photography were not introduced.

| Product | Manufacturer image source | Images |
|---|---|---:|
| Apple iPad Pro M5 | [Apple Newsroom](https://www.apple.com/newsroom/2025/10/apple-introduces-the-powerful-new-ipad-pro-with-the-m5-chip/) | 3 |
| Samsung Galaxy Tab S11 Ultra | [Samsung Mobile Press](https://api.samsungmobilepress.com/media-assets/galaxy-tab-s11-ultra) | 3 |
| Google Pixel 11 Pro | [Google Blog](https://blog.google/products-and-platforms/devices/pixel/google-pixel-11-pro-xl/) | 3 |
| Google Pixel Watch 5 | [Google Store](https://store.google.com/nl/product/pixel_watch_5?hl=nl) | 3 |
| Google Pixel Buds Pro 2 | [Google Store](https://store.google.com/us/product/pixel_buds_pro_2?hl=en-US) | 3 |
| OnePlus Pad 3 | [OnePlus](https://www.oneplus.com/global/oneplus-pad-3) | 3 |
| OnePlus Watch 3 | [OnePlus](https://www.oneplus.com/global/oneplus-watch-3-43mm) | 3 |
| OnePlus Buds Pro 3 | [OnePlus](https://www.oneplus.com/global/oneplus-buds-pro-3/specs) | 3 |
| Nothing Phone (4a) | [Nothing](https://nothing.tech/products/phone-4a) | 3 |
| Nothing Ear (3) | [Nothing](https://nothing.tech/products/ear-3) | 3 |

The gallery URLs, descriptive alt text, manufacturer page, image source name and owner-confirmed reuse permission note are recorded per image in `src/data/products.ts` and `docs/product-image-sources.json`. The catalog's product-card and detail-page image paths now select these verified image records rather than the previous single provisional/local image.

The integrity unit test now expects thirty gallery-complete product records and checks the additional official source domains. The Playwright gallery test visits all thirty product pages and attempts to load all 102 gallery images. The remaining eight products are intentionally not promoted to verified photography in this rollout. Numeric Iranian prices, stock status and unsupported specification values remain unchanged and unclaimed.


## 16. Ten real product replacements — 2026-12-22

Ten formerly generic category examples have now been represented by exact branded retail models. Each new record has a model-specific name, three manufacturer-hosted photos, official source attribution, and researched specifications. All ten explicitly keep `model3d: null`; no 3D model or Three.js scene was changed.

| Category | Exact product added | Manufacturer source |
|---|---|---|
| Cameras — DSLR | Canon EOS 90D DSLR Camera Body | [Canon EOS 90D](https://www.usa.canon.com/shop/p/refurbished-eos-90d-body) |
| Cameras — mirrorless | Canon EOS R50 Mirrorless Camera Body | [Canon EOS R50](https://www.usa.canon.com/shop/p/eos-r50?color=Black&type=New) |
| Cameras — action | GoPro HERO13 Black | [GoPro HERO13 Black](https://gopro.com/en/us/shop/cameras/buy/hero13black/CHDHX-131-master.html) |
| Cameras — drone | DJI Mini 4 Pro | [DJI Mini 4 Pro](https://www.dji.com/mini-4-pro) |
| Audio — headphones | Sony WH-1000XM6 | [Sony WH-1000XM6](https://www.sony-asia.com/headphones/products/wh-1000xm6) |
| Audio — speaker | JBL Charge 6 | [JBL Charge 6](https://www.jbl.com/CHARGE-6.html) |
| Computers — laptop | Apple MacBook Air 15-inch M4 (2025) | [Apple Newsroom](https://www.apple.com/newsroom/2025/03/apple-introduces-the-new-macbook-air-with-the-m4-chip-and-a-sky-blue-color/) |
| Computers — gaming laptop | ASUS ROG Zephyrus G14 (2025) GA403WR | [ASUS ROG gallery](https://rog.asus.com/us/laptops/rog-zephyrus/rog-zephyrus-g14-2025/gallery/) |
| Gaming — console | PlayStation 5 Slim Disc Edition 1TB | [PlayStation Direct](https://direct.playstation.com/en-us/buy-consoles/playstation5-console-1-tb) |
| Networking — router | TP-Link Archer BE550 Wi-Fi 7 | [TP-Link Archer BE550](https://shop.tp-link.com/collections/router/products/archer-be550) |

The camera products are deliberately distinguished by type: EOS 90D is a DSLR, EOS R50 is mirrorless, HERO13 Black is an action camera, and Mini 4 Pro is a camera drone. Their product records do not reuse the generic 3D category models. Iranian prices and stock remain unknown rather than invented.

## 13. Catalog expansion delta (2026-12-23)

The public catalog now contains **41 named products** (previous snapshot: 38). Three previously withheld Anker accessories were promoted only after their exact product pages and matching manufacturer-hosted image galleries were identified:

| Product | Exact model | Official product page | Media |
|---|---|---|---|
| Anker Prime 67W GaN Wall Charger (3 Ports) | A2669 | https://www.anker.com/products/a2669-3-port-wall-charger | Three images from Anker's official Shopify CDN, including the primary product image and two exact-model gallery views |
| Anker Prime Power Bank (9.6K, 65W, Fusion) | A1339 | https://www.anker.com/products/a1339-anker-prime-power-bank-9600mah-65w-fusion | Three images from Anker's official Shopify CDN |
| Anker MagGo Power Bank (10K) | A1654 | https://www.anker.com/products/a1654-maggo-10000mah-qi2-power-bank-magsafe-compatible | Three images from Anker's official Shopify CDN, including a transparent-background primary cutout |

The Anker records now include exact product identity, manufacturer source URLs, three-image galleries, per-image source attribution and the project owner's previously recorded media-permission basis. Their image metadata deliberately remains `verified: false` until manual byte/integrity and source-rights checks are completed. They are therefore not counted among the 30 fully verified galleries / 102 verified images.

No numeric price, stock status or exact-product 3D model was added. The three Anker records are explicitly excluded from illustrative generic 3D assignment so that a charger or power bank is not shown with an unrelated keyboard model.

The 16 generic accessory placeholders remain excluded from the public catalog. They must be replaced with individually identified retail SKUs and exact-model manufacturer photography before publication. The 49 generic 3D references remain internal illustrative assets and are not represented as retail products.

### Updated counts

- Public named products: **41**.
- Galleries with at least three image records already marked verified: **30** (unchanged).
- Verified gallery images: **102** (unchanged).
- Newly published Anker products with three official source-page images each, pending manual image verification: **3 products / 9 source images**.
- Remaining products needing expanded galleries: **8**.
- Numeric Iranian Toman prices: **0**.
 

## 12. Real mobile-accessory expansion (2026-12-23)

This section supersedes earlier customer-facing catalog counts in this dated audit. The original findings above remain as a historical snapshot of the 2026-12-22 review.

- Customer-facing catalog before this phase: 41 products.
- Customer-facing catalog after this phase: **49 products**.
- New exact accessory records added: **8**.
- Generic accessory placeholders removed from `src/data/mobile-accessories.ts`: **16**.
- New manufacturer-hosted image records added: **22**.
- New image records marked `verified: false`: **22**.
- Numeric Iranian Toman prices added: **0**.
- Availability/stock assertions added: **0**; every new product remains `unknown`.
- Product-specific 3D models assigned: **0**; every new accessory has `model3d: null`.

### Added models and primary sources

| Manufacturer | Exact product | Manufacturer product page | Media |
| --- | --- | --- | --- |
| Anker | Nano Car Charger 75W with Retractable USB-C Cable (A2738) | https://www.anker.com/eu-en/products/a2738 | 3 images |
| UGREEN | Nexode 65W 3-Port GaN Charger | https://us.ugreen.com/products/65w-3-ports-gan-fast-charger | 3 images |
| UGREEN | Nexode Car Charger 90W with Retractable USB-C Cable | https://us.ugreen.com/products/ugreen-90w-car-charger-retractable-cable | 3 images |
| UGREEN | Nexode Power Bank 20000mAh 100W (SKU 25188) | https://uk.ugreen.com/products/ugreen-nexode-100w-20000mah-3-port-power-bank | 3 images |
| Spigen | Rugged Armor Case for Apple AirPods Pro 2 (ACS05482) | https://www.spigen.com/products/airpods-series-case-rugged-armor | 3 images |
| Spigen | GLAS.tR EZ Fit Sensor Protected for iPhone 16 Pro (AGL07928) | https://www.spigen.com/products/iphone-16-series-glas-tr-ez-fit-sensor-protected | 3 images |
| Spigen | Ultra Hybrid MagFit Pack for iPhone 16 Pro Max (ACS08141) | https://www.spigen.com/products/iphone-16-series-ultra-hybrid-pack-magfit | 1 image |
| Belkin | BoostCharge Pro 3-in-1 Magnetic Wireless Charging Stand with Qi2 15W (WIZ023ttWH) | https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html | 3 images |

### Verification boundaries

All 22 new media URLs were taken from the relevant manufacturer's product page or its official image CDN. That establishes source attribution, not an independent file-byte integrity check or a legal determination for commercial redistribution. Therefore each new image stays `verified: false`, and the UI/tests must not count these galleries as manually verified galleries yet. The Spigen bundle has one distinct source-linked product image; duplicate image URLs were not used to inflate the gallery.

The 16 former generic accessory records were deleted rather than assigned invented SKUs or stock photography. This batch adds eight researched products; it does not pretend that every accessory category is now covered. The separate generic 3D reference data remains internal visual-reference content only and is not published as retail product photography or exact product geometry.

