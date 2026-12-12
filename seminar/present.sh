#!/usr/bin/env bash
set -euo pipefail
export PATH="$PATH:/opt/homebrew/bin:/usr/bin:/bin"
cd "$(dirname "$0")"
if [[ ! -r web/slide-data.js || ! -r assets/reading/statistical_modeling_report.pdf ]]; then
  echo 'Build the presentation first with ./build_slides.sh.' >&2
  exit 1
fi
origin=$(node web/serve.mjs --url)
ready() { [[ "$(curl --noproxy '*' -fsS --max-time 1 "$origin/health" 2>/dev/null)" == "hcmus-seminar-web" ]]; }
if ! ready; then
  health_log=$(mktemp "${TMPDIR:-/tmp}/seminar-server.XXXXXX")
  nohup node "$PWD/web/serve.mjs" > "$health_log" 2>&1 < /dev/null &
  server_pid=$!
  for try in {1..30}; do
    ready && break
    kill -0 "$server_pid" 2>/dev/null || break
    sleep .1
  done
  if ! ready; then
    cat "$health_log" >&2
    echo "Could not start the local presentation service at $origin." >&2
    exit 1
  fi
fi
url="$origin/present.html"
echo "$url"
if [[ "${1:-}" != "--no-open" ]]; then
  open -a "Google Chrome" "$url" 2>/dev/null || open "$url"
fi
