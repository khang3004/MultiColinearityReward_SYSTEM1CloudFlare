# Seminar maintenance

`seminar/` is the canonical workspace for the animated presentation, Beamer handout, and Three.js clips. An archived or open IDE copy of the former monograph deck is historical. Use `seminar/` for edits, builds, and local presentation services.

## Sources and outputs

- `deck/` holds the XeLaTeX Beamer source. `web/` holds the live slide content, styles, builds, player, and server. Keep slide order, media destinations, and presenter-note numbering in sync when either deck changes.
- `film/export_data.R` is the sole exporter of observed figures and labels for Beamer, HTML, and video. It reads the existing R analysis and updates `film/results.tex`, `film/results.json`, `web/slide-data.js`, and the evidence charts. Make empirical changes in R and regenerate the outputs.
- `film/timeline.mjs` owns shot timing, English captions, and Southern Vietnamese voice cues. `film/stage.mjs` and `film/world.mjs` render those cues. Regenerate a changed clip with its poster and remux narration after rendering.
- Generated media, reading copies, dependencies, and the compiled deck stay in the existing ignored locations. The brand marks and evidence chart PDFs are tracked inputs to the distributed deck.

## Claims and presentation

Use professional English for slides, on-screen labels, and captions. The videos use spoken Vietnamese, with the Southern female preset Kim Thanh. Keep a single claim, visual or decision in view per build. Put full derivations, caveats, and source details in the presenter notes. Use movement to reveal a mechanism or comparison. Keep the subject and axes stable while its state changes.

Label toy examples and empirical results on-screen. Respect the root research rules for helpfulness, the four auxiliary human labels, the Python/R boundary, and bootstrap reproducibility. Use the same numbers and setup when a toy example runs through a slide, clip, and recap. Confirm model ancestry, the inference runtime, and any new logos against primary sources or the recorded run.

## Save and verify

Use [the seminar skill](.agents/skills/maintain-seminar/SKILL.md) for editing and review. Build the handout with `./build_slides.sh` and run `npm --prefix film run verify` from `seminar/` after changes to order, media, links, or playback. The same port must appear in both the build and presenter. Keep the brief and notes with the canonical deck.

The browser owns inline playback. Keep the explicit play button, direct MP4 link, and Escape behavior. Beamer video links should open the matching browser slide via a local HTTP URI. The HTML base URL and the server routes for `web/` keep the same asset paths usable over HTTP and from disk.

## Visual polish and static deployment

- **Icons and visual evidence:** Extract installed app icons via `sips` (e.g., Positron) or convert SVG rasterizations to true RGBA transparency so no opaque white squares appear on dark slides; visually verify on both light and dark frames. Surface authentic project artifacts (HF Data Studio viewer, preprocessed CSV preview, Colab A100 logs, Quarto report preview) inline on the slide that introduces them, and reserve the final literature shelf strictly for published primary papers and textbooks.
- **Liquid Glass scope:** Apply translucent Liquid Glass styling strictly to navigation and interactive controls (dock, play orb, evidence pills, dialog chrome) — never to content blocks or tables — and preserve `prefers-reduced-transparency` fallbacks.
- **Cloudflare static bundle & auto-sync (`./deploy_cloudflare.sh`):** Keep `dist/` and `.cloudflare/` gitignored. Compress any MP4 over 22 MiB (`ffmpeg -crf 24 -movflags +faststart`) to stay safely under Cloudflare's 25 MiB/file limit, preserve `dist/web/` with `<base href="/">`, and verify zero-404/zero-JS errors before deploying via `npx --yes cf@latest deploy ./dist` (`cf >= 1.1.0`; expect 1–3 min TLS provisioning on new subdomains). Because `assets/videos/*.mp4` are gitignored, keep Cloudflare synced on `git push` via the local `.git/hooks/pre-push` hook calling `seminar/deploy_cloudflare.sh` (with `/opt/homebrew/bin` on `PATH` for GUI git clients, local MP4 mtime detection, and `SKIP_CF_DEPLOY=1` escape hatch). Always record the live URL (`https://seminar.multicolinearitykhangds.workers.dev`) in both root `README.md` and `seminar/README.md`. Never name a shell loop variable `path` in `zsh`.
- **Drift-proof GitHub README & adaptive SVG heroes:** Never hand-edit empirical numbers or `?play=1#slide-N` links in root `README.md`; regenerate `README.md` (≤ 120 lines) and Dark/Light `<picture>` hero banners (`assets/previews/hero-{light,dark}.svg`, using `<clipPath>` on plot overlays) via `node seminar/film/build-readme.mjs` (automatically run by `build_static_site.sh`). Keep tracked preview GIFs < 1.2 MB, verify zero raw LaTeX `$...$` inside HTML tags (`<sub>`, `<td>`), and visually inspect both SVG themes in headless Chrome after layout edits.
- **Chapter framing, monograph proofs & KaTeX math:** Organize the deck around Multicollinearity, Dummy Variables, and the 4 RQs via a single-row clickable Chapter Bar (and Cover quick-jump pills). Omit off-topic portraits/stock photos; surface authentic artifacts (Colab run logs, all 3 TikZ diagrams `tikz_01..03`, Faraway 5-band residuals, RQ4 3-metric summary) and concise monograph proofs rendered via **KaTeX** (`[data-katex]`) in `web/` and `amsmath` in `deck/`. Keep XeLaTeX `\newcommand` macro names exported by `film/export_data.R` strictly letters-only (never digits, e.g. `RsqLift`).
- **Video sync & audio preservation:** When slide claims or R charts change, update `film/timeline.mjs` / `film/render.mjs` and re-render affected 1080p60 clips (`SEMINAR_H264=h264_videotoolbox SEMINAR_ANGLE=metal`). If the local TTS venv is absent, extract existing `.m4a` narration tracks before rendering and remux (`-c:v copy -c:a copy -movflags +faststart`) so Vietnamese audio is preserved, then refresh `assets/previews/*.gif`.
- **Full Screen presenter UX:** Keep the 60fps GoodNotes-style crimson laser pointer (`#laser-canvas`) and left-click next / right-click previous navigation in Full Screen Mode without hijacking interactive buttons, sliders, links, dialogs, or `<video>` controls.
