#!/usr/bin/env bash
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/bin:/bin:$PATH"

cd "$(dirname "$0")"
seminar_dir=$PWD
repo_root=$(cd "$seminar_dir/.." && pwd)
dist="$seminar_dir/dist"

# Clean previous staging output safely inside seminar/dist
mkdir -p "$dist"
find "$dist" -mindepth 1 -delete

mkdir -p "$dist/web" \
         "$dist/assets/brands" \
         "$dist/assets/charts" \
         "$dist/assets/posters" \
         "$dist/assets/previews" \
         "$dist/assets/reading" \
         "$dist/assets/sources" \
         "$dist/assets/videos" \
         "$dist/r_analysis/outputs" \
         "$dist/r_analysis/tikz"

# 1. Stage presenter dependencies before writing the entrypoints.
cp web/player.css web/player.js web/slide-data.js "$dist/web/"
# Rewrite repo-relative r_analysis/ path for standalone static hosting
sed 's|\.\./r_analysis/|r_analysis/|g' web/slides.js > "$dist/web/slides.js"

# 2. Beamer PDF & static assets
if [[ -r seminar_deck.pdf ]]; then
  cp seminar_deck.pdf "$dist/seminar_deck.pdf"
fi
cp assets/brands/*.png "$dist/assets/brands/"
cp assets/charts/* "$dist/assets/charts/"
cp assets/posters/*.png "$dist/assets/posters/"
if compgen -G "assets/previews/*.gif" > /dev/null; then
  cp assets/previews/*.gif "$dist/assets/previews/"
fi
if [[ -f "$seminar_dir/film/build-readme.mjs" ]]; then
  node "$seminar_dir/film/build-readme.mjs" > /dev/null
fi
if [[ -r assets/reading/statistical_modeling_report.pdf ]]; then
  cp assets/reading/statistical_modeling_report.pdf "$dist/assets/reading/"
elif [[ -r "$repo_root/r_analysis/final_report.pdf" ]]; then
  cp "$repo_root/r_analysis/final_report.pdf" "$dist/assets/reading/statistical_modeling_report.pdf"
fi
cp assets/sources/* "$dist/assets/sources/"

# Give the stylesheet, scripts, and data one content-derived revision.
# A newly loaded deck then requests its own files even with an older deck in cache.
presenter_assets=(web/player.css web/player.js web/slides.js web/slide-data.js assets/sources/colab-run.js)
revision=$(cd "$dist" && cat "${presenter_assets[@]}" | shasum -a 256 | cut -c 1-16)
entrypoint_rules=(-e 's|<base href="\.\./">|<base href="/">|')
for asset in "${presenter_assets[@]}"; do
  versioned="${asset%.*}.${revision}.${asset##*.}"
  mv "$dist/$asset" "$dist/$versioned"
  entrypoint_rules+=(-e "s|\"${asset}[^\"]*\"|\"${versioned}\"|")
done
sed "${entrypoint_rules[@]}" web/present.html > "$dist/index.html"
cp "$dist/index.html" "$dist/present.html"
cp "$dist/index.html" "$dist/web/present.html"

# 3. Copy R analysis figures referenced in interactive lightboxes
cp "$repo_root"/r_analysis/outputs/fig0[1-7]_*.png "$dist/r_analysis/outputs/"
cp "$repo_root"/r_analysis/tikz/tikz_0[1-3]_*.png "$repo_root"/r_analysis/tikz/tikz_0[1-3]_*.pdf "$dist/r_analysis/tikz/"

# 4. Build & bundle Liquid Glass Halo Lab & Knowledge Graph Explorer at /graph/
if [[ -f "$repo_root/graph_app/export_lab_data.R" ]]; then
  echo "Refreshing verified R lab data (RQ1–RQ4 + HelpSteer2 sample)..."
  Rscript "$repo_root/graph_app/export_lab_data.R"
fi
if [[ -f "$repo_root/graph_app/build_graph.py" ]]; then
  graph_py=""
  if [[ -r "$repo_root/graphify-out/.graphify_python" ]]; then
    graph_py=$(cat "$repo_root/graphify-out/.graphify_python")
  elif [[ -x "$HOME/.local/share/uv/tools/graphifyy/bin/python" ]]; then
    graph_py="$HOME/.local/share/uv/tools/graphifyy/bin/python"
  fi
  if [[ -n "$graph_py" && -x "$graph_py" ]]; then
    echo "Refreshing Knowledge Graph data from core research files..."
    "$graph_py" "$repo_root/graph_app/build_graph.py"
  fi
  mkdir -p "$dist/graph/data"
  cp "$repo_root/graph_app/index.html" "$repo_root/graph_app/styles.css" "$repo_root/graph_app/app.js" "$dist/graph/"
  cp "$repo_root/graph_app/data/graph-data.js" "$repo_root/graph_app/data/lab-data.js" "$dist/graph/data/"
fi

# 5. Copy MP4 videos, transcoding any file > 22 MiB so every file fits Cloudflare's 25 MiB limit
max_bytes=$((22 * 1024 * 1024))
for mp4 in assets/videos/*.mp4; do
  base=$(basename "$mp4")
  size=$(stat -f%z "$mp4")
  if (( size > max_bytes )); then
    echo "Compressing $base ($((size / 1024 / 1024)) MiB -> <22 MiB) for Cloudflare edge..."
    ffmpeg -y -v error -i "$mp4" \
      -c:v libx264 -crf 24 -preset medium -pix_fmt yuv420p \
      -c:a copy -movflags +faststart \
      "$dist/assets/videos/$base"
  else
    cp "$mp4" "$dist/assets/videos/$base"
  fi
done

echo "=== Static bundle ready in $dist ==="
du -sh "$dist"
echo "=== Largest files in $dist ==="
find "$dist" -type f -exec ls -lh {} + | sort -k5 -hr | head -n 10
