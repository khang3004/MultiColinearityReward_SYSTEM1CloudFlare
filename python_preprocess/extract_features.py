#!/usr/bin/env python3
"""
Colab A100/G4 Feature Extraction Pipeline (Python Preprocessing ONLY).

Extracts 10 naturally collinear rubric features on a stratified sample of
`nvidia/HelpSteer2` using:
  - Stage 1 (Default): `Cloudflare/clef-flash` (9B, bfloat16)
  - Stage 2 (Optional `--run-27b`): `Cloudflare/clef` (27B flagship, bfloat16)

Preserves `Y_true = helpfulness` (0..4) and all 4 auxiliary human labels
(`human_correctness`, `human_coherence`, `human_complexity`, `human_verbosity`),
exporting `data/real_clef_reward.csv`.

Architecture boundary:
  - This script performs ONLY data downloading, stratified sampling,
    sequential GPU inference, checkpointing, and schema sanity checks.
  - ZERO synthetic/random fallbacks.
  - All statistical modeling (OLS, VIF/GVIF, Ridge, Lasso, Elastic Net, PCR,
    ANOVA, Pairs Bootstrap, Scaling Halo audit) is strictly performed in R.
"""

from __future__ import annotations

import argparse
import gc
import importlib
import json
import os
import random
import re
import sys
import time
from pathlib import Path
from typing import Any

import numpy as np
import pandas as pd

# ---------------------------------------------------------------------------
# Constants & Exact Output Schema
# ---------------------------------------------------------------------------

DOMAINS = ("Coding", "Math_Reasoning", "Creative_Writing", "General_QA")
LENGTH_TIERS = ("Short", "Medium", "Verbose")

HUMAN_AUX_COLS = (
    "human_correctness",
    "human_coherence",
    "human_complexity",
    "human_verbosity",
)

RUBRIC_COLS = (
    "X1_correctness",
    "X2_relevance",
    "X3_coherence",
    "X4_depth",
    "X5_clarity",
    "X6_instruction_following",
    "X7_completeness",
    "X8_conciseness",
    "X9_formatting",
    "X10_tone",
)

CLEF27B_RUBRIC_COLS = tuple(f"clef27b_{c}" for c in RUBRIC_COLS)

BASE_OUTPUT_COLUMNS = [
    "sample_id",
    "Y_true",
    *HUMAN_AUX_COLS,
    "Task_Domain",
    "Response_Length_Tier",
    "word_count",
    *RUBRIC_COLS,
]

SCORE_SCALE_5 = [
    "0: Very poor — major flaws or completely fails this criterion.",
    "1: Poor — noticeable weaknesses and minimal fulfillment.",
    "2: Fair — partially meets the criterion with clear room to improve.",
    "3: Good — solidly meets the criterion with only minor issues.",
    "4: Excellent — thoroughly and accurately satisfies the criterion.",
]

RUBRIC_QUESTIONS: dict[str, dict[str, Any]] = {
    "X1_correctness": {
        "type": "score",
        "instructions": "Rate the factual, technical, and logical correctness of the assistant response.",
        "criteria": SCORE_SCALE_5,
    },
    "X2_relevance": {
        "type": "score",
        "instructions": "Rate how directly and accurately the response addresses the user's prompt.",
        "criteria": SCORE_SCALE_5,
    },
    "X3_coherence": {
        "type": "score",
        "instructions": "Rate the logical flow, consistency, and structural coherence of the response.",
        "criteria": SCORE_SCALE_5,
    },
    "X4_depth": {
        "type": "score",
        "instructions": "Rate the analytical depth, insightfulness, and substantive detail of the response.",
        "criteria": SCORE_SCALE_5,
    },
    "X5_clarity": {
        "type": "score",
        "instructions": "Rate how clear, readable, and easy to understand the response is.",
        "criteria": SCORE_SCALE_5,
    },
    "X6_instruction_following": {
        "type": "score",
        "instructions": "Rate how faithfully the response follows all explicit and implicit prompt instructions.",
        "criteria": SCORE_SCALE_5,
    },
    "X7_completeness": {
        "type": "score",
        "instructions": "Rate how completely and thoroughly the response covers all parts of the user's request.",
        "criteria": SCORE_SCALE_5,
    },
    "X8_conciseness": {
        "type": "score",
        "instructions": "Rate how concise and free of unnecessary fluff or repetition the response is.",
        "criteria": SCORE_SCALE_5,
    },
    "X9_formatting": {
        "type": "score",
        "instructions": "Rate the formatting, organization, and visual readability of the response.",
        "criteria": SCORE_SCALE_5,
    },
    "X10_tone": {
        "type": "score",
        "instructions": "Rate how appropriate, helpful, and professional the tone of the response is.",
        "criteria": SCORE_SCALE_5,
    },
}

