# Product media asset workflow

## Primary Storage target

The primary NOVA project has one bucket named `product-media P`. It was inspected on 2026-12-28:
- Public download enabled (required for product images displayed by the static GitHub Pages storefront).
- Maximum object size: 5 MiB.
- Allowed MIME types: JPEG, PNG, WebP and AVIF.
- No Storage object policies existed before the media workflow migration.

The media workflow keeps public downloads unchanged but adds RLS policies so only users with the `catalog.media.manage` permission can upload or delete objects. The API never uses a Supabase service-role/secret key. The bucket name is intentionally kept as it exists in the primary project; do not rename or recreate it without a separate migration and asset plan.

## Admin workflow

1. Open `/admin/catalog` and create or select a product draft.
2. Open **مدیریت تصاویر محصول** for that product.
3. Upload JPEG, PNG, WebP or AVIF (up to 5 MiB), with a descriptive alt text, HTTPS source page, source type, and license/permission name.
4. The Worker validates MIME and file signatures, creates a UUID-based object key, uploads with upsert disabled, and records the image plus its provenance in `product_media` and `media_sources`.
5. New media always starts as `pending`. A catalog manager must review the image, source and reuse permission before marking it verified.
6. Only verified media belonging to published products is visible through the public catalog policy.
7. Admins can reorder, reject, or delete media. Deleting the database record is authoritative; a failed object cleanup is surfaced as a pending cleanup warning for operator follow-up.

## Security

- Worker verifies Supabase Auth and `catalog.media.manage` for every write.
- Database RLS independently checks the same permission for product media, provenance, and Storage object mutations.
- Public bucket reads remain public by design; listing and writes are not opened to the public.
- No service-role key is used by the Worker.
- Uploads are limited to 5 MiB and the exact allow-list JPEG/PNG/WebP/AVIF. The Worker checks file signatures instead of trusting the browser-provided MIME value.
- Upload paths are constrained to `products/<product-uuid>/<object-uuid>.<extension>`.
- Upload uses `x-upsert: false`; overwrite is not enabled.
- Every media row change is captured in `product_media_audit_events`.

## Local product imagery

The static `public/images/products/` manifest pipeline remains independent. Use local static assets when a source is licensed for repository redistribution and has passed the existing image audit. Storage uploads are for controlled primary catalog media, not a way to bypass source and license review.

## Operational verification

After the migration is applied to the primary project:
- Check the bucket's public flag, 5 MiB limit, and four allowed MIME types.
- Verify that an ordinary signed-in customer cannot upload or delete objects.
- Verify that the catalog manager can upload, list, reorder, verify, reject, and delete.
- Verify that unverified images remain hidden from the public product API.
- Verify that a verified image for an unpublished product remains hidden.
- Verify that a verified image for a published product can be read publicly.
- Run the product media audit query and confirm actor, action, and before/after state are recorded.
