#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH:/Library/TeX/texbin:/opt/homebrew/bin"

cd "$(dirname "$0")"
seminar_dir=$PWD
repo_root=$(cd "$seminar_dir/.." && pwd)
make_previews=0
if [[ "${1:-}" == "--previews" ]]; then
  make_previews=1
fi

work=$(mktemp -d "${TMPDIR:-/tmp}/seminar-slides.XXXXXX")
trap 'rm -rf "$work"' EXIT

cmu_file=$(kpsewhich cmunrm.otf)
if [[ -z "$cmu_file" ]]; then
  echo 'XeLaTeX needs CMU Serif (cmunrm.otf).' >&2
  exit 1
fi
plex_dir=${SEMINAR_PLEX_DIR:-"$HOME/Library/Fonts"}
if [[ ! -r "$plex_dir/IBMPlexMono-Regular.otf" ]]; then
  echo 'Set SEMINAR_PLEX_DIR to the directory containing the IBM Plex Mono OTF files.' >&2
  exit 1
fi

origin=$(node web/serve.mjs --url)
printf '\\def\\SeminarCMUPath{%s/}\n\\def\\SeminarPlexPath{%s/}\n\\def\\SeminarURL{%s}\n' \
  "$(dirname "$cmu_file")" "$plex_dir" "$origin" > "$work/font-paths.tex"

mkdir -p assets/reading
if [[ -r "$repo_root/r_analysis/final_report.pdf" ]]; then
  cp "$repo_root/r_analysis/final_report.pdf" assets/reading/statistical_modeling_report.pdf
fi
if [[ ! -r assets/reading/statistical_modeling_report.pdf ]]; then
  echo 'Build the Quarto report before packaging the presentation.' >&2
  exit 1
fi
if [[ ! -r film/results.tex || ! -r web/slide-data.js ]]; then
  echo 'Run Rscript seminar/film/export_data.R first to generate verified results.' >&2
  exit 1
fi
if [[ ! -r film/run-evidence.tex || ! -r assets/sources/colab-run.js ]]; then
  echo 'Run node seminar/film/export-run.mjs to extract the saved Colab evidence.' >&2
  exit 1
fi
if [[ ! -r assets/posters/seminar-cover.png ]]; then
  echo 'Run npm --prefix film run render -- --clip 02 --poster-only to render the cover.' >&2
  exit 1
fi

# Verify slide count and clip-order parity across web/slides.js and deck/seminar_deck.tex.
expected_pages=$(node -e '
const fs = require("node:fs");
global.window = global;
require("./web/slide-data.js");
require("./assets/sources/colab-run.js");
require("./web/slides.js");
const slides = window.seminarSlides;
const webClips = slides
  .map((s, idx) => s.clip ? `${idx + 1}:${s.clip.replace(/^assets\/videos\/|\.mp4$/g, "")}` : null)
  .filter(Boolean);
const tex = fs.readFileSync("./deck/seminar_deck.tex", "utf8");
const texClips = Array.from(tex.matchAll(/\\clipframe\{[^}]*\}\s*\{([^}]+)\}/g), m => m[1]);
if (webClips.length !== texClips.length) {
  console.error(`Clip count mismatch: web=${webClips.length} vs tex=${texClips.length}`);
  process.exit(1);
}
for (let i = 0; i < texClips.length; i++) {
  if (!webClips[i].endsWith(":" + texClips[i])) {
    console.error(`Clip order mismatch at #${i + 1}: web=${webClips[i]} vs tex=${texClips[i]}`);
    process.exit(1);
  }
}
console.log(slides.length);
')

cp deck/seminar_deck.tex deck/context_frames.tex "$work/"
ln -s "$seminar_dir/assets" "$work/assets"
ln -s "$seminar_dir/film" "$work/film"

cd "$work"
for pass in 1 2; do
  if ! xelatex -interaction=nonstopmode -halt-on-error seminar_deck.tex > "pass-$pass.txt"; then
    tail -45 "pass-$pass.txt" >&2
    exit 1
  fi
done

pages=$(pdfinfo seminar_deck.pdf | awk '/^Pages:/ {print $2}')
if [[ "$pages" != "$expected_pages" ]]; then
  echo "Expected $expected_pages slides, XeLaTeX produced $pages." >&2
  exit 1
fi

mv seminar_deck.pdf "$seminar_dir/seminar_deck.pdf"

if [[ "$make_previews" -eq 1 ]]; then
  mkdir previews
  pdftoppm -scale-to-x 1600 -scale-to-y -1 -png "$seminar_dir/seminar_deck.pdf" previews/slide
  mkdir -p "$seminar_dir/assets/slides"
  mv previews/slide-*.png "$seminar_dir/assets/slides/"
  echo "Built $pages slides and PNG previews in $seminar_dir."
else
  echo "Built $pages slides -> $seminar_dir/seminar_deck.pdf (aux kept in /tmp)."
fi
