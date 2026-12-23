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
