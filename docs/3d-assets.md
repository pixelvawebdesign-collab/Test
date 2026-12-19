# NOVA 3D product asset policy

The 3D experience is progressive enhancement. Abstract hero and category scenes are visual atmosphere only; they must never be presented as exact product models.

## Product-specific models

A product viewer is enabled only when the corresponding product record contains a verified `model3d` object:

```ts
model3d: {
  url: "/models/products/apple/verified-device.glb",
  sourceUrl: "https://official-or-authorized-source.example/model",
  license: "Explicit license or written permission reference"
}
```

All three fields are required by the viewer. Keep `model3d: null` until the model's exact device, generation, color/finish, attribution and redistribution rights have been checked.

Place GLB files beneath `public/models/products/<brand>/`. Use descriptive product-specific filenames. Do not copy model files from product image hosting pages unless their license explicitly permits redistribution.

## Runtime behaviour

- Scenes load only in the browser and are lazy-mounted near the viewport.
- The WebGL boundary handles unsupported browsers, loading and runtime errors.
- The product viewer falls back to the existing catalog image if no verified model exists or a 3D scene cannot start.
- Product models use orbit controls. The camera, lighting and design colors come from shared scene presets and NOVA design tokens.
- GitHub Pages builds prepend the configured `/Test` base path to local model URLs.

## Performance and accessibility

Prefer Draco/Meshopt-compressed geometry and KTX2 textures for future assets. Keep polygon counts and texture sizes appropriate for mobile devices. Respect `prefers-reduced-motion`; interaction with the product viewer remains user-controlled.
