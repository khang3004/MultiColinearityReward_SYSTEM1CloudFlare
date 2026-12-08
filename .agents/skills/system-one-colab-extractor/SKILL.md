---
name: system-one-colab-extractor
description: Build and run the Python Colab A100 preprocessing pipeline using nvidia/HelpSteer2, Cloudflare/clef-flash, and Cloudflare/clairic-flash to produce data/ai_eval_multicollinearity.csv.
---

# System One Colab Extractor Skill

## Target Models & Hardware Constraints

- **Models on Hugging Face:**
  - `Cloudflare/clef-flash` (9B, Qwen3.5-9B backbone + joint schema head, single forward pass).
  - `Cloudflare/clairic-flash` (10B, structured extraction & numerical estimation with quantiles).
  - Optional upgrade if A100-80GB is attached: `Cloudflare/clairic` (27B).
- **Hardware:** Google Colab A100 (40GB or 80GB).
- **VRAM Rule:** NEVER load both models into GPU memory simultaneously on A100-40GB. Run Step 1 (`clef-flash`) to completion, save checkpoint, execute `del model; gc.collect(); torch.cuda.empty_cache()`, then run Step 2 (`clairic-flash`).

## Input Data & Sampling

- Load `nvidia/HelpSteer2` via `datasets.load_dataset("nvidia/HelpSteer2", split="train")`.
- Target variable `Y_true`: `helpfulness` (continuous/ordinal human rating, or weighted composite of human scores if preferred — document clearly).
- Create 2 categorical variables for R Dummy Variable analysis:
  1. `Task_Domain` (4 levels): classify each prompt into `Coding`, `Math_Reasoning`, `Creative_Writing`, or `General_QA` (can be classified cleanly in the same `clef-flash` forward pass!).
  2. `Response_Length_Tier` (3 levels): `Short`, `Medium`, `Verbose` based on tertiles of response word count.
- Stratified sample `N = 800` rows (or `--limit 50` for dry-run) balanced across `Task_Domain`.

## Step 1: Clef-flash Rubric Extraction (Collinear Features)

Inspect the model card / `clef` local Python helper in `Cloudflare/clef-flash` (`trust_remote_code=True`) before writing inference code.
In a single forward pass per row, score 10–12 naturally collinear rubric dimensions (scale 1–5 or 1–10 probability-weighted expected score):
`X1_correctness`, `X2_relevance`, `X3_coherence`, `X4_depth`, `X5_clarity`, `X6_instruction_following`, `X7_completeness`, `X8_conciseness`, `X9_formatting`, `X10_tone`.
Verify that pairwise Pearson correlations among `X1..X10` contain pairs with $|r| > 0.75$.

## Step 2: Clairic-flash Interval Stress-Test

Inspect `clairic_model.py` / request schema in `Cloudflare/clairic-flash` (`trust_remote_code=True`).
Use Clairic's `estimate` field type with explicit numeric bounds (`min=0, max=4` matching HelpSteer2 `helpfulness`) and `quantiles` enabled to retrieve `p10`, `p50`, `p90` (80% interval) under two contexts per row:

- **Scenario A (Clean):** Raw `Prompt` + `Response` + 3 low-correlation summary stats.
- **Scenario B (Severe Multicollinearity):** Raw `Prompt` + `Response` + all 10 Clef rubric scores + 2 redundant linear combinations (`X_redundant_1 = 0.5*X1 + 0.5*X2`, `X_redundant_2 = 0.6*X3 + 0.4*X5`).

## Required Output Schema (`data/ai_eval_multicollinearity.csv`)

Columns:

- `sample_id`, `Y_true`, `Task_Domain`, `Response_Length_Tier`, `word_count`
- `X1_correctness` ... `X10_tone`
- `clairic_clean_p50`, `clairic_clean_p10`, `clairic_clean_p90`
- `clairic_collinear_p50`, `clairic_collinear_p10`, `clairic_collinear_p90`
- `clairic_clean_truncated`, `clairic_collinear_truncated`

## Verification Checklist

- Support CLI flags `--limit 50` (dry-run) and `--resume` (reads existing `.jsonl` checkpoints).
- Authenticate via `os.environ["HF_TOKEN"]` or Colab `userdata.get("HF_TOKEN")`.
- Print summary stats: zero NaNs in required columns, max pairwise correlation $|r|$, and runtime per 50 samples.

## Verified Inference Contracts & L4/A100 VRAM Guardrails

- **`Cloudflare/clef-flash`:** Load via `snapshot_download` + `joint_schema_model.load_release_model(path, device="cuda")` and `systemone(model, processor, request)`. `score` answers return `answers[qid]["score"]`; `choice` answers return `answers[qid]["choice"]`.
- **`Cloudflare/clairic-flash`:** Load via `snapshot_download` + `clairic_model.load_release_model(path, device="cuda", ...)`. With `options={"include_quantiles": True}`, read `median`, `p10`, and `p90` as **top-level keys** on `response["answers"][field]` (`quantiles` is a 99-element percentile list, not a dict). Always call `model.close()` before deleting the model and clearing CUDA cache.
- **L4 (24GB VRAM) Compatibility:** `clairic_runtime/native.py` defaults to `batch_size=8` CUDA decoder graphs, which OOMs on 24GB GPUs. Always pass `batch_size=1, text_batch_size=1, batch_token_budget=4096` and cap `max_length=8192` when GPU VRAM < 30GB.
- **Universal CUDA Matmul Patch (L4 / A100 / H100 / G4 Blackwell):** `clairic_runtime/math.py` calls `sgl-deep-gemm`'s `bf16_gemm_nn`, which fails NVCC JIT compilation on L4 (`sm_89`), A100 (`sm_80`), and G4 Blackwell (`sm_120`). Unconditionally patch `clairic_runtime.math._matmul` on **all** CUDA GPUs to native cuBLAS BF16 (`torch.mm(a, b)` inside `torch._C._DisableTorchDispatch()` to avoid `ReadoutMath` recursion).

## IDE-Connected Colab & Google Drive Workflow (CCU-Safe)

- **Never duplicate Python source via `%%writefile` inside `.ipynb`.** Keep `colab_runner.ipynb` thin (≤ 6 cells) and sync `python_preprocess/extract_features.py` + `.env` (for `HF_TOKEN`) directly to Google Drive via `gdrive` CLI (`python_preprocess/sync_drive.sh push|pull`).
- **Stream logs live:** Inside IDE-connected Colab notebooks, run scripts with `subprocess.Popen([sys.executable, "-u", ...], stdout=subprocess.PIPE, stderr=subprocess.STDOUT)` and print line-by-line with `flush=True` so `tqdm` progress and tracebacks always appear in the cell.
- **Auto-kill session to save CCU:** After verifying the output CSV, call `os.sync()`, sleep 8–10s for Google Drive flush, and call `google.colab.runtime.unassign()` in the final cell (also on error when `KILL_ON_ERROR=True`).
