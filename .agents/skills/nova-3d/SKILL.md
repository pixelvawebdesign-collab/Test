---
name: nova-3d
description: Build and maintain NOVA's premium 3D storefront visuals, React Three Fiber scenes, GLB viewer, product presentation, and motion fallbacks.
---

# NOVA 3D and motion skill

- Use the existing Three.js, React Three Fiber, Drei, and Motion stack.
- Distinguish abstract decorative scenes from product-accurate models. Never imply an abstract scene is a real product.
- Only enable product-specific GLB/GLTF assets when model identity, source, license, and redistribution rights are verified.
- Keep scenes responsive, lazy-loaded, lightweight, and non-blocking for catalog browsing.
- Provide static/2D fallbacks for unsupported WebGL, reduced-motion preferences, and constrained devices.
- Avoid excessive post-processing, high DPR, large textures, uncontrolled particle counts, and continuous animation when nothing changes.
- Ensure scene cleanup and stable resource ownership; test navigation between routes to catch leaked canvases or GPU resources.
