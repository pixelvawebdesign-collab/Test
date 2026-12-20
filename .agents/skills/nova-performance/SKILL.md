---
name: nova-performance
description: Audit and optimize NOVA Next.js, React, Three.js and React Three Fiber performance, bundle size, loading, animation, and static export behavior.
---

# NOVA performance skill

- Measure before optimizing; identify the route, component, bundle, render loop, or asset causing the cost.
- Preserve Next.js static export and GitHub Pages base-path behavior.
- Keep 3D code behind lazy/dynamic loading and avoid loading WebGL for users who do not reach the relevant section.
- Avoid state updates on every pointer event where refs or throttled updates suffice; avoid unnecessary React Three Fiber invalidations.
- Dispose geometries, materials, textures, observers, and event listeners when no longer used.
- Use appropriately sized compressed images, explicit dimensions/aspect ratios, lazy loading, and stable placeholders.
- Respect prefers-reduced-motion, low-power/mobile devices, WebGL failure, and context loss with graceful fallbacks.
- Do not add a new animation or state library without a measured gap and explicit justification.
- Report before/after evidence when tooling is available; never invent Lighthouse or Core Web Vitals results.
