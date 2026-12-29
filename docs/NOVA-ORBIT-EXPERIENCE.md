# NOVA ORBIT — Phase 2 Experience

**Creative direction:** Obsidian Architecture × Orbital Future  
**Interface:** Persian-first, RTL, existing NOVA copy and commerce actions  
**Runtime:** Existing Next.js App Router, React 19, Three.js and React Three Fiber 9

## Experience concept

NOVA ORBIT is a procedural architectural environment, not a product render or a collection of generic neon rings. Its signature is an **offset split gateway**: two intentionally unequal structural uprights, a floating bridge, intersecting orbital planes, a diagonal alignment spine and a precision-machined circular plinth. The asymmetry and interrupted cyan seam are designed to remain recognizable in the WebGL scene and the CSS fallback.

The hero remains a real storefront. Headline, description, navigation, search, account controls and calls to action stay in the DOM. Product data, images, prices, routes, cart, checkout and API contracts are outside this phase.

## Technical structure

`src/components/three/HeroScene.tsx` is the client-only scene entry point, lazy-loaded by the existing `HeroSceneSlot`.

`src/components/three/nova-orbit/` contains:
- `NovaOrbitScene.tsx` — scene composition, ambient transform, optional particles, shadows and desktop bloom.
- `NovaOrbitArchitecture.tsx` — procedural gateway, asymmetric orbital planes, plinth and instanced mechanical fasteners.
- `NovaOrbitCamera.tsx` — damped camera position and bounded pointer parallax, with no React state updates per frame.
- `NovaOrbitLighting.tsx` — neutral key/rim lighting, restrained Electric cyan accent and low-resolution environment lighting.
- `NovaOrbitFallback.tsx` and its CSS module — static architectural signature for loading, WebGL failure and constrained devices.
- `nova-orbit.config.ts` — pure capability-to-quality mapping, covered by unit tests.
- `use-nova-orbit-profile.ts` — reads viewport and coarse hardware capability once, updates at resize, and pauses rendering when the document is hidden.
- `nova-orbit.types.ts` — quality profile types.

## Materials and lighting

- Obsidian `#090D12` remains the scene background.
- Graphite `#111923` and Steel `#202C38` define the large architectural masses.
- Satin titanium `#8494A4` and Mist `#E9EEF2` are reserved for edge definition and hard-surface highlights.
- Electric cyan `#43D9E8` is limited to alignment seams, selected joints and one orbital path.
- Signal green is not used as environmental light.

The interactive architecture is generated locally from Three.js geometry. Repeated fasteners use one `InstancedMesh`; no GLB, HDRI download, external texture, generated product image or new runtime dependency is required.

## Camera and motion

The initial camera is composed before any entrance animation. The architecture is fully visible on its first rendered frame. Desktop pointer movement adjusts the camera by a small clamped offset and eases back to its resting position. Mobile uses a dedicated camera distance, FOV and reduced scene scale without motion sensors. Ambient rotation is restricted to very small angles and low frequency.

R3F owns scene animation. The page uses a single frame loop while motion is active; a reduced-motion user receives a static 3D frame and demand rendering. Rendering is paused while the document is hidden.

## Adaptive quality

| Tier | Selection | Rendering |
|---|---|---|
| Cinematic | Capable desktop | DPR capped at 1.5, one shadow setup, subtle bloom, 12 particles, pointer parallax |
| Balanced | Tablet, high-DPR or constrained desktop | DPR 1.25, no postprocessing or contact shadows, 6 particles |
| Mobile | Viewport up to 760px | Reframed camera, scale 0.78, DPR 1.1, no shadows/bloom, 3 particles, no parallax |
| Static | No WebGL API or very constrained hardware | CSS architectural artwork, no WebGL workload |

The CSS fallback appears while the scene chunk loads and when WebGL is unavailable or initialization fails. It is decorative; all important text and shopping actions remain independent DOM elements.

## Deployment and compatibility

- No dependency upgrades or additions.
- The existing client-only dynamic import remains in place.
- The existing GitHub Pages `output: "export"`, `basePath: "/Test"` and `assetPrefix: "/Test/"` configuration is not changed.
- No server-only module or runtime backend is introduced.
- No change to authentication, catalogue, pricing, inventory, cart, checkout, payment or Worker behavior.

## Verification notes

Automated quality checks are defined by the repository CI: ESLint, TypeScript, token build, static build/route smoke tests, Vitest, Playwright/axe, Storybook, CodeQL and secret scanning. The profile mapper has unit coverage for desktop, tablet, mobile, WebGL fallback and low-capability hardware.

A previous Phase 2 draft CI run had 42 Playwright tests pass and two existing navigation/layout tests time out. They do not touch the HeroScene files; the base `main` run passed the same workflow. The new scene reduces the previous scene's mesh count, removes the real-time reflective floor and limits postprocessing to the cinematic desktop tier. A passing rerun is still required before merge.

Manual device measurements for LCP, INP, CLS, frame time, thermal behavior and memory are not claimed by this document. Those require browser/device profiling. Capture visual screenshots at 1440px, 1024px, 390px and 360px, including reduced-motion and forced WebGL failure, before declaring full visual acceptance.
