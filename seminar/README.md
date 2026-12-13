# Statistical Modeling Seminar — *Same Fit. New Winner.*

> **Live Deck (Cloudflare Workers):** https://seminar.multicolinearitykhangds.workers.dev  
> **Knowledge Graph App:** https://seminar.multicolinearitykhangds.workers.dev/graph/  
> Direct jumps: [Interactive Weight Switch (#2)](https://seminar.multicolinearitykhangds.workers.dev/#slide-2) · [GRPO Flip Video (#4)](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-4) · [Interactive VIF Slider (#10)](https://seminar.multicolinearitykhangds.workers.dev/#slide-10) · [Halo Effect Video (#18)](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-18)

Interactive 26-slide web presenter, XeLaTeX Beamer handout, and Three.js 1080p animation pipeline for **Diagnosing and Remedying Judge-Induced Multicollinearity (Halo Effect) in Linear Rubric Aggregation for GRPO/RLVR Reward Modeling**.

## Quick Start

```sh
cd seminar
./build_slides.sh        # Verify 26-slide parity & compile seminar_deck.pdf
./present.sh             # Start local offline server (127.0.0.1:48765) & open Chrome
./deploy_cloudflare.sh   # Rebuild seminar/dist (<25 MiB/file) & publish to Cloudflare
```

### Auto-Updating the Live Cloudflare Link

Cloudflare serves the static snapshot uploaded from `seminar/dist/` (it does not watch local edits, and `assets/videos/*.mp4` are gitignored). After editing slides or re-rendering videos:

- **One-command manual publish (~15 s):** `cd seminar && ./deploy_cloudflare.sh`
- **Auto-publish on every `git push` touching `seminar/`:**
  ```sh
  cat <<'EOF' > ../.git/hooks/pre-push
  #!/usr/bin/env bash
  if git diff --name-only @{u}..HEAD 2>/dev/null | grep -q '^seminar/'; then
    ./seminar/deploy_cloudflare.sh
  fi
  EOF
  chmod +x ../.git/hooks/pre-push
  ```

- Start with the live deck to run the audience vote, weight switch and VIF demo. The first page of the newly built PDF links to the live presentation.
- You can also [open the HTML directly](web/present.html) in Chrome in this checkout.
- **Arrow keys** advance/rewind builds · **Page Down / Page Up** jump slides · **Home / End** jump to first/last slide.
- Enter a slide number in the dock and press **Enter** or **↵** to jump there. **Full screen** or **F** shows the stage by itself. Press **Esc** or **F** to return to the dock.
- **Click poster or press Space** on a video slide to play inline · **Escape** returns to poster · **Vietnamese audio** toggles the Southern Vietnamese voiceover. The captions and slides are in English. Clips started by a PDF link begin muted.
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
node seminar/film/export-run.mjs

# 2. Render 1080p, 60 fps Three.js clips and posters
cd seminar
npm --prefix film ci
npm --prefix film run render
# On macOS, optional: SEMINAR_H264=h264_videotoolbox SEMINAR_ANGLE=metal npm --prefix film run render
# Generate Vietnamese narration locally and mux it into the MP4s.
python3.12 -m venv /tmp/seminar-voice-env
/tmp/seminar-voice-env/bin/pip install vieneu==3.8.3
SEMINAR_TTS_PYTHON=/tmp/seminar-voice-env/bin/python node film/narrate.mjs

# 3. Compile Beamer PDF & launch presenter
./build_slides.sh                  # Add --previews to also rasterize assets/slides/slide-*.png
./present.sh
```

**Requirements:** R (with `r_analysis/` packages), Node.js, Google Chrome, FFmpeg/ffprobe, XeLaTeX (`CMU Serif`, `Avenir Next`, `IBM Plex Mono` via `SEMINAR_PLEX_DIR` if outside `~/Library/Fonts`), and Poppler (`pdfinfo`, `pdftoppm`).

## Verify the presentation

From `seminar/`, run `./build_slides.sh` and `npm --prefix film run verify`. The smoke check validates the compiled PDF destinations, keyboard and chart interactions, and inline and direct-file playback in Chrome. The [seminar instructions](AGENTS.md) and [maintenance workflow](.agents/skills/maintain-seminar/SKILL.md) cover editing and visual review.

## Design Reference

The [cinematic style guide](CINEMATIC_STYLE_GUIDE.md) connects the four Netflix/Vox and fern references to the seminar’s shot, light, blocking and edit decisions. Building clip 02 also renders the cover from the same score sheets shown in the film.

The [production brief](THREEJS_VIDEO_AND_SLIDE_BRIEF.md) records the Apple Vietnam references, shot observations, and rendering direction. Large visual anchors and the asymmetric recap were informed by Ricky Zhang’s [Apple Summary Slides](https://apple-summary-slides.rickyzhang.me/all). The slide review used [Unslop by Damir Sokolovsky](https://heydamir.design/unslop).

### Audio

Each shot has an English caption and a Vietnamese script in [timeline.mjs](film/timeline.mjs). [VieNeu-TTS v3 Turbo](https://github.com/pnnbao97/VieNeu-TTS) supplies Kim Thanh, a Southern Vietnamese female preset. The first run downloads public model files, then generates speech locally. Rebuild a single clip’s narration by passing its clip number to `film/narrate.mjs`.

### Source images

- NVIDIA published HelpSteer2. Scale AI coordinated human annotations and quality assurance; NVIDIA independently reviewed those ratings. The deck credits both roles with the [dataset card](https://huggingface.co/datasets/nvidia/HelpSteer2) and the [Scale brand mark](https://brand.scale.com/logo).
- Slide 5 shows Alexandr Wang, Scale AI’s founder and former CEO. Scale announced his move to Meta in June 2025. Meta Platforms, Inc. supplied the portrait. [Scale announcement](https://scale.com/blog/scale-ai-announces-next-phase-of-company-evolution) · [Original portrait](https://commons.wikimedia.org/wiki/File:Alexandr_Wang,_Chief_A.I._Officer,_Meta.jpg) · [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/)
- The [official DeepSeek documentation](https://api-docs.deepseek.com/) supplies the logo.
- [DeepSeekMath](https://arxiv.org/abs/2402.03300), its [Figure 4](https://arxiv.org/pdf/2402.03300#page=13), the original [DeepSeek-R1 report](https://arxiv.org/abs/2501.12948v1), and the [HelpSteer2 paper](https://arxiv.org/abs/2406.08673) supply the paper crops. Slides 3 and 5 credit each paper alongside its image or data. Slide 5 opens with the Data Studio capture before showing the distribution and annotation credits. The example is [HelpSteer2 training row 68](https://huggingface.co/datasets/nvidia/HelpSteer2/viewer/default/train?p=0&row=68).
- The author’s [Linear Models with R page](https://julianfaraway.github.io/faraway/LMR/) supplies the third-edition book cover.
- The chart viewer uses the R-exported seminar figures and the original PNGs under [R analysis outputs](../r_analysis/outputs). The live server serves those figures directly from their source directory.

### Run evidence and photographs

Slides 6, 8 and 9 show the recorded Colab environment, the exported CSV preview, and the R bootstrap summary. Slide 8 opens the Python excerpt and Colab evidence on demand. Re-export notebook evidence with `node seminar/film/export-run.mjs` from the repository root. That command reads the saved notebook and publishes only the fields needed by the slides, Beamer handout, and video.

- The infrastructure photograph comes from the [Google Data Centers photo gallery](https://datacenters.google/discover-more/photo-gallery/).
- The SXM4 module photograph comes from the [NVIDIA Ampere white paper, Figure 3](https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/nvidia-ampere-architecture-whitepaper.pdf#page=12).
- The live transport controls and shared selection highlight adapt the principles in [Applying Liquid Glass to custom views](https://developer.apple.com/documentation/SwiftUI/Applying-Liquid-Glass-to-custom-views).
