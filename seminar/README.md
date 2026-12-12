# Statistical Modeling Seminar — *The Fit Stays. The Winner Flips.*

Interactive 26-slide web presenter, XeLaTeX Beamer handout, and Three.js 1080p animation pipeline for **Diagnosing and Remedying Judge-Induced Multicollinearity (Halo Effect) in Linear Rubric Aggregation for GRPO/RLVR Reward Modeling**.

## Quick Start

```sh
cd seminar
./build_slides.sh        # Verify 26-slide parity & compile seminar_deck.pdf
./present.sh             # Start local offline server (127.0.0.1:48765) & open Chrome
```

- Start with the live deck to run the audience vote, weight switch and VIF demo. The first page of the newly built PDF links to the live presentation.
- You can also [open the HTML directly](web/present.html) in Chrome in this checkout.
- **Arrow keys** advance/rewind builds · **Page Down / Page Up** jump slides · **Home / End** jump to first/last slide.
- **Click poster or press Space** on a video slide to play inline · **Escape** returns to poster · **Narration** toggles English voiceover.
- `seminar_deck.pdf` is the static Beamer handout; while `./present.sh` is running, every video poster opens the matching slide in Chrome.
- On slides 2, 3 and 10, switch rubric weights, step through GRPO and the R1 training pipeline, or drag the predictor angle. Click a chart to see its full image.
- Read the [26-slide English presenter notes](presenter_notes.md).

## Architecture

```text
seminar/
├── build_slides.sh       # Verifies web/deck parity & compiles seminar_deck.pdf in /tmp
├── present.sh            # Launches web/serve.mjs on 127.0.0.1:48765 & opens Chrome
├── deck/                 # XeLaTeX Beamer source (seminar_deck.tex, context_frames.tex)
├── web/                  # 26-slide browser presenter (present.html, player.*, slides.js, slide-data.js, serve.mjs)
├── film/                 # R data exporter (export_data.R) + Three.js/Playwright/FFmpeg renderer
└── assets/
    ├── brands/           # Checked-in partner/tool marks (Cloudflare, Clef, TypeSafeAI, DeepSeek, NVIDIA, HF, GCP, Colab, Python, R, Positron, Quarto)
    ├── charts/           # R-exported vector PDFs and web previews
    ├── sources/          # Cited paper crops and Faraway cover
    ├── videos/           # (gitignored) 1920x1080 MP4 clips + 60 s 9:16 teaser
    ├── posters/          # (gitignored) Poster PNG frames for Beamer & web player
    └── reading/          # (gitignored) Local copy of ../r_analysis/final_report.pdf
```

## Video Clips (26-Slide Deck)

| Clip | Slide | Duration | Source File (generated in `assets/videos/`) |
|---|---:|---:|---|
| One weight changes the ranking | 4 | 36 s | `02_grpo_reward_hacking_threejs.mp4` |
| The loss valley flattens | 13 | 32 s | `01_multicollinearity_geometry_threejs.mp4` |
| Judge scores move together | 18 | 44 s | `03_halo_vs_human_threejs.mp4` |
| Three ways to stabilize weights | 21 | 50 s | `04_regularization_geometry_pcr_threejs.mp4` |
| A larger judge, similar collinearity | 23 | 34 s | `05_scaling_paradox_9b_27b_threejs.mp4` |
| 60 s portrait recap | 25 | 60 s | `teaser_reward_ranking_9x16.mp4` |

## Full Reproduction (From Scratch)

Heavy media (`assets/videos/`, `assets/posters/`, `film/node_modules/`, `seminar_deck.pdf`) are gitignored. To regenerate everything from `data/real_clef_reward.csv`:

```sh
# 1. Export verified R aggregates (results.json, results.tex, web/slide-data.js, charts)
Rscript seminar/film/export_data.R

# 2. Render 1080p, 60 fps Three.js clips + posters + English narration
cd seminar
npm --prefix film ci
npm --prefix film run render
# On macOS, optional: SEMINAR_H264=h264_videotoolbox SEMINAR_ANGLE=metal npm --prefix film run render
node film/narrate.mjs              # Optional: muxes local macOS Samantha voiceover

# 3. Compile Beamer PDF & launch presenter
./build_slides.sh                  # Add --previews to also rasterize assets/slides/slide-*.png
./present.sh
```

**Requirements:** R (with `r_analysis/` packages), Node.js, Google Chrome, FFmpeg/ffprobe, XeLaTeX (`CMU Serif`, `Avenir Next`, `IBM Plex Mono` via `SEMINAR_PLEX_DIR` if outside `~/Library/Fonts`), and Poppler (`pdfinfo`, `pdftoppm`).

## Verify the presentation

From `seminar/`, run `./build_slides.sh` and `npm --prefix film run verify`. The smoke check validates the compiled PDF destinations, keyboard and chart interactions, and inline and direct-file playback in Chrome. The [seminar instructions](AGENTS.md) and [maintenance workflow](.agents/skills/maintain-seminar/SKILL.md) cover editing and visual review.

## Design Reference

The [production brief](THREEJS_VIDEO_AND_SLIDE_BRIEF.md) records the Apple Vietnam references, shot observations, and rendering direction. Large visual anchors and the asymmetric recap were informed by Ricky Zhang’s [Apple Summary Slides](https://apple-summary-slides.rickyzhang.me/all). The slide review used [Unslop by Damir Sokolovsky](https://heydamir.design/unslop).

### Source images

- The [official DeepSeek documentation](https://api-docs.deepseek.com/) supplies the logo. The browser displays it in light ink on the dark stage.
- [DeepSeekMath](https://arxiv.org/abs/2402.03300), its [Figure 4](https://arxiv.org/pdf/2402.03300#page=13), [DeepSeek-R1](https://arxiv.org/abs/2501.12948), and the [HelpSteer2 paper](https://arxiv.org/abs/2406.08673) supply the paper crops. The dataset example is [HelpSteer2 training row 68](https://huggingface.co/datasets/nvidia/HelpSteer2/viewer/default/train?p=0&row=68).
- The author’s [Linear Models with R page](https://julianfaraway.github.io/faraway/LMR/) supplies the third-edition book cover.
- The chart viewer uses the R-exported seminar figures and the original PNGs under [R analysis outputs](../r_analysis/outputs). The live server serves those figures directly from their source directory.
