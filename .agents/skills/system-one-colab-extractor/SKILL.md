---
name: system-one-colab-extractor
description: Build and run the Python Colab A100/G4 preprocessing pipeline using nvidia/HelpSteer2, Cloudflare/clef-flash (9B), and optional Cloudflare/clef (27B) to produce data/real_clef_reward.csv.
---

# System One Colab Extractor Skill (Clef 9B + 27B)

## Target Models & Hardware Constraints

- **Models on Hugging Face:**
  - Stage 1 (Default): `Cloudflare/clef-flash` (9B, Qwen3.5-9B backbone + joint schema head, `bfloat16`, single forward pass).
  - Stage 2 (Optional `--run-27b` for A100-80GB / G4-96GB): `Cloudflare/clef` (27B flagship, `bfloat16`, exact same `joint_schema_model.py` interface).
- **VRAM Rule:** NEVER load 9B and 27B simultaneously. Finish Stage 1 -> save `.jsonl` checkpoint -> `del model; del processor; gc.collect(); torch.cuda.empty_cache()` -> run Stage 2 (`--run-27b`).

## Input Data & Sampling

- Load `nvidia/HelpSteer2` via `datasets.load_dataset("nvidia/HelpSteer2", split="train")`.
- Preserve `Y_true = helpfulness` (0..4) AND all 4 auxiliary human labels: `human_correctness`, `human_coherence`, `human_complexity`, `human_verbosity`. Fail fast on missing labels; ZERO synthetic/random fallbacks.
- Stratified sample `N = 2000` default (`--limit 50` for dry-run, `seed = 42`) balanced across heuristic pre-buckets of `Task_Domain` (`General_QA`, `Coding`, `Math_Reasoning`, `Creative_Writing`), plus `word_count` and tertile `Response_Length_Tier` (`Short`, `Medium`, `Verbose`).

## Required Output Schema (`data/real_clef_reward.csv`)

- Base (19 columns): `sample_id`, `Y_true`, `human_correctness`, `human_coherence`, `human_complexity`, `human_verbosity`, `Task_Domain`, `Response_Length_Tier`, `word_count`, `X1_correctness` .. `X10_tone`.
- Optional Stage 2 (+10 columns when `--run-27b` is set): `clef27b_X1_correctness` .. `clef27b_X10_tone` on the exact same `sample_id`s.

## Verified Inference Contract & IDE Colab Workflow

- Both `Cloudflare/clef-flash` and `Cloudflare/clef` load via `snapshot_download` + `joint_schema_model.load_release_model(path, device="cuda", dtype=torch.bfloat16)` and `systemone(model, processor, request, max_length=...)`.
- Keep `colab_runner.ipynb` thin (≤ 5 code cells), synced via `./python_preprocess/sync_drive.sh push|pull`, stream logs with `subprocess.Popen([sys.executable, "-u", ...])`, flush Drive (`os.sync()`), and call `google.colab.runtime.unassign()` to save CCUs.
- **No `requirements.txt` in HF Clef repos:** `Cloudflare/clef-flash` (9B dense), `Cloudflare/clef` (27B dense), and `Cloudflare/clef-omni` (30B-A3B MoE) do NOT ship a `requirements.txt` file (curling it returns HTTP 404). Install dependencies directly in Colab: `pip install -q "transformers>=5.3.0" safetensors huggingface_hub datasets pandas tqdm pillow`.
- **Sequential Multi-Clef Module Isolation:** When loading two Clef repos in the same Python process (Stage 1 `clef-flash` -> Stage 2 `clef`), always run `sys.modules.pop("joint_schema_model", None)` and remove the Stage 1 repo from `sys.path` before importing Stage 2 so the 27B module is loaded cleanly.
- **Model Family Note:** Use `Cloudflare/clef` (27B dense) for apples-to-apples dense capacity scaling vs. `Cloudflare/clef-flash` (9B dense); `Cloudflare/clef-omni` is a 30B-A3B MoE (3B active) multimodal variant selectable via `--clef-27b-model Cloudflare/clef-omni`.
- **Zero-CCU Local CSV Assembly from Checkpoints:** If Stage 1 (`clef9b_stage1_n{N}_s42.jsonl`) finished on Drive before a Stage 2 OOM/disconnect, pull the `.jsonl` checkpoint and run `extract_features.py --resume` locally on CPU (0 GPU, 0 CCU). When using `uv run`, pin `--with "datasets==3.6.0" --with "huggingface-hub<1.0" --with "pandas>=2.2.2" --with "numpy>=2.0" --with tqdm` to avoid `pyarrow` NumPy 1.x mismatch and `huggingface-hub` 2.x `httpx2` decompression errors.
- **Clef-27B Quantization on A100-40GB / L4-24GB:** `joint_schema_model.load_release_model()` forwards `**from_pretrained_kwargs` directly to `Qwen3_5ForConditionalGeneration.from_pretrained(...)` while keeping `JointSchemaHead` in `bfloat16`, enabling 8-bit (`A100-40GB`, ~28 GB VRAM) or 4-bit NF4 (`L4-24GB`, ~16 GB VRAM) `BitsAndBytesConfig` without modifying upstream model code.
- **macOS Local Google Drive Fallback on `gdrive` Quota 403:** If `./python_preprocess/sync_drive.sh pull` fails with `googleapi: Error 403: RATE_LIMIT_EXCEEDED` on shared API quota, copy directly from the local Google Drive for Desktop mount (`~/Library/CloudStorage/GoogleDrive-*/My Drive/Multi_Colinearity/data/...`) at zero API quota. Keep `colab_runner.ipynb` in clean English with cleared outputs and Cell 5 `runtime.unassign()` uncommented.
