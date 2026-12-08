#!/usr/bin/env bash
# ==============================================================================
# sync_drive.sh — One-command sync between local Mac and Google Drive
#   Usage:
#     ./python_preprocess/sync_drive.sh push   # Upload extract_features.py & .env to Drive
#     ./python_preprocess/sync_drive.sh pull   # Download real CSV(s) from Drive to data/
# ==============================================================================
set -euo pipefail

DRIVE_ROOT_ID="1lZSiNVWpCUy7LYeHQlUQou_KTyci1GOf"
EXT_FILE_ID="1yN2zlQeuMEnCLd1kfXPdQzAeypqXawBh"
ENV_FILE_ID="1uNrIJlzjjeRoGcQAeSGEyaYkfKfnALmZ"
ACTION="${1:-push}"

if ! command -v gdrive >/dev/null 2>&1; then
  echo "Error: gdrive CLI not found on PATH." >&2
  exit 1
fi

if [[ "$ACTION" == "push" ]]; then
  echo "[sync_drive] Updating python_preprocess/extract_features.py in place ($EXT_FILE_ID)..."
  gdrive mutate update "$EXT_FILE_ID" python_preprocess/extract_features.py

  if [[ -f ".env" && "${2:-}" == "--with-env" ]]; then
    echo "[sync_drive] Updating .env in place ($ENV_FILE_ID)..."
    gdrive mutate update "$ENV_FILE_ID" .env
  fi
  echo "[sync_drive] Push complete!"

elif [[ "$ACTION" == "pull" ]]; then
  DATA_DIR_ID=$(gdrive readonly ls "$DRIVE_ROOT_ID" --json | python3 -c 'import sys,json; items=json.load(sys.stdin); print(next((x["id"] for x in items if x["name"]=="data"), ""))')
  if [[ -z "$DATA_DIR_ID" ]]; then
    echo "No data/ folder found on Drive." >&2
    exit 1
  fi
  mkdir -p data
  gdrive readonly ls "$DATA_DIR_ID" --json | python3 -c '
import sys, json, subprocess
for item in json.load(sys.stdin):
    name = item["name"]
    if name.endswith(".csv"):
        print(f"[sync_drive] Downloading data/{name}...")
        subprocess.run(["gdrive", "readonly", "download", item["id"], "--out", f"data/{name}"], check=True)
'
  echo "[sync_drive] Pull complete!"
else
  echo "Usage: $0 [push|pull]" >&2
  exit 1
fi
