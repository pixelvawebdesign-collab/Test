---
name: nova-quality
description: Test, review, and debug NOVA frontend changes for functional correctness, accessibility, RTL, responsive behavior, and GitHub Pages static export.
---

# NOVA quality skill

- Use the existing Vitest + React Testing Library, Playwright, axe-core, Storybook, and Node smoke-test setup.
- Cover user-visible behavior rather than implementation details. Include keyboard and touch interactions where relevant.
- Test Persian RTL layout, mixed-direction strings, focus order, accessible names, contrast, and reduced motion.
- Check browser console errors, broken images, failed navigation, and static asset paths under the `/Test` base path.
- Keep tests deterministic; avoid external APIs, paid services, secrets, and flaky network dependencies.
- Do not change the CI deployment gate to ignore failures. Do not report unrun checks as passing.
- For a bug fix, add a regression test that fails before the fix when practical.
