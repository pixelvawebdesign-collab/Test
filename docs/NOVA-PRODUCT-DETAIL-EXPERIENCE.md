# NOVA — Product detail experience

## Stage 11 scope

- Keep the existing source-aware image gallery, thumbnail navigation, keyboard controls, zoom dialog and focus restoration.
- Keep product specifications and image/specification provenance visible on the product page.
- Show accessory recommendations only when an exact device-model match and a verified manufacturer-backed compatibility record exist.
- Show compatible device models on accessory detail pages only when the exact accessory product ID has a verified relationship in the compatibility registry.
- Surface the same verified compatibility context in Quick View.
- Preserve the existing compare, favorite and browser-local cart interactions.

## Compatibility rules

- Device matching requires exact manufacturer and full model-string equality against the device registry.
- Accessory recommendations require a `verified` relationship; unknown, unverified and incompatible relationships are never shown as a match.
- Similar product families, shared brands, ports or marketing names are not enough to infer compatibility.
- Each displayed match links to its recorded manufacturer evidence.
- A missing relationship results in no compatibility claim; it does not imply incompatibility.

## Validation

- Unit tests cover exact device lookup and rejection of family-level / similar-model guesses.
- Existing gallery tests continue to cover pending-image disclosure, keyboard navigation, zoom and focus behavior.
- CI must pass lint, TypeScript, unit/component tests, Playwright + axe, static build, route smoke tests, Storybook and security scans.

## Boundaries

Frontend-only. No API, backend, database, authentication, payment or order-processing integration is introduced. No unverified image is promoted to verified.

## Stage 11 hardening follow-up

- Product gallery eligibility and the detail-page photo counts now use one shared source-aware selector. Duplicate image URLs are counted once, and verified metadata wins when duplicate URL records differ in review state.
- A reused gallery resets its active image and transient loading/error/zoom state when its product changes. Arrow-key navigation is isolated from form controls and the zoom dialog; thumbnail navigation uses a single roving tab stop and moves focus with the selection.
- Quick View compatibility matches now include a direct product-detail link for matched accessories and a direct manufacturer-evidence link for each displayed relationship.
- Registry integrity tests reject duplicate accessory/device pairs and require both manufacturer-compatibility and manufacturer-device-reference evidence for each registered relationship.
- Playwright coverage exercises exact-model accessory recommendations and compatible-device evidence on actual product routes.
