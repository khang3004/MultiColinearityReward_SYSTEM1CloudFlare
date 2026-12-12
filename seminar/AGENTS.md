# Seminar maintenance

`seminar/` is the canonical workspace for the animated presentation, Beamer handout, and Three.js clips. An archived or open IDE copy of the former monograph deck is historical. Use `seminar/` for edits, builds, and local presentation services.

## Sources and outputs

- `deck/` holds the XeLaTeX Beamer source. `web/` holds the live slide content, styles, builds, player, and server. Keep slide order, media destinations, and presenter-note numbering in sync when either deck changes.
- `film/export_data.R` is the sole exporter of observed figures and labels for Beamer, HTML, and video. It reads the existing R analysis and updates `film/results.tex`, `film/results.json`, `web/slide-data.js`, and the evidence charts. Make empirical changes in R and regenerate the outputs.
- `film/timeline.mjs` owns the English shot and narration cues. `film/stage.mjs` and `film/world.mjs` render those cues. Regenerate a changed clip with its poster and remux narration after rendering.
- Generated media, reading copies, dependencies, and the compiled deck stay in the existing ignored locations. The brand marks and evidence chart PDFs are tracked inputs to the distributed deck.

## Claims and presentation

Use plain professional English on slides and in narration. Keep a single claim, visual or decision in view per build. Put full derivations, caveats, and source details in the presenter notes. Use movement to reveal a mechanism or comparison. Keep the subject and axes stable while its state changes.

Label toy examples and empirical results on-screen. Respect the root research rules for helpfulness, the four auxiliary human labels, the Python/R boundary, and bootstrap reproducibility. Use the same numbers and setup when a toy example runs through a slide, clip, and recap. Confirm model ancestry, the inference runtime, and any new logos against primary sources or the recorded run.

## Save and verify

Use [the seminar skill](.agents/skills/maintain-seminar/SKILL.md) for editing and review. Build the handout with `./build_slides.sh` and run `npm --prefix film run verify` from `seminar/` after changes to order, media, links, or playback. The same port must appear in both the build and presenter. Keep the brief and notes with the canonical deck.

The browser owns inline playback. Keep the explicit play button, direct MP4 link, and Escape behavior. Beamer video links should open the matching browser slide via a local HTTP URI. The HTML base URL and the server routes for `web/` keep the same asset paths usable over HTTP and from disk.
