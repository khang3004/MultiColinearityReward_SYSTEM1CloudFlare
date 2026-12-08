#!/usr/bin/env python3
"""
Mock Dataset Generator (Strictly for Local R Unit-Testing).

Generates a realistic 800-row synthetic dataset matching the exact 23-column
schema of `data/ai_eval_multicollinearity.csv` with strong multicollinearity
(pairwise r ~ 0.85 among rubric dimensions X1..X10), genuine categorical
effects (Task_Domain, Response_Length_Tier), an X4_depth * Task_Domain
interaction, and Clairic Clean vs. Collinear [p10, p50, p90] intervals.

Do NOT use this synthetic CSV for final project conclusions — swap in the real
Colab A100 `data/ai_eval_multicollinearity.csv` before knitting the final report.
"""

from __future__ import annotations

import argparse
from pathlib import Path

import numpy as np
import pandas as pd

DOMAINS = ("General_QA", "Coding", "Math_Reasoning", "Creative_Writing")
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


def generate_mock_dataset(n: int = 800, seed: int = 42) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    # 1. Balanced categorical Task_Domain
    domains = np.tile(DOMAINS, n // len(DOMAINS) + 1)[:n]
    rng.shuffle(domains)

    # 2. Realistic word_count and tertile-based Response_Length_Tier
    domain_wc_shift = {
        "General_QA": 0.0,
        "Coding": 0.25,
        "Math_Reasoning": 0.10,
        "Creative_Writing": 0.35,
    }
    log_wc = np.array([5.0 + domain_wc_shift[d] for d in domains]) + rng.normal(
        0.0, 0.55, size=n
    )
    word_count = np.clip(np.round(np.exp(log_wc)), 25, 1200).astype(int)
    q33, q67 = np.quantile(word_count, [1 / 3, 2 / 3])
    length_tier = np.where(
        word_count <= q33, "Short", np.where(word_count <= q67, "Medium", "Verbose")
    )

    # 3. Collinear rubric predictors X1..X10 (latent quality factor -> r ~ 0.85)
    # Two correlated latent factors (technical accuracy + presentation quality)
    f_global = rng.normal(0.0, 1.0, size=n)
    f_tech = 0.85 * f_global + np.sqrt(1 - 0.85**2) * rng.normal(0.0, 1.0, size=n)
    f_style = 0.82 * f_global + np.sqrt(1 - 0.82**2) * rng.normal(0.0, 1.0, size=n)

    # Factor loadings chosen so pairwise correlations sit around 0.78 - 0.90
    loadings = {
        "X1_correctness": (0.93, 0.00),
        "X2_relevance": (0.86, 0.10),
        "X3_coherence": (0.20, 0.76),
        "X4_depth": (0.72, 0.22),
        "X5_clarity": (0.15, 0.81),
        "X6_instruction_following": (0.82, 0.14),
        "X7_completeness": (0.80, 0.16),
        "X8_conciseness": (0.10, 0.78),
        "X9_formatting": (0.05, 0.80),
        "X10_tone": (0.08, 0.77),
    }

    x_dict: dict[str, np.ndarray] = {}
    for col, (w_t, w_s) in loadings.items():
        signal = w_t * f_tech + w_s * f_style
        signal_std = np.std(signal)
        noise_scale = max(0.28, np.sqrt(max(0.05, 1.0 - signal_std**2)) * 0.75)
        raw = 2.4 + 0.80 * (signal / signal_std) + rng.normal(0.0, noise_scale, size=n)
        x_dict[col] = np.round(np.clip(raw, 0.0, 4.0), 4)

    # 4. Ground-truth Y_true (HelpSteer2 helpfulness scale 0..4)
    # Includes main effects of X, Task_Domain, Response_Length_Tier, and X4_depth * Task_Domain
    domain_effect = np.select(
        [
            domains == "Coding",
            domains == "Math_Reasoning",
            domains == "Creative_Writing",
        ],
        [0.24, -0.18, 0.12],
        default=0.0,
    )
    length_effect = np.select(
        [length_tier == "Medium", length_tier == "Verbose"],
        [0.18, 0.30],
        default=0.0,
    )
    x4_centered = x_dict["X4_depth"] - np.mean(x_dict["X4_depth"])
    interaction_effect = np.where(domains == "Coding", 0.22 * x4_centered, 0.0) + np.where(
        domains == "Math_Reasoning", 0.16 * x4_centered, 0.0
    )

    y_latent = (
        0.15
        + 0.34 * x_dict["X1_correctness"]
        + 0.20 * x_dict["X2_relevance"]
        + 0.10 * x_dict["X3_coherence"]
        + 0.16 * x_dict["X4_depth"]
        + 0.08 * x_dict["X5_clarity"]
        + 0.12 * x_dict["X6_instruction_following"]
        + 0.09 * x_dict["X7_completeness"]
        - 0.04 * x_dict["X8_conciseness"]
        + 0.05 * x_dict["X9_formatting"]
        + 0.04 * x_dict["X10_tone"]
        + domain_effect
        + length_effect
        + interaction_effect
        + rng.normal(0.0, 0.42, size=n)
    )
    y_true = np.round(np.clip(y_latent, 0.0, 4.0), 3)

    # 5. Simulated Clairic-flash 80% intervals (Scenario A: Clean vs Scenario B: Collinear)
    # Clean: reasonably well-calibrated around 80% coverage
    clean_p50 = np.clip(y_latent + rng.normal(0.0, 0.45, size=n), 0.0, 4.0)
    clean_half_w = rng.uniform(0.55, 0.72, size=n)
    clean_p10 = np.round(np.clip(clean_p50 - clean_half_w, 0.0, 4.0), 4)
    clean_p90 = np.round(np.clip(clean_p50 + clean_half_w, 0.0, 4.0), 4)
    clean_p50 = np.round(clean_p50, 4)

    # Collinear: slightly sharper/overconfident intervals under redundant context
    col_p50 = np.clip(y_latent + rng.normal(0.0, 0.48, size=n), 0.0, 4.0)
    col_half_w = rng.uniform(0.38, 0.54, size=n)
    col_p10 = np.round(np.clip(col_p50 - col_half_w, 0.0, 4.0), 4)
    col_p90 = np.round(np.clip(col_p50 + col_half_w, 0.0, 4.0), 4)
    col_p50 = np.round(col_p50, 4)

    df = pd.DataFrame(
        {
            "sample_id": np.arange(1, n + 1),
            "Y_true": y_true,
            "Task_Domain": domains,
            "Response_Length_Tier": length_tier,
            "word_count": word_count,
            **x_dict,
            "clairic_clean_p50": clean_p50,
            "clairic_clean_p10": clean_p10,
            "clairic_clean_p90": clean_p90,
            "clairic_collinear_p50": col_p50,
            "clairic_collinear_p10": col_p10,
            "clairic_collinear_p90": col_p90,
            "clairic_clean_truncated": np.zeros(n, dtype=bool),
            "clairic_collinear_truncated": np.zeros(n, dtype=bool),
        }
    )
    return df


def main() -> None:
    parser = argparse.ArgumentParser(
        description="Generate realistic mock CSV for local R unit testing."
    )
    parser.add_argument("--rows", type=int, default=800, help="Number of rows (default 800).")
    parser.add_argument("--seed", type=int, default=42, help="Random seed (default 42).")
    parser.add_argument(
        "--output",
        type=Path,
        default=Path("data/ai_eval_multicollinearity.csv"),
        help="Output CSV path.",
    )
    args = parser.parse_args()

    df = generate_mock_dataset(n=args.rows, seed=args.seed)
    args.output.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(args.output, index=False)

    corr = df[list(RUBRIC_COLS)].corr().abs()
    np.fill_diagonal(corr.values, 0.0)
    print(f"[Mock CSV] Saved {args.output} ({df.shape[0]} rows x {df.shape[1]} cols)")
    print(f"[Mock CSV] Total NaNs: {int(df.isna().sum().sum())}")
    print(
        f"[Mock CSV] Pairwise |r| among X1..X10: "
        f"mean={corr.values[np.triu_indices(len(RUBRIC_COLS), 1)].mean():.3f}, "
        f"max={corr.values.max():.3f}"
    )


if __name__ == "__main__":
    main()
