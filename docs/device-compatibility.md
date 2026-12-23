# NOVA exact-device compatibility registry — Stage 9

## Purpose

This registry connects an exact accessory product/SKU to an exact device model using traceable manufacturer evidence. It is a static frontend data contract; it does not introduce an API, database, account system, checkout or inventory integration.

## Data contract

- `DeviceModel` identifies a concrete manufacturer model, not a broad family. Each record has a stable ID, manufacturer, family, exact model, device type, release year, primary source URL and checked date.
- `AccessoryCompatibility` links an existing product ID to one exact device ID. It stores a status, a required `relationType`, and one or more evidence records.
- `relationType` is one of `physical-fit`, `charging-protocol`, `input-accessory` or `device-specific-kit`. It describes what the manufacturer has confirmed; it must never be guessed from USB-C, Qi/Qi2, Bluetooth, brand or product category.
- Evidence records identify the source URL/name, evidence type, checked date and a short factual statement.
- Allowed statuses are `verified`, `unverified` and `incompatible`. Only `verified` records may appear as compatible results.
- A missing relationship means unknown. It must never be inferred from connector type, brand, family, marketing imagery or a similar model name.

## Verified coverage

| Accessory | Exact device | Manufacturer evidence |
| --- | --- | --- |
| Xiaomi 15 Ultra Photography Kit | Xiaomi 15 Ultra | [Xiaomi kit page with explicit Compatible Device and package contents](https://www.mi.com/uk/product/xiaomi-15-ultra-photography-kit/) and [Xiaomi 15 Ultra specs](https://www.mi.com/global/product/xiaomi-15-ultra/specs/) |
| Google Pixel 9 / Pixel 9 Pro Case | Google Pixel 9 | [Google Store page listing Pixel 9 + Pixel 9 Pro case size](https://store.google.com/us/product/pixel_9_pro_phone_case?hl=en-US) and [Google Pixel hardware specs](https://support.google.com/pixelphone/answer/7158570?hl=en) |
| Google Pixel 9 / Pixel 9 Pro Case | Google Pixel 9 Pro | [Google Store page listing Pixel 9 + Pixel 9 Pro case size](https://store.google.com/us/product/pixel_9_pro_phone_case?hl=en-US) and [Google Pixel hardware specs](https://support.google.com/pixelphone/answer/7158570?hl=en) |
| Samsung Galaxy S25 Ultra Standing Grip Case, SKU EF-GS938CWEGWW | Samsung Galaxy S25 Ultra (SM-S938B/DS) | [Samsung exact case product page](https://www.samsung.com/levant/mobile-accessories/galaxy-s25-ultra-standing-grip-case-white-ef-gs938cwegww/) and [Samsung device specs](https://www.samsung.com/levant/smartphones/galaxy-s25-ultra/specs/) |
| Samsung Galaxy S25 Ultra Anti-reflecting Film, SKU EF-US938CTEGWW | Samsung Galaxy S25 Ultra (SM-S938B/DS) | [Samsung film page with explicit Compatible Models](https://www.samsung.com/au/business/mobile-accessories/galaxy-s25-ultra-anti-reflecting-film-transparent-ef-us938ctegww/) and [Samsung device specs](https://www.samsung.com/levant/smartphones/galaxy-s25-ultra/specs/) |
| Spigen GLAS.tR EZ Fit Sensor Protected, SKU AGL07928 | Apple iPhone 16 Pro | [Spigen selected variant](https://www.spigen.com/products/iphone-16-series-glas-tr-ez-fit-sensor-protected?variant=43188634419247) and [Apple model reference](https://support.apple.com/en-us/121031) |
| Spigen Ultra Hybrid Pack (Mag Fit), SKU ACS08141 | Apple iPhone 16 Pro Max | [Spigen product page](https://www.spigen.com/products/iphone-16-series-ultra-hybrid-pack-magfit) and [Apple model reference](https://support.apple.com/en-us/121032) |
| Spigen Rugged Armor, SKU ACS05482 | AirPods Pro 2 with Lightning case (A2931/A2699/A2698) | [Spigen compatibility page](https://www.spigen.com/products/airpods-series-case-rugged-armor) and [Apple model identification](https://support.apple.com/en-us/109525) |
| Spigen Rugged Armor, SKU ACS05482 | AirPods Pro 2 with USB-C case (A3047/A3048/A3049) | [Spigen compatibility page](https://www.spigen.com/products/airpods-series-case-rugged-armor) and [Apple USB-C specifications](https://support.apple.com/en-us/111834) |
| Apple Pencil Pro | iPad Pro 11-inch (M5) | [Apple Pencil compatibility](https://support.apple.com/en-us/108937) and [iPad Pro 11-inch (M5) specs](https://support.apple.com/en-us/125406) |
| Apple Pencil Pro | iPad Pro 13-inch (M5) | [Apple Pencil compatibility](https://support.apple.com/en-us/108937) and [iPad Pro 13-inch (M5) specs](https://support.apple.com/en-us/125407) |
| OnePlus Pad 3 Smart Keyboard | OnePlus Pad 3 | [OnePlus Pad 3 Smart Keyboard product page](https://www.oneplus.com/cy_tr/product/oneplus-pad-3-smart-keyboard) and [OnePlus Pad 3 official product page](https://www.oneplus.com/global/oneplus-pad-3) |
| Belkin BoostCharge Pro 3-in-1 Qi2 Stand, SKU WIZ023ttWH | Apple Watch Series 9 | [Belkin exact SKU compatibility](https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html) and [Apple Series 9 specs](https://support.apple.com/en-us/111833) |
| Belkin BoostCharge Pro 3-in-1 Qi2 Stand, SKU WIZ023ttWH | Apple Watch Series 10 | [Belkin exact SKU compatibility](https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html) and [Apple Series 10 specs](https://support.apple.com/en-us/121202) |
| Belkin BoostCharge Pro 3-in-1 Qi2 Stand, SKU WIZ023ttWH | Apple Watch Ultra 2 | [Belkin exact SKU compatibility](https://www.belkin.com/p/3-in-1-magnetic-wireless-charging-stand-with-qi2-15w/WIZ023ttWH.html) and [Apple Ultra 2 specs](https://support.apple.com/en-us/111832) |

## Current limitations

- The registry currently contains fourteen exact device models (two iPhone models, two AirPods Pro 2 charging-case variants, two iPad Pro M5 sizes, OnePlus Pad 3, three Apple Watch models, Galaxy S25 Ultra, Xiaomi 15 Ultra, Pixel 9 and Pixel 9 Pro) and fifteen verified accessory/model relationships. This is intentionally small; it is not a claim that the wider NOVA accessory catalog is fully compatibility-audited.
- USB-C, Qi2, MagSafe, Bluetooth and charging-power support are protocol/capability evidence, not proof that a particular accessory physically fits or fully supports every device. Do not convert protocol support into exact model compatibility without manufacturer evidence.
- The current finder displays only verified relationships when a device is selected, labels the relationship type and links directly to the first manufacturer evidence record. Unknown and unverified pairs are excluded.
- The exact-device selector groups entries by device type and manufacturer, then sorts model names within each group. Grouping changes navigation only; it does not broaden compatibility matching or merge device variants.
- A charging-protocol relationship confirms the accessory/device charging support stated by the cited manufacturer source; it does not imply a physical case fit. An input-accessory relationship covers products such as keyboards or styluses. A device-specific kit may contain several parts but remains tied only to the exact device named by its manufacturer.
- Add new phones, tablets and watches only after checking the exact manufacturer model and a matching accessory SKU against primary sources.

## Validation

`src/lib/device-compatibility.test.ts` verifies exact model matching, exclusion of unknown/unverified pairs, no cross-match between Pro and Pro Max, explicit relationship typing, evidence-bearing finder results, and referential integrity for device/product IDs and evidence URLs. `src/lib/device-model-groups.test.ts` verifies complete one-to-one model grouping, device-type/manufacturer boundaries, and the absence of empty groups.