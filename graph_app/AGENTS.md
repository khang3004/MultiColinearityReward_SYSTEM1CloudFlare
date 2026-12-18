# Halo Lab (`/graph/`) Maintenance

`graph_app/` is the interactive Apple Liquid Glass research studio deployed at `https://seminar.multicolinearitykhangds.workers.dev/graph/`.

## Purpose & Data Provenance
- **Domain-first interactive lab (not an Obsidian file graph):** Keep the app centered on interactive Multicollinearity geometry (`Loss Valley & Ridge`), `GRPO Winner Flip`, `RQ1–RQ4` empirical findings, and real `nvidia/HelpSteer2` response inspection — never a passive codebase file/function node graph.
- **Strict Python/R boundary:** Export all statistical outputs and sampled rows exclusively from R via `Rscript graph_app/export_lab_data.R` → `graph_app/data/lab-data.js`. Never hardcode derived KPI percentages in JS/HTML; compute them from `window.LAB_DATA` and quote dotted R JSON keys (e.g. `row['p.value']`).

## Visual Craft, Math & UX Invariants
- **LaTeX math via KaTeX:** Render every statistical formula with KaTeX (`data-katex="..."`), never raw Unicode math approximations.
- **Seminar-synchronized visual system:** Match `seminar/web/player.css` exactly — **Editorial Paper** default (`#eee8d7` paper, `#f7f3e7` score-sheets with 3px top Cobalt `#2249be` / Brick `#9e4120` accent bars, `#202521` ink, `#afa68e` rules) and **Graphite Theatre** dark mode (`#08090d` canvas, `#141b24` panels, `#a1e3cb` mint, `#f1bc7d` gold), with `#101a20` dark instrument stage for 2D geometry plots.
- **Typography & Liquid Glass scope:** Use `Georgia` (bold display headings & hero numbers with `lining-nums tabular-nums`), `Avenir Next` (UI), and `IBM Plex Mono` (data & footnotes). Apply translucent Liquid Glass strictly to floating navigation chrome (left sidebar rail with pointer glint, mobile bottom bar, and floating sample drawer) with `prefers-reduced-transparency` fallbacks.
- **One focused story per view:** Keep each sidebar view uncluttered (never stack multiple heavy simulators or dense grids onto one screen).
- **Minimal chrome:** Omit `Quarto PDF` buttons from the app chrome — keep only `Live Seminar Deck` (`../`) and the Light/Dark toggle.
- **Light default, laptop density & grounded visuals:** Default strictly to **Editorial Paper (Light)** (`halo_lab_theme_v2`), optimize for 100% laptop viewports (`max-width: 1580px`, `16px` base), pair views with grounded visual strips (`../assets/previews/*.gif` copied by `build_static_site.sh`, real hardware/dataset/paper artifacts with native `<dialog>` lightbox, and brand marks), and wrap `:hover` rules in `@media (hover: hover)` (no hover-scale) to keep `/unslop-anything` at `0` findings.

## Build, Verification & Auto-Sync
- Before committing changes to `graph_app/`, run `/unslop-anything` static detector (`findings: []`) and a Playwright headless Chrome check verifying `0` page errors, `0` HTTP 4xx/5xx responses, and KaTeX rendering (`.katex` count > 0).
- `seminar/build_static_site.sh` automatically runs `export_lab_data.R` and bundles `graph_app/` into `seminar/dist/graph/`; `.git/hooks/pre-push` auto-deploys to Cloudflare on `git push`.