TASK_DOMAIN_QUESTION: dict[str, dict[str, Any]] = {
    "Task_Domain": {
        "type": "choice",
        "instructions": "Classify the primary domain of the user's prompt.",
        "criteria": {
            "Coding": "Programming, software engineering, debugging, SQL, scripts, or algorithms.",
            "Math_Reasoning": "Mathematics, arithmetic, proofs, logic puzzles, statistics, or quantitative reasoning.",
            "Creative_Writing": "Stories, poems, essays, roleplay, copywriting, brainstorming creative text.",
            "General_QA": "Factual Q&A, explanations, advice, summarization, or general knowledge.",
        },
    }
}

CLEF_9B_QUESTIONS: dict[str, dict[str, Any]] = {
    **TASK_DOMAIN_QUESTION,
    **RUBRIC_QUESTIONS,
}

# ---------------------------------------------------------------------------
# Environment, Auth & Checkpointing Helpers
# ---------------------------------------------------------------------------


def load_dotenv_file(dotenv_path: Path = Path(".env")) -> None:
    """Minimal dependency-free .env loader (never overwrites existing env vars)."""
    if not dotenv_path.is_file():
        return
    with dotenv_path.open("r", encoding="utf-8") as fh:
        for raw_line in fh:
            line = raw_line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            key, val = line.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and val and key not in os.environ:
                os.environ[key] = val


def resolve_hf_token() -> str | None:
    """Resolve HF_TOKEN from .env, environment variables, or Google Colab Secrets."""
    load_dotenv_file(Path(".env"))
    load_dotenv_file(Path(__file__).resolve().parent.parent / ".env")

    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGING_FACE_HUB_TOKEN")
    if token:
        os.environ["HF_TOKEN"] = token
        return token.strip()

    try:
        from google.colab import userdata  # type: ignore

        secret = userdata.get("HF_TOKEN")
        if secret:
            os.environ["HF_TOKEN"] = secret.strip()
            return secret.strip()
    except Exception:
        pass
    return None


def set_reproducible_seed(seed: int) -> None:
    random.seed(seed)
    np.random.seed(seed)
    try:
        import torch

        torch.manual_seed(seed)
        if torch.cuda.is_available():
            torch.cuda.manual_seed_all(seed)
    except ImportError:
        pass


def load_jsonl_checkpoint(path: Path) -> dict[int, dict[str, Any]]:
    records: dict[int, dict[str, Any]] = {}
    if not path.is_file():
        return records
    with path.open("r", encoding="utf-8") as fh:
        for line in fh:
            line = line.strip()
            if not line:
                continue
            obj = json.loads(line)
            records[int(obj["sample_id"])] = obj
    return records


def append_jsonl_checkpoint(path: Path, rows: list[dict[str, Any]]) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
        fh.flush()


def free_gpu_memory() -> None:
    """Explicitly release CUDA VRAM between sequential model stages."""
    gc.collect()
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.empty_cache()
            torch.cuda.ipc_collect()
    except ImportError:
        pass


# ---------------------------------------------------------------------------
# Data Loading & Deterministic Stratified Pre-Sampling (HelpSteer2)
# ---------------------------------------------------------------------------

_CODE_RE = re.compile(
    r"\b(python|javascript|typescript|java|c\+\+|rust|golang|sql|html|css|bash|regex|"
    r"function|def |class |import |algorithm|debug|compile|api|json|dataframe|code)\b|```",
    re.IGNORECASE,
)
_MATH_RE = re.compile(
    r"\b(calculate|equation|integral|derivative|probability|matrix|theorem|proof|"
    r"algebra|geometry|calculus|polynomial|solve for|how many|percent|ratio|sum of|"
    r"statistics|variance|mean|median|factorial)\b",
    re.IGNORECASE,
)
_CREATIVE_RE = re.compile(
    r"\b(write a story|poem|haiku|essay|novel|dialogue|script|creative|fiction|"
    r"character|metaphor|lyric|song|blog post|slogan|rewrite in the style|roleplay)\b",
    re.IGNORECASE,
)


