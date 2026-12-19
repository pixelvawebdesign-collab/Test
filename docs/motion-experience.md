# NOVA Motion & Spatial Experience

This document describes the motion layer added to the existing storefront. It builds on the installed Motion, Three.js, React Three Fiber, Drei, and postprocessing stack; it does not add another animation engine.

## Runtime architecture

- **Motion UI:** `MotionSection` and `MotionReveal` provide one-time viewport reveals. `PageTransition` provides a short route-entry transition. `MagneticLink` is pointer-aware and is disabled for reduced-motion preferences.
- **Scroll-linked UI:** `ScrollProgress` displays page progress. `ScrollParallax` applies a restrained vertical offset to the brand-story visual.
- **Cinematic entry:** `CinematicIntro` is a short, skippable first-session overlay. It is stored in `sessionStorage`, does not replay on route navigation, and is omitted when reduced motion is requested. Its decorative layer does not block the page.
- **3D scenes:** existing Hero and category scenes continue to use R3F and Drei. Category scenes are mounted on first approach and switch to demand rendering outside the viewport.
- **Product viewer:** a product model is shown only when its URL, source URL, and license are present. Orbit controls provide drag/touch rotation and zoom. Optional auto-rotation runs only while the viewer is visible and is disabled for reduced-motion users.

## Performance rules

1. Keep product models lazy-loaded and never download them for products without verified model metadata.
2. Keep category canvases idle outside the viewport; invalidate once when they become active again.
3. Keep the product viewer on-demand while idle. Continuous rendering is enabled only when the user explicitly enables auto-rotation and the viewer is in view.
4. Keep the Hero animation isolated to the homepage. Do not mount additional full-screen canvases for UI-only transitions.
5. Keep Motion responsible for DOM/UI motion and R3F responsible for actual 3D scenes. Avoid adding GSAP or another animation runtime without a demonstrated need.
6. Respect `prefers-reduced-motion`; preserve content visibility and all core interactions without decorative movement.

## Known asset-dependent capabilities

360-degree interaction, zoom, and automatic rotation are available when a verified GLB/GLTF model is supplied. Exploded views, hotspots, and real-time material/color variants require product-specific model structure and metadata; the UI must not simulate these with generic geometry or imply that an unverified asset is the real product.

## Reference documentation

- [Next.js static exports](https://nextjs.org/docs/app/guides/static-exports)
- [Next.js dynamic imports](https://nextjs.org/docs/app/guides/lazy-loading)
- [Motion for React](https://motion.dev/docs/react)
- [Motion scroll animations](https://motion.dev/docs/react-scroll-animations)
- [React Three Fiber performance](https://r3f.docs.pmnd.rs/advanced/scaling-performance)
- [React Three Fiber hooks](https://r3f.docs.pmnd.rs/api/hooks)

The GitHub Pages deployment remains a static export under `/Test`; server-only Next.js features and real backend/payment behavior remain outside this frontend phase.