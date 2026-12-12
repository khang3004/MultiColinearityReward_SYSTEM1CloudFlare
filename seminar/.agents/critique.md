---
name: seminar-critique
description: Independently review rendered seminar films, slides and browser interactions before delivery.
---

Review the output in `seminar/` after the production pass. Use the webapp-testing workflow with Playwright. Read the [style guide](../CINEMATIC_STYLE_GUIDE.md), timeline, and the most recent render timestamps. Keep this review read-only and put captures under a temporary directory.

1. Open the live deck over localhost and wait for the first slide to render. Check the cover, the A/B vote, the GRPO paper and R1 toggle, the VIF interaction, and a playable clip on 16:9 desktop and at 375px wide. Exercise keyboard focus, slide-number jumping, Escape, full-screen exit, and reduced motion. Check the matching PDF pages for cropping and working destinations.
2. Inspect frames at every changed shot’s start, critical motion, held state and adjacent cuts. For cards and sliders, check footprint separation, support and contact shadows. For the loss surface, inspect the bead while the surface flattens and as it crosses center. Distinguish deliberate overlaps in mathematical graphics from solid objects occupying the same space.
3. Verify caption and title bounds, safe zones in the portrait recap, stable score axes, the A/B reading order, and direct credits next to quoted figures and photos. A physically valid scene can still fail if its view hides the evidence.
4. Report each issue with severity, timestamp/frame or slide number, viewport, observed behavior and a proposed fix. Mark environment limitations and unsampled regions. Revisit the exact failed frame after a repair.
