# Halo Lab (`/graph/`) Maintenance

`graph_app/` is the interactive Apple Liquid Glass research studio deployed at `https://seminar.multicolinearitykhangds.workers.dev/graph/`.

## Purpose & Data Provenance
- **Domain-first interactive lab (not an Obsidian file graph):** Keep the app centered on interactive Multicollinearity geometry (`Loss Valley & Ridge`), `GRPO Winner Flip`, `RQ1–RQ4` empirical findings, and real `nvidia/HelpSteer2` response inspection — never a passive codebase file/function node graph.
- **Strict Python/R boundary:** Export all statistical outputs and sampled rows exclusively from R via `Rscript graph_app/export_lab_data.R` → `graph_app/data/lab-data.js`. Never hardcode derived KPI percentages in JS/HTML; compute them from `window.LAB_DATA` and quote dotted R JSON keys (e.g. `row['p.value']`).

## Visual Craft, Math & UX Invariants
- **LaTeX math via KaTeX:** Render every statistical formula with KaTeX (`data-katex="..."`), never raw Unicode math approximations.
- **Editorial typography & Liquid Glass scope:** Use `Instrument Serif` (display headings), `Plus Jakarta Sans` (UI), and `JetBrains Mono` (`tabular-nums`). Apply translucent Apple Liquid Glass strictly to floating navigation chrome (Apple Music/Podcasts-style left sidebar rail on desktop, floating bottom bar on mobile, and floating detail drawers) with `prefers-reduced-transparency` fallbacks.
- **One focused story per view:** Keep each sidebar view uncluttered (never stack multiple heavy simulators or dense grids onto one screen).
- **Minimal chrome:** Omit `Quarto PDF` buttons from the app chrome — keep only `Live Seminar Deck` (`../`) and the Light/Dark toggle.

## Build, Verification & Auto-Sync
- Before committing changes to `graph_app/`, run `/unslop-anything` static detector (`findings: []`) and a Playwright headless Chrome check verifying `0` page errors, `0` HTTP 4xx/5xx responses, and KaTeX rendering (`.katex` count > 0).
- `seminar/build_static_site.sh` automatically runs `export_lab_data.R` and bundles `graph_app/` into `seminar/dist/graph/`; `.git/hooks/pre-push` auto-deploys to Cloudflare on `git push`.
