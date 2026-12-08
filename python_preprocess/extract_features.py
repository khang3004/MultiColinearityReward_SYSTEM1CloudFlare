#!/usr/bin/env python3
"""
Colab A100 Feature Extraction Pipeline (Python Preprocessing ONLY).

Extracts collinear rubric features using Cloudflare/clef-flash and
80% prediction intervals ([p10, p50, p90]) using Cloudflare/clairic-flash
on a stratified sample of nvidia/HelpSteer2, exporting:
    data/ai_eval_multicollinearity.csv

Architecture boundary:
    - This script performs ONLY data downloading, stratified sampling,
      sequential GPU inference, checkpointing, and schema sanity checks.
    - All statistical modeling (OLS, VIF/GVIF, Ridge, Lasso, PCR, ANOVA,
      bootstrap PIs, hypothesis tests) is strictly performed in R (r_analysis/).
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

OUTPUT_COLUMNS = [
    "sample_id",
    "Y_true",
    "Task_Domain",
    "Response_Length_Tier",
    "word_count",
    *RUBRIC_COLS,
    "clairic_clean_p50",
    "clairic_clean_p10",
    "clairic_clean_p90",
    "clairic_collinear_p50",
    "clairic_collinear_p10",
    "clairic_collinear_p90",
    "clairic_clean_truncated",
    "clairic_collinear_truncated",
]

SCORE_SCALE_5 = [
    "0: Very poor — major flaws or completely fails this criterion.",
    "1: Poor — noticeable weaknesses and minimal fulfillment.",
    "2: Fair — partially meets the criterion with clear room to improve.",
    "3: Good — solidly meets the criterion with only minor issues.",
    "4: Excellent — thoroughly and accurately satisfies the criterion.",
]

CLEF_QUESTIONS: dict[str, dict[str, Any]] = {
    "Task_Domain": {
        "type": "choice",
        "instructions": "Classify the primary domain of the user's prompt.",
        "criteria": {
            "Coding": "Programming, software engineering, debugging, SQL, scripts, or algorithms.",
            "Math_Reasoning": "Mathematics, arithmetic, proofs, logic puzzles, statistics, or quantitative reasoning.",
            "Creative_Writing": "Stories, poems, essays, roleplay, copywriting, brainstorming creative text.",
            "General_QA": "Factual Q&A, explanations, advice, summarization, or general knowledge.",
        },
    },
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
        "instructions": "Rate how completely the response covers all parts of the user's request.",
        "criteria": SCORE_SCALE_5,
    },
    "X8_conciseness": {
        "type": "score",
        "instructions": "Rate whether the response is well-paced and free of unnecessary fluff or repetition.",
        "criteria": SCORE_SCALE_5,
    },
    "X9_formatting": {
        "type": "score",
        "instructions": "Rate the organization, markdown/list structure, and visual readability of the response.",
        "criteria": SCORE_SCALE_5,
    },
    "X10_tone": {
        "type": "score",
        "instructions": "Rate the helpfulness, professionalism, and appropriateness of the response's tone.",
        "criteria": SCORE_SCALE_5,
    },
}

# ---------------------------------------------------------------------------
# Authentication & Utilities
# ---------------------------------------------------------------------------


def resolve_hf_token() -> str | None:
    """Resolve HF_TOKEN from environment, local .env, or Google Colab userdata."""
    token = os.environ.get("HF_TOKEN") or os.environ.get("HUGGINGFACE_HUB_TOKEN")
    if token:
        return token.strip()

    # Check Google Colab Secrets if running inside Colab
    try:
        from google.colab import userdata  # type: ignore

        secret = userdata.get("HF_TOKEN")
        if secret:
            os.environ["HF_TOKEN"] = secret.strip()
            return secret.strip()
    except Exception:
        pass

    # Fallback: read local .env if present (without printing token)
    env_path = Path(".env")
    if env_path.is_file():
        for line in env_path.read_text(encoding="utf-8").splitlines():
            line = line.strip()
            if not line or line.startswith("#") or "=" not in line:
                continue
            k, v = line.split("=", 1)
            if k.strip() == "HF_TOKEN":
                token = v.strip().strip('"').strip("'")
                if token:
                    os.environ["HF_TOKEN"] = token
                    return token
    return None


def release_cuda_memory() -> None:
    """Force Python GC and clear PyTorch CUDA cache between model stages."""
    gc.collect()
    try:
        import torch

        if torch.cuda.is_available():
            torch.cuda.synchronize()
            torch.cuda.empty_cache()
            torch.cuda.ipc_collect()
    except Exception:
        pass


def load_jsonl_checkpoint(path: Path) -> dict[int, dict[str, Any]]:
    """Read existing JSONL checkpoint keyed by sample_id."""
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
    """Append a batch of records to a JSONL checkpoint file."""
    path.parent.mkdir(parents=True, exist_ok=True)
    with path.open("a", encoding="utf-8") as fh:
        for row in rows:
            fh.write(json.dumps(row, ensure_ascii=False) + "\n")
        fh.flush()


# ---------------------------------------------------------------------------
# Data Loading & Deterministic Stratified Pre-Sampling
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
    """Fast deterministic pre-bucketing so the sampled pool balances all 4 domains.

    Note: The final Task_Domain column in the output CSV is assigned by
    Cloudflare/clef-flash in Stage 1.
    """
    if _CODE_RE.search(prompt):
        return "Coding"
    if _MATH_RE.search(prompt):
        return "Math_Reasoning"
    if _CREATIVE_RE.search(prompt):
        return "Creative_Writing"
    return "General_QA"


def compute_text_stats(text: str) -> dict[str, float]:
    """Compute 3 low-correlation surface text stats for Clairic Scenario A (Clean)."""
    words = text.split()
    word_count = len(words)
    sentences = [s for s in re.split(r"[.!?]+", text) if s.strip()]
    sentence_count = max(1, len(sentences))
    avg_word_len = (
        float(np.mean([len(w) for w in words])) if word_count > 0 else 0.0
    )
    return {
        "word_count": int(word_count),
        "sentence_count": int(sentence_count),
        "avg_word_length": round(avg_word_len, 2),
    }


def load_stratified_helpsteer2(limit: int, seed: int = 42) -> list[dict[str, Any]]:
    """Download nvidia/HelpSteer2 and draw a deterministic stratified sample."""
    from datasets import load_dataset

    print(f"[Data] Loading nvidia/HelpSteer2 (split='train') with seed={seed}...")
    ds = load_dataset("nvidia/HelpSteer2", split="train")

    buckets: dict[str, list[dict[str, Any]]] = {d: [] for d in DOMAINS}
    for idx, row in enumerate(ds):
        prompt = str(row.get("prompt") or "").strip()
        response = str(row.get("response") or "").strip()
        helpfulness = row.get("helpfulness")
        if not prompt or not response or helpfulness is None:
            continue
        bucket = heuristic_domain_bucket(prompt)
        buckets[bucket].append(
            {
                "orig_idx": idx,
                "prompt": prompt,
                "response": response,
                "Y_true": float(helpfulness),
                "pre_bucket": bucket,
            }
        )

    rng = random.Random(seed)
    for d in DOMAINS:
        rng.shuffle(buckets[d])

    # Balanced round-robin allocation across the 4 domain buckets
    per_domain = limit // len(DOMAINS)
    remainder = limit % len(DOMAINS)
    selected: list[dict[str, Any]] = []
    for i, d in enumerate(DOMAINS):
        take = per_domain + (1 if i < remainder else 0)
        selected.extend(buckets[d][:take])

    # Top up if any bucket had fewer rows than requested
    if len(selected) < limit:
        used = {r["orig_idx"] for r in selected}
        pool = [r for d in DOMAINS for r in buckets[d] if r["orig_idx"] not in used]
        rng.shuffle(pool)
        selected.extend(pool[: limit - len(selected)])

    rng.shuffle(selected)

    # Compute surface stats and assign tertile-based Response_Length_Tier
    word_counts = []
    for sample_id, item in enumerate(selected, start=1):
        stats = compute_text_stats(item["response"])
        item["sample_id"] = sample_id
        item["word_count"] = stats["word_count"]
        item["sentence_count"] = stats["sentence_count"]
        item["avg_word_length"] = stats["avg_word_length"]
        word_counts.append(stats["word_count"])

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
        f"(word_count tertile cutoffs: Short <= {q33:.0f}, Medium <= {q67:.0f}, Verbose > {q67:.0f})."
    )
    return selected


# ---------------------------------------------------------------------------
# Stage 1: Cloudflare/clef-flash (Rubric Scoring + Task_Domain Classification)
# ---------------------------------------------------------------------------


def run_stage1_clef(
    samples: list[dict[str, Any]],
    model_id: str,
    checkpoint_path: Path,
    checkpoint_every: int,
    max_length: int,
    resume: bool,
    hf_token: str | None,
) -> dict[int, dict[str, Any]]:
    """Run Cloudflare/clef-flash sequentially to extract Task_Domain and X1..X10."""
    from huggingface_hub import snapshot_download
    from tqdm import tqdm

    existing = load_jsonl_checkpoint(checkpoint_path) if resume else {}
    if not resume and checkpoint_path.is_file():
        checkpoint_path.unlink()

    pending = [s for s in samples if s["sample_id"] not in existing]
    if not pending:
        print(f"[Stage 1: Clef-flash] All {len(samples)} rows loaded from checkpoint.")
        return existing

    print(
        f"[Stage 1: Clef-flash] Downloading/loading {model_id} "
        f"({len(pending)} pending / {len(samples)} total)..."
    )
    t0 = time.perf_counter()
    repo_path = snapshot_download(model_id, token=hf_token)
    if repo_path not in sys.path:
        sys.path.insert(0, repo_path)

    joint_schema_model = importlib.import_module("joint_schema_model")
    model, processor = joint_schema_model.load_release_model(repo_path, device="cuda")

    buffer: list[dict[str, Any]] = []
    try:
        for item in tqdm(pending, desc="Stage 1 (Clef-flash)"):
            request = {
                "model": "clef-flash",
                "state": {
                    "prompt": item["prompt"],
                    "response": item["response"],
                },
                "questions": CLEF_QUESTIONS,
            }
            resp = joint_schema_model.systemone(
                model, processor, request, max_length=max_length
            )
            answers = resp["answers"]

            row_out: dict[str, Any] = {
                "sample_id": item["sample_id"],
                "Task_Domain": str(answers["Task_Domain"]["choice"]),
            }
            for col in RUBRIC_COLS:
                row_out[col] = float(answers[col]["score"])

            existing[item["sample_id"]] = row_out
            buffer.append(row_out)

            if len(buffer) >= checkpoint_every:
                append_jsonl_checkpoint(checkpoint_path, buffer)
                buffer.clear()

        if buffer:
            append_jsonl_checkpoint(checkpoint_path, buffer)
            buffer.clear()
    finally:
        # Strict VRAM rule: completely unload Clef-flash before Stage 2
        del model
        del processor
        if repo_path in sys.path:
            sys.path.remove(repo_path)
        release_cuda_memory()

    elapsed = time.perf_counter() - t0
    print(f"[Stage 1: Clef-flash] Completed {len(pending)} rows in {elapsed:.1f}s.")
    return existing


# ---------------------------------------------------------------------------
# Stage 2: Cloudflare/clairic-flash (Clean vs. Collinear Interval Stress-Test)
# ---------------------------------------------------------------------------


def build_clairic_clean_state(item: dict[str, Any]) -> dict[str, Any]:
    """Scenario A (Clean): raw prompt/response + 3 low-correlation surface stats."""
    return {
        "prompt": item["prompt"],
        "response": item["response"],
        "summary_statistics": {
            "word_count": item["word_count"],
            "sentence_count": item["sentence_count"],
            "avg_word_length": item["avg_word_length"],
        },
    }


def build_clairic_collinear_state(
    item: dict[str, Any], clef_row: dict[str, Any]
) -> dict[str, Any]:
    """Scenario B (Severe Multicollinearity): prompt/response + X1..X10 + 2 redundant linear combos."""
    x_scores = {col: round(float(clef_row[col]), 4) for col in RUBRIC_COLS}
    x_redundant_1 = round(
        0.5 * x_scores["X1_correctness"] + 0.5 * x_scores["X2_relevance"], 4
    )
    x_redundant_2 = round(
        0.6 * x_scores["X3_coherence"] + 0.4 * x_scores["X5_clarity"], 4
    )
    return {
        "prompt": item["prompt"],
        "response": item["response"],
        "rubric_evaluation_scores_0_to_4": {
            **x_scores,
            "X_redundant_1_accuracy_relevance_avg": x_redundant_1,
            "X_redundant_2_coherence_clarity_blend": x_redundant_2,
        },
    }


def run_stage2_clairic(
    samples: list[dict[str, Any]],
    clef_results: dict[int, dict[str, Any]],
    model_id: str,
    checkpoint_path: Path,
    checkpoint_every: int,
    max_length: int,
    resume: bool,
    hf_token: str | None,
) -> dict[int, dict[str, Any]]:
    """Run Cloudflare/clairic-flash for Scenario A (Clean) & Scenario B (Collinear)."""
    from huggingface_hub import snapshot_download
    from tqdm import tqdm

    existing = load_jsonl_checkpoint(checkpoint_path) if resume else {}
    if not resume and checkpoint_path.is_file():
        checkpoint_path.unlink()

    pending = [s for s in samples if s["sample_id"] not in existing]
    if not pending:
        print(f"[Stage 2: Clairic-flash] All {len(samples)} rows loaded from checkpoint.")
        return existing

    print(
        f"[Stage 2: Clairic-flash] Downloading/loading {model_id} "
        f"({len(pending)} pending / {len(samples)} total)..."
    )
    t0 = time.perf_counter()
    repo_path = snapshot_download(model_id, token=hf_token)
    if repo_path not in sys.path:
        sys.path.insert(0, repo_path)

    clairic_model = importlib.import_module("clairic_model")

    # Always patch clairic_runtime.math._matmul from sgl-deep-gemm to native cuBLAS BF16:
    # deep_gemm NVCC JIT fails on L4 (sm_89), A100 (sm_80), and G4 Blackwell (sm_120).
    # Native cuBLAS BF16 works across all NVIDIA architectures with zero JIT overhead.
    import torch

    if torch.cuda.is_available():
        clairic_math = importlib.import_module("clairic_runtime.math")
        cc = torch.cuda.get_device_capability(0)

        def _cublas_matmul(
            a: torch.Tensor, b: torch.Tensor, bias: torch.Tensor | None = None
        ) -> torch.Tensor:
            with torch._C._DisableTorchDispatch():
                out = torch.mm(a, b)
                if bias is not None:
                    out = out + bias
                return out

        clairic_math._matmul = _cublas_matmul
        print(
            f"[Stage 2: Clairic-flash] GPU sm_{cc[0]}{cc[1]} detected -> "
            "patched clairic_runtime.math._matmul from deep_gemm to native cuBLAS BF16.",
            flush=True,
        )

    vram_gb = (
        torch.cuda.get_device_properties(0).total_memory / (1024**3)
        if torch.cuda.is_available()
        else 0.0
    )
    eff_max_len = min(max_length, 8192) if vram_gb < 30 else max_length
    print(
        f"[Stage 2: Clairic-flash] GPU VRAM={vram_gb:.1f}GB -> "
        f"loading with max_length={eff_max_len}, batch_size=1, text_batch_size=1, batch_token_budget=4096",
        flush=True,
    )
    model, processor = clairic_model.load_release_model(
        repo_path,
        device="cuda",
        max_length=eff_max_len,
        batch_size=1,
        text_batch_size=1,
        batch_token_budget=4096,
    )

    estimate_fields = {
        "helpfulness_estimate": {
            "type": "estimate",
            "min": 0,
            "max": 4,
            "instructions": (
                "Estimate the human helpfulness rating (0 = not helpful at all, "
                "4 = maximally helpful) for the assistant's response to the prompt."
            ),
        }
    }

    buffer: list[dict[str, Any]] = []
    try:
        for item in tqdm(pending, desc="Stage 2 (Clairic-flash)"):
            sid = item["sample_id"]
            clef_row = clef_results[sid]

            # Scenario A: Clean context
            resp_clean = clairic_model.systemone(
                model,
                processor,
                {
                    "model": "clairic-flash",
                    "state": build_clairic_clean_state(item),
                    "fields": estimate_fields,
                    "options": {"include_quantiles": True},
                },
            )
            ans_clean = resp_clean["answers"]["helpfulness_estimate"]

            # Scenario B: Severe Multicollinearity context
            resp_col = clairic_model.systemone(
                model,
                processor,
                {
                    "model": "clairic-flash",
                    "state": build_clairic_collinear_state(item, clef_row),
                    "fields": estimate_fields,
                    "options": {"include_quantiles": True},
                },
            )
            ans_col = resp_col["answers"]["helpfulness_estimate"]

            row_out = {
                "sample_id": sid,
                "clairic_clean_p50": float(ans_clean["median"]),
                "clairic_clean_p10": float(ans_clean["p10"]),
                "clairic_clean_p90": float(ans_clean["p90"]),
                "clairic_collinear_p50": float(ans_col["median"]),
                "clairic_collinear_p10": float(ans_col["p10"]),
                "clairic_collinear_p90": float(ans_col["p90"]),
                "clairic_clean_truncated": bool(resp_clean.get("truncated", False)),
                "clairic_collinear_truncated": bool(resp_col.get("truncated", False)),
            }

            existing[sid] = row_out
            buffer.append(row_out)

            if len(buffer) >= checkpoint_every:
                append_jsonl_checkpoint(checkpoint_path, buffer)
                buffer.clear()

        if buffer:
            append_jsonl_checkpoint(checkpoint_path, buffer)
            buffer.clear()
    finally:
        try:
            model.close()
        except Exception:
            pass
        del model
        del processor
        if repo_path in sys.path:
            sys.path.remove(repo_path)
        release_cuda_memory()

    elapsed = time.perf_counter() - t0
    print(f"[Stage 2: Clairic-flash] Completed {len(pending)} rows in {elapsed:.1f}s.")
    return existing


# ---------------------------------------------------------------------------
# Export & Basic Schema Sanity Checks (No Statistical Modeling)
# ---------------------------------------------------------------------------


def export_and_verify(
    samples: list[dict[str, Any]],
    clef_results: dict[int, dict[str, Any]],
    clairic_results: dict[int, dict[str, Any]],
    output_path: Path,
    total_elapsed: float,
) -> None:
    """Merge Stage 1 & Stage 2 outputs, write CSV, and print basic schema checks."""
    rows: list[dict[str, Any]] = []
    for item in samples:
        sid = item["sample_id"]
        c1 = clef_results[sid]
        c2 = clairic_results[sid]
        rows.append(
            {
                "sample_id": sid,
                "Y_true": item["Y_true"],
                "Task_Domain": c1["Task_Domain"],
                "Response_Length_Tier": item["Response_Length_Tier"],
                "word_count": item["word_count"],
                **{col: c1[col] for col in RUBRIC_COLS},
                "clairic_clean_p50": c2["clairic_clean_p50"],
                "clairic_clean_p10": c2["clairic_clean_p10"],
                "clairic_clean_p90": c2["clairic_clean_p90"],
                "clairic_collinear_p50": c2["clairic_collinear_p50"],
                "clairic_collinear_p10": c2["clairic_collinear_p10"],
                "clairic_collinear_p90": c2["clairic_collinear_p90"],
                "clairic_clean_truncated": c2["clairic_clean_truncated"],
                "clairic_collinear_truncated": c2["clairic_collinear_truncated"],
            }
        )

    df = pd.DataFrame(rows)[OUTPUT_COLUMNS]
    output_path.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(output_path, index=False)

    # Basic schema sanity checks only (no VIF/OLS/modeling in Python)
    n_rows = len(df)
    total_nans = int(df.isna().sum().sum())
    corr = df[list(RUBRIC_COLS)].corr().abs()
    np.fill_diagonal(corr.values, 0.0)
    max_abs_r = float(corr.values.max()) if n_rows > 1 else float("nan")
    sec_per_50 = (total_elapsed / max(1, n_rows)) * 50.0

    print("\n" + "=" * 64)
    print("EXPORT & SCHEMA SANITY CHECK")
    print("=" * 64)
    print(f"Output CSV            : {output_path}")
    print(f"Rows x Columns        : {df.shape[0]} x {df.shape[1]}")
    print(f"Total NaNs            : {total_nans}")
    print(f"Task_Domain counts    : {df['Task_Domain'].value_counts().to_dict()}")
    print(f"Length Tier counts    : {df['Response_Length_Tier'].value_counts().to_dict()}")
    print(f"Max pairwise |r| (X)  : {max_abs_r:.4f} (target > 0.75)")
    print(
        f"Truncated (Clean/Col) : "
        f"{int(df['clairic_clean_truncated'].sum())} / {int(df['clairic_collinear_truncated'].sum())}"
    )
    print(f"Runtime per 50 rows   : {sec_per_50:.1f}s (total {total_elapsed:.1f}s)")
    print("=" * 64)

    if total_nans > 0:
        raise ValueError(f"Exported CSV contains {total_nans} NaN values!")


def parse_args() -> argparse.Namespace:
    parser = argparse.ArgumentParser(
        description="Colab A100 Feature Extraction Pipeline (Clef-flash + Clairic-flash)."
    )
    parser.add_argument(
        "--limit",
        type=int,
        default=50,
        help="Number of stratified HelpSteer2 rows to process (50=dry-run, 800=full).",
    )
    parser.add_argument(
        "--resume",
        action="store_true",
        help="Resume from existing .jsonl checkpoints in --checkpoint-dir.",
    )
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/ai_eval_multicollinearity.csv"),
        help="Destination path for exported tidy CSV.",
    )
    parser.add_argument(
        "--checkpoint-dir",
        type=Path,
        default=Path("data/checkpoints"),
        help="Directory for .jsonl checkpoints (every 25 rows).",
    )
    parser.add_argument(
        "--checkpoint-every",
        type=int,
        default=25,
        help="Flush JSONL checkpoint every N rows.",
    )
    parser.add_argument(
        "--seed",
        type=int,
        default=42,
        help="Fixed random seed for reproducible sampling.",
    )
    parser.add_argument(
        "--clef-model",
        type=str,
        default="Cloudflare/clef-flash",
        help="Hugging Face model ID for Stage 1 rubric extraction.",
    )
    parser.add_argument(
        "--clairic-model",
        type=str,
        default="Cloudflare/clairic-flash",
        help="Hugging Face model ID for Stage 2 interval estimation.",
    )
    parser.add_argument(
        "--max-length",
        type=int,
        default=16384,
        help="Maximum sequence length for Clef and Clairic (16384 fits A100-40GB safely).",
    )
    return parser.parse_args()


def main() -> None:
    args = parse_args()
    t_start = time.perf_counter()

    hf_token = resolve_hf_token()
    if not hf_token:
        print(
            "[Warning] HF_TOKEN not found in environment, Colab Secrets, or .env. "
            "Proceeding with anonymous Hugging Face Hub access."
        )

    samples = load_stratified_helpsteer2(limit=args.limit, seed=args.seed)

    # Save sampled metadata for exact reproducibility across --resume runs
    args.checkpoint_dir.mkdir(parents=True, exist_ok=True)
    clef_ckpt = args.checkpoint_dir / f"clef_stage1_n{args.limit}_s{args.seed}.jsonl"
    clairic_ckpt = args.checkpoint_dir / f"clairic_stage2_n{args.limit}_s{args.seed}.jsonl"

    # Stage 1: Clef-flash (loaded alone, then freed from VRAM)
    clef_results = run_stage1_clef(
        samples=samples,
        model_id=args.clef_model,
        checkpoint_path=clef_ckpt,
        checkpoint_every=args.checkpoint_every,
        max_length=args.max_length,
        resume=args.resume,
        hf_token=hf_token,
    )

    # Stage 2: Clairic-flash (loaded alone after Clef-flash is freed)
    clairic_results = run_stage2_clairic(
        samples=samples,
        clef_results=clef_results,
        model_id=args.clairic_model,
        checkpoint_path=clairic_ckpt,
        checkpoint_every=args.checkpoint_every,
        max_length=args.max_length,
        resume=args.resume,
        hf_token=hf_token,
    )

    total_elapsed = time.perf_counter() - t_start
    export_and_verify(
        samples=samples,
        clef_results=clef_results,
        clairic_results=clairic_results,
        output_path=args.output,
        total_elapsed=total_elapsed,
    )


if __name__ == "__main__":
    main()