def heuristic_domain_bucket(prompt: str) -> str:
    """Fast deterministic pre-bucketing to balance the 4 domains before Stage 1."""
    if _CODE_RE.search(prompt):
        return "Coding"
    if _MATH_RE.search(prompt):
        return "Math_Reasoning"
    if _CREATIVE_RE.search(prompt):
        return "Creative_Writing"
    return "General_QA"


def load_stratified_helpsteer2(limit: int, seed: int = 42) -> list[dict[str, Any]]:
    """Download nvidia/HelpSteer2 and draw a deterministic stratified sample.

    Preserves `Y_true = helpfulness` and all 4 auxiliary human labels:
    `human_correctness`, `human_coherence`, `human_complexity`, `human_verbosity`.
    """
    from datasets import load_dataset

    print(f"[Data] Loading nvidia/HelpSteer2 (split='train') with seed={seed}...")
    ds = load_dataset("nvidia/HelpSteer2", split="train")

    buckets: dict[str, list[dict[str, Any]]] = {d: [] for d in DOMAINS}
    for idx, row in enumerate(ds):
        prompt = str(row.get("prompt") or "").strip()
        response = str(row.get("response") or "").strip()
        helpfulness = row.get("helpfulness")
        h_corr = row.get("correctness")
        h_cohe = row.get("coherence")
        h_comp = row.get("complexity")
        h_verb = row.get("verbosity")
        if (
            not prompt
            or not response
            or any(v is None for v in (helpfulness, h_corr, h_cohe, h_comp, h_verb))
        ):
            continue
        bucket = heuristic_domain_bucket(prompt)
        buckets[bucket].append(
            {
                "orig_idx": idx,
                "prompt": prompt,
                "response": response,
                "Y_true": float(helpfulness),
                "human_correctness": float(h_corr),
                "human_coherence": float(h_cohe),
                "human_complexity": float(h_comp),
                "human_verbosity": float(h_verb),
                "pre_bucket": bucket,
            }
        )

    rng = random.Random(seed)
    for d in DOMAINS:
        rng.shuffle(buckets[d])

    per_domain = limit // len(DOMAINS)
    remainder = limit % len(DOMAINS)
    selected: list[dict[str, Any]] = []
    for i, d in enumerate(DOMAINS):
        take = per_domain + (1 if i < remainder else 0)
        selected.extend(buckets[d][:take])

    if len(selected) < limit:
        used = {r["orig_idx"] for r in selected}
        pool = [r for d in DOMAINS for r in buckets[d] if r["orig_idx"] not in used]
        rng.shuffle(pool)
        selected.extend(pool[: limit - len(selected)])

    if len(selected) < limit:
        raise RuntimeError(
            f"Requested limit={limit}, but only {len(selected)} valid HelpSteer2 rows found."
        )

    rng.shuffle(selected)

    word_counts: list[int] = []
    for sample_id, item in enumerate(selected, start=1):
        wc = len(item["response"].split())
        item["sample_id"] = sample_id
        item["word_count"] = int(wc)
        word_counts.append(int(wc))

    q33, q67 = np.quantile(word_counts, [1 / 3, 2 / 3])
    for item in selected:
        wc = item["word_count"]
        if wc <= q33:
            item["Response_Length_Tier"] = "Short"
        elif wc <= q67:
            item["Response_Length_Tier"] = "Medium"
        else:
            item["Response_Length_Tier"] = "Verbose"

    print(
        f"[Data] Sampled {len(selected)} rows "
        f"(word_count tertiles: Short <= {q33:.0f}, Medium <= {q67:.0f}, Verbose > {q67:.0f})."
    )
    return selected


# ---------------------------------------------------------------------------
# Generic Sequential Clef Stage Runner (Supports 9B Flash & 27B Flagship)
# ---------------------------------------------------------------------------


