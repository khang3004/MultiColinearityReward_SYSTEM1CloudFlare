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
         "$dist/assets/reading" \
         "$dist/assets/sources" \
         "$dist/assets/videos" \
         "$dist/r_analysis/outputs" \
         "$dist/r_analysis/tikz"

# 1. Web presenter entrypoints (preserve web/ layout & root-relative base URL)
sed 's|<base href="\.\./">|<base href="/">|' web/present.html > "$dist/index.html"
cp "$dist/index.html" "$dist/present.html"
cp "$dist/index.html" "$dist/web/present.html"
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
if [[ -r assets/reading/statistical_modeling_report.pdf ]]; then
  cp assets/reading/statistical_modeling_report.pdf "$dist/assets/reading/"
elif [[ -r "$repo_root/r_analysis/final_report.pdf" ]]; then
  cp "$repo_root/r_analysis/final_report.pdf" "$dist/assets/reading/statistical_modeling_report.pdf"
fi
cp assets/sources/* "$dist/assets/sources/"

# 3. Copy R analysis figures referenced in interactive lightboxes
cp "$repo_root"/r_analysis/outputs/fig0[1-7]_*.png "$dist/r_analysis/outputs/"
cp "$repo_root"/r_analysis/tikz/tikz_02_dag_halo.png "$repo_root"/r_analysis/tikz/tikz_02_dag_halo.pdf "$dist/r_analysis/tikz/"

# 4. Copy MP4 videos, transcoding any file > 22 MiB so every file fits Cloudflare's 25 MiB limit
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
