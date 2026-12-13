---
name: maintain-seminar
description: Edit and verify this project's Beamer and animated HTML seminar, Three.js clips, or presenter notes. Use for new slides, retimed clips, statistical figure updates, reference-driven staging, or broken PDF and browser media links.
---

# Maintain the seminar

Read [the seminar instructions](../../../AGENTS.md) for source ownership and constraints. Use [the production brief](../../../THREEJS_VIDEO_AND_SLIDE_BRIEF.md) for the project's reference observations, and [the presenter notes](../../../presenter_notes.md) for derivations and spoken context. Keep a film's reference breakdown there, separate from this workflow.

## Choose what to change

- Start factual edits with the real-data workflow in the R analysis and the R exporter. Check which rows, predictor set, and metric a number belongs to. The illustrative two-predictor VIF, maximum VIF from four matched attributes, and full-model sign audit describe three different designs. A bootstrap sign opposite to a training marginal correlation is a diagnostic, with exact zeros tallied separately.
- For a new theoretical beat, introduce the quantity, show the mechanism, then show its consequence. The existing sequence moves from an equal-fit reward example to rank deficiency, small singular values, and residualized predictor variation. Preserve the assumptions in the notes. A change in reward ranks is a possible policy-training mechanism. This study fits and audits rewards on fixed data.
- For a new visual reference, record the accessible evidence first. When a source video is available, inspect shot cuts and representative frames with the requested analysis tool. Label storyboard-only timing as approximate, and leave unverified audio or production details unclassified. Record the reference URLs and map observations to concrete choices involving framing, motion, light, typography, or pacing.
- Apply the product-launch grammar through a focused opening shot, a single visual subject, and a held proof frame. Use the seminar's original Three.js geometry. Reveal comparisons on a stable scale and leave labels visible long enough to read. The reference footage and soundtrack belong in the reference analysis.

## Rebuild only the affected material

Run commands below from `seminar/`. Use `Rscript film/export_data.R` when the empirical outputs change. Normal HTML, CSS, and TeX edits use the existing verified exports.

For film changes, `npm --prefix film run render -- --clip 02 --sample /tmp/seminar-review` samples clip 02 at shot beats and checks deterministic seeking. Inspect the readable end state and both sides of important cuts. Use `npm --prefix film run render -- --clip 02` followed by `node film/narrate.mjs 02` to replace that MP4, poster, and Southern Vietnamese narration. The English captions are stored independently in the same timeline. Drop the clip selector for changes to all six films. The desktop clips are 1920×1080 at 60 fps, and the recap is 1080×1920 at 60 fps. On macOS, Metal and VideoToolbox are available through the options in the [README](../../../README.md).

For narration-only edits, run `node film/narrate.mjs --prepare` to check that the speech fits each shot, then run the same command without `--prepare` to replace the audio track. Write units, numbers, and symbols as they should be spoken. Keep English model and method labels on screen where a plain Vietnamese phrase reads more naturally. Spot-check technical terms and numbers in the muxed audio. An automated transcript can flag a cue for closer review.

## Verify delivery

Run `./build_slides.sh` and `npm --prefix film run verify`. The automated check uses the canonical local server and Chrome, visits each media destination listed in the actual PDF, clicks inline controls and direct MP4 links, checks the local evidence PDFs, and exercises the direct HTML file path. Use matching `SEMINAR_PORT` values if you override the port.

For layout or animation changes, visually inspect the final build of affected HTML slides and the matching Beamer pages. Overlay layouts can clip text even when XeLaTeX succeeds. If poster positions or annotations changed, also click representative posters directly in Chrome's PDF viewer. Test the intended step order and the keyboard path with narration in the desired state. Keep sample captures in a temporary folder.

Check layout and text contrast immediately after switching between dark and light pages, then again after the final build. When updating the static deck, confirm that all entrypoints reference the same fingerprinted stylesheet and scripts from the current bundle.