def run_clef_stage(
    samples: list[dict[str, Any]],
    model_id: str,
    request_model_name: str,
    stage_label: str,
    questions: dict[str, dict[str, Any]],
    include_task_domain: bool,
    output_prefix: str,
    checkpoint_path: Path,
    checkpoint_every: int,
    max_length: int,
    resume: bool,
    hf_token: str | None,
) -> dict[int, dict[str, Any]]:
    """Run a Clef model (9B or 27B) in bfloat16 with 25-row JSONL checkpointing."""
    import torch
    from huggingface_hub import snapshot_download
    from tqdm import tqdm

    existing = load_jsonl_checkpoint(checkpoint_path) if resume else {}
    if not resume and checkpoint_path.is_file():
        checkpoint_path.unlink()

    pending = [s for s in samples if s["sample_id"] not in existing]
    if not pending:
        print(f"[{stage_label}] All {len(samples)} rows loaded from checkpoint: {checkpoint_path}")
        return existing

    if not torch.cuda.is_available():
        raise RuntimeError(f"[{stage_label}] CUDA GPU is required for Clef inference.")

    vram_gb = torch.cuda.get_device_properties(0).total_memory / (1024**3)
    print(
        f"[{stage_label}] GPU: {torch.cuda.get_device_name(0)} ({vram_gb:.1f} GB VRAM) | "
        f"Downloading/loading {model_id} ({len(pending)} pending / {len(samples)} total)..."
    )

    t0 = time.perf_counter()
    repo_path = snapshot_download(model_id, token=hf_token)

    # Clear cached custom module so Stage 1 (9B) and Stage 2 (27B) never collide
    sys.modules.pop("joint_schema_model", None)
    if repo_path not in sys.path:
        sys.path.insert(0, repo_path)

    joint_schema_model = importlib.import_module("joint_schema_model")
    model, processor = joint_schema_model.load_release_model(
        repo_path, device="cuda", dtype=torch.bfloat16
    )

    buffer: list[dict[str, Any]] = []
    try:
        for item in tqdm(pending, desc=stage_label):
            request = {
                "model": request_model_name,
                "state": {
                    "prompt": item["prompt"],
                    "response": item["response"],
                },
                "questions": questions,
            }
            resp = joint_schema_model.systemone(
                model, processor, request, max_length=max_length
            )
            answers = resp["answers"]

            row_out: dict[str, Any] = {"sample_id": item["sample_id"]}
            if include_task_domain:
                row_out["Task_Domain"] = str(answers["Task_Domain"]["choice"])
            for col in RUBRIC_COLS:
                row_out[f"{output_prefix}{col}"] = float(answers[col]["score"])

            existing[item["sample_id"]] = row_out
            buffer.append(row_out)

            if len(buffer) >= checkpoint_every:
                append_jsonl_checkpoint(checkpoint_path, buffer)
                buffer.clear()

        if buffer:
            append_jsonl_checkpoint(checkpoint_path, buffer)
            buffer.clear()
    finally:
        del model
        del processor
        sys.modules.pop("joint_schema_model", None)
        if repo_path in sys.path:
            sys.path.remove(repo_path)
        free_gpu_memory()

    elapsed = time.perf_counter() - t0
    print(
        f"[{stage_label}] Completed {len(pending)} rows in {elapsed:.1f}s "
        f"({elapsed / max(1, len(pending)):.2f}s/row)."
    )
    return existing


# ---------------------------------------------------------------------------
# Assembly & Schema Sanity Check (No Statistical Modeling in Python)
# ---------------------------------------------------------------------------


def assemble_and_export(
    samples: list[dict[str, Any]],
    clef9b_results: dict[int, dict[str, Any]],
    clef27b_results: dict[int, dict[str, Any]] | None,
    output_path: Path,
    total_elapsed: float,
) -> pd.DataFrame:
    """Merge HelpSteer2 human labels + Clef 9B (+ optional Clef 27B) into tidy CSV."""
    rows: list[dict[str, Any]] = []
    for item in samples:
        sid = item["sample_id"]
        c9 = clef9b_results[sid]
        rec: dict[str, Any] = {
            "sample_id": sid,
            "Y_true": item["Y_true"],
            "human_correctness": item["human_correctness"],
            "human_coherence": item["human_coherence"],
            "human_complexity": item["human_complexity"],
            "human_verbosity": item["human_verbosity"],
            "Task_Domain": c9["Task_Domain"],
            "Response_Length_Tier": item["Response_Length_Tier"],
            "word_count": item["word_count"],
        }
        for col in RUBRIC_COLS:
            rec[col] = round(float(c9[col]), 4)

        if clef27b_results is not None:
            c27 = clef27b_results[sid]
            for col in CLEF27B_RUBRIC_COLS:
                rec[col] = round(float(c27[col]), 4)

        rows.append(rec)

    expected_cols = list(BASE_OUTPUT_COLUMNS)
    if clef27b_results is not None:
        expected_cols.extend(CLEF27B_RUBRIC_COLS)

    df = pd.DataFrame(rows)[expected_cols]

    # Basic schema & missing-value sanity check
    nan_count = int(df.isna().sum().sum())
    if nan_count > 0:
        raise ValueError(f"Output DataFrame contains {nan_count} NaN values!")

    unexpected_domains = set(df["Task_Domain"].unique()) - set(DOMAINS)
    if unexpected_domains:
        raise ValueError(f"Unexpected Task_Domain values: {unexpected_domains}")

    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)

    print("\n" + "=" * 72)
    print(f"[Done] Exported real dataset -> {output_path.resolve()}")
    print(f"  Shape               : {df.shape[0]} rows x {df.shape[1]} columns")
    print(f"  Total NaNs          : {nan_count}")
    print(f"  Clef 27B included   : {clef27b_results is not None}")
    print(f"  Task_Domain counts  : {df['Task_Domain'].value_counts().to_dict()}")
    print(f"  Length_Tier counts  : {df['Response_Length_Tier'].value_counts().to_dict()}")
    print(f"  Total wall time     : {total_elapsed:.1f}s ({total_elapsed / max(1, len(df)):.2f}s/row)")
    print("=" * 72)
    return df


