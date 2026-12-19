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

All three fields are required by the viewer. Keep `model3d: null` until the model's exact device, generation, colour/finish, attribution and redistribution rights have been checked.

Place GLB files beneath `public/models/products/<brand>/`. Use descriptive product-specific filenames. Do not copy model files from product image hosting pages unless their license explicitly permits redistribution.

## Per-model interaction metadata

The viewer supports optional, model-specific capabilities. These are configuration records, not guessed from a product's marketing colour list.

### Material variants

Each material variant targets exact mesh names in the GLB:

```ts
materialVariants: [
  {
    id: "graphite",
    label: "Graphite",
    color: "#34383F",
    meshNames: ["device-housing"],
    roughness: 0.34,
    metalness: 0.62,
  },
  {
    id: "silver",
    label: "Silver",
    color: "#C9CDD2",
    meshNames: ["device-housing"],
    roughness: 0.28,
    metalness: 0.7,
  },
]
```

Only list finishes that the real model supports. Mesh names are case-sensitive. The viewer clones the cached scene and its materials before applying a finish so changing one product cannot mutate another instance of the same cached GLB.

### Hotspots

Hotspots use coordinates in the GLB's local scene space:

```ts
hotspots: [
  {
    id: "camera-system",
    title: "Camera system",
    description: "A verified, product-specific description of this component.",
    position: [0.18, 0.42, 0.16],
  },
]
```

Place each point by inspecting the final model in the viewer. Do not copy coordinates between different models or use hotspots for components that are not present in the asset.

### Exploded view

Exploded parts must refer to exact, unique node names and small, reviewed local-space offsets:

```ts
explodedParts: [
  {
    meshName: "rear-panel",
    label: "Rear panel",
    offset: [0, 0.16, -0.08],
  },
  {
    meshName: "battery-module",
    label: "Battery module",
    offset: [0, -0.12, 0],
  },
]
```

The viewer restores original node positions when the exploded view is switched off. Configure the offsets only after checking that parts separate clearly without detaching unrelated geometry.

## Runtime behaviour

- Scenes load only in the browser and are lazy-mounted near the viewport.
- The WebGL boundary handles unsupported browsers, loading and runtime errors.
- The product viewer falls back to the existing catalog image if no verified model exists or a 3D scene cannot start.
- Orbit controls support pointer/touch rotation and zoom; reset and zoom buttons use the same camera controls.
- Automatic rotation is opt-in and disabled when `prefers-reduced-motion` is enabled.
- Three lighting presets are available for loaded models.
- Material swatches, hotspots and exploded view appear only when their per-model metadata is present.
- GitHub Pages builds prepend the configured `/Test` base path to local model URLs.

## Performance and accessibility

Prefer Draco/Meshopt-compressed geometry and KTX2 textures for future assets. Keep polygon counts and texture sizes appropriate for mobile devices. Demand rendering is used while the viewer is idle; the continuous render loop is used only while auto-rotation is active and the viewer is in view. Viewer actions are keyboard accessible and have accessible names.

## Current asset status

At the time of this implementation, `public/models/products/` contains no product GLB/GLTF files, and the current product records do not opt into a 3D model. The interaction framework is implemented, but no branded product currently has a live product-specific 3D configurator. Add and verify a model plus its matching metadata before enabling these controls on a product page.
