# NOVA Persian Search Quality — Stage 8

## Goal
Improve local product discovery for Persian-first queries without changing product data, pricing, availability, catalog order, routes, or the frontend-only architecture.

## Search normalization
- Normalize Arabic yeh/kaf to Persian yeh/kaf.
- Normalize common Arabic alef variants and taa marbuta for cross-script matching.
- Convert Persian and Arabic-Indic digits to ASCII digits so values such as ۶۵W and ٦٥W match 65W specifications.
- Remove Arabic diacritics and tatweel that do not change product identity.
- Normalize zero-width joiners/non-joiners into consistent word boundaries.
- Preserve meaningful spaces and punctuation; do not perform fuzzy matching that could return unrelated products.

## Boundaries
- No product names, specifications, prices, stock, images, or manufacturer claims are changed.
- No new dependencies, remote search service, analytics, backend, database, authentication, checkout, or payment integration.
- Existing filters, sorting, progressive listing and active-filter chips retain their behavior.
- Search remains local and deterministic against the existing static catalog.

## Validation
- Unit tests cover Persian/Arabic letter variants, Persian and Arabic-Indic numerals, zero-width characters, diacritics, tatweel and compatibility forms.
- Full CI remains required: lint, TypeScript, token build, static build, route smoke tests, unit/component tests, Playwright + axe, Storybook, CodeQL and secret scanning.