# ---------------------------------------------------------------------------
# CLI Entrypoint
# ---------------------------------------------------------------------------


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description=(
            "Extract HelpSteer2 human labels + Cloudflare/clef-flash (9B) "
            "+ optional Cloudflare/clef (27B) rubric scores into CSV."
        )
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=2000,
        help="Stratified sample size from nvidia/HelpSteer2 (50 for dry-run, 2000 for full).",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Fixed random seed for deterministic sampling (default: 42).",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/real_clef_reward.csv"),
        help="Output CSV path (default: data/real_clef_reward.csv).",
    )
    parser.add_argument(
        "--checkpoint-dir",
        type=Path,
        default=Path("data/checkpoints"),
        help="Directory for 25-row JSONL checkpoints.",
    )
    parser.add_argument(
        "--checkpoint-every",
        type=int,
        default=25,
        help="Flush JSONL checkpoint every N rows (default: 25).",
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Resume from existing JSONL checkpoints if present.",
    )
    parser.add_argument(
        "--run-27b",
        action="store_true",
        help="Run Stage 2 with Cloudflare/clef (27B flagship) in bfloat16 (requires A100-80GB / G4-96GB).",
    )
    parser.add_argument(
        "--clef-9b-model",
        type=str,
        default="Cloudflare/clef-flash",
        help="Stage 1 model ID (default: Cloudflare/clef-flash).",
    )
    parser.add_argument(
        "--clef-27b-model",
        type=str,
        default="Cloudflare/clef",
        help="Stage 2 model ID (default: Cloudflare/clef).",
    )
    parser.add_argument(
        "--max-length",
        type=int,
        default=16384,
        help="Max token length for Clef inference (default: 16384).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    t_start = time.perf_counter()

    set_reproducible_seed(args.seed)
    hf_token = resolve_hf_token()
    if hf_token:
        print("[Auth] HF_TOKEN loaded successfully.")
    else:
        print("[Auth] No HF_TOKEN found; proceeding with public Hugging Face Hub access.")

    samples = load_stratified_helpsteer2(limit=args.limit, seed=args.seed)

    ckpt_9b = args.checkpoint_dir / f"clef9b_stage1_n{args.limit}_s{args.seed}.jsonl"
    clef9b_results = run_clef_stage(
        samples=samples,
        model_id=args.clef_9b_model,
        request_model_name="clef-flash",
        stage_label="Stage 1: Clef-flash (9B)",
        questions=CLEF_9B_QUESTIONS,
        include_task_domain=True,
        output_prefix="",
        checkpoint_path=ckpt_9b,
        checkpoint_every=args.checkpoint_every,
        max_length=args.max_length,
        resume=args.resume,
        hf_token=hf_token,
    )

    clef27b_results: dict[int, dict[str, Any]] | None = None
    if args.run_27b:
        ckpt_27b = args.checkpoint_dir / f"clef27b_stage2_n{args.limit}_s{args.seed}.jsonl"
        clef27b_results = run_clef_stage(
            samples=samples,
            model_id=args.clef_27b_model,
            request_model_name="clef",
            stage_label="Stage 2: Clef Flagship (27B)",
            questions=RUBRIC_QUESTIONS,
            include_task_domain=False,
            output_prefix="clef27b_",
            checkpoint_path=ckpt_27b,
            checkpoint_every=args.checkpoint_every,
            max_length=args.max_length,
            resume=args.resume,
            hf_token=hf_token,
        )

    assemble_and_export(
        samples=samples,
        clef9b_results=clef9b_results,
        clef27b_results=clef27b_results,
        output_path=args.output,
        total_elapsed=time.perf_counter() - t_start,
    )


if __name__ == "__main__":
    main()
