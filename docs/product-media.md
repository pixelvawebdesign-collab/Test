# Product media asset workflow

NOVA serves product images as static files. No application backend or runtime upload endpoint is required.

## Storage location

Place approved product images in this directory:

`public/images/products/`

Use stable, lowercase, model-specific filenames:
- `apple-iphone-18-pro-max-front.webp`
- `samsung-galaxy-s26-ultra-titanium-black-front.webp`
- `xiaomi-18-pro-black-front.webp`

Prefer WebP for photographic assets. PNG is appropriate when transparency is required. Keep original source files outside the public directory unless they are intended for delivery.

## Referencing files from product data

The public directory is served from the site root. In product records, use root-relative paths:

```ts
image: "/images/products/apple-iphone-18-pro-max-front.webp",
gallery: [
  "/images/products/apple-iphone-18-pro-max-front.webp",
  "/images/products/apple-iphone-18-pro-max-back.webp",
],
```

Do not use filesystem paths such as `public/images/...` in product data. Do not assign a generic reference render to a branded product.

## Asset acceptance checklist

Before adding an image:
1. Confirm the exact manufacturer, model, and visible colour/finish.
2. Confirm the asset's license permits the intended commercial use and repository redistribution.
3. Prefer a direct, optimized image file with no watermark, unrelated background, or misleading crop.
4. Use consistent product framing and transparent backgrounds where the design expects cutouts.
5. Record the source page, license/permission, dimensions, and review date in the product's `imageSource` metadata.
6. Check the image at card and detail-page sizes after the site build.

## Automated provenance and asset audit

Run the standard-library audit locally:

```bash
python scripts/audit_product_images.py
python -m unittest discover -s scripts -p "test_*.py"
```

The audit cross-checks manifest IDs against the product catalog, checks exact model labels, HTTPS source URLs, gallery URL uniqueness/counts, local PNG dimensions/alpha-channel metadata and byte-identical duplicate files. Missing local files are reported as pending; they are not silently replaced with generic imagery.

After the image-processing workflow runs, it must pass:

```bash
python scripts/audit_product_images.py --require-all-local
```

Technical validation is not visual identity verification. Every local image remains marked as requiring human review of exact model, finish, crop and visible product details. The audit never promotes an image to `verified` automatically.

## Deployment

Files in `public/images/products/` are copied into the static export by Next.js and published with the GitHub Pages artifact. This does not require Supabase, a server, or a separate backend. The deployed URL includes the repository base path automatically through the app's configured asset handling.

## Current limitation

The repository currently contains 38 manifest-backed local PNG cutouts in `public/images/products/`. The pipeline validates dimensions, alpha channel, file integrity and duplicate binary hashes, but this technical validation does not replace a human review of exact model, finish, crop, visible details and applicable reuse terms. Product gallery metadata also contains remote manufacturer-hosted photos; each image keeps its own `verified` state. Do not mark pending photos or local cutouts visually verified without a recorded review. Some recently added accessories still have incomplete or pending-review galleries.

## Source correction note

The ASUS ROG Zephyrus G14 (2025) GA403 manifest now points to the official ROG gallery's front-view image. The previous image was skipped by the foreground-size safety check; no fallback or generic laptop image is used. If segmentation still fails, the asset remains pending rather than being fabricated.
