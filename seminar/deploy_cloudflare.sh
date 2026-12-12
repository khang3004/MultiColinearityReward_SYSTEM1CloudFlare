#!/usr/bin/env bash
set -euo pipefail
export PATH="/opt/homebrew/bin:/usr/local/bin:/usr/bin:/bin:$PATH"

cd "$(dirname "$0")"

echo "==> [1/2] Rebuilding seminar/dist from latest UI, PDF, and videos..."
./build_static_site.sh

echo "==> [2/2] Deploying seminar/dist to Cloudflare Workers Static Assets..."
npx --yes cf@latest deploy ./dist

echo ""
echo "Live deck updated: https://seminar.multicolinearitykhangds.workers.dev"
