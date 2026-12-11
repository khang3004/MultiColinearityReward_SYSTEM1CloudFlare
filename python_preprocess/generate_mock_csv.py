#!/usr/bin/env python3
"""
Mock Dataset Generator (STRICTLY for Local R Syntax / Dry-Run Testing).

Generates a realistic synthetic CSV matching the exact 29-column schema of
`data/real_clef_reward.csv` (HelpSteer2 human labels + Clef 9B + Clef 27B)
plus `is_mock = True` so `r_analysis/final_report.qmd` strictly refuses to
knit with mock data.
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


def generate_mock_dataset(n: int = 200, seed: int = 42, include_27b: bool = True) -> pd.DataFrame:
    rng = np.random.default_rng(seed)

    domains = np.tile(DOMAINS, n // len(DOMAINS) + 1)[:n]
    rng.shuffle(domains)

    domain_wc_shift = {
        "General_QA": 0.0,
        "Coding": 0.25,
        "Math_Reasoning": 0.10,
        "Creative_Writing": 0.35,
    }
    log_wc = np.array([5.0 + domain_wc_shift[d] for d in domains]) + rng.normal(0.0, 0.55, size=n)
    word_count = np.clip(np.round(np.exp(log_wc)), 25, 1200).astype(int)
    q33, q67 = np.quantile(word_count, [1 / 3, 2 / 3])
    length_tier = np.where(
        word_count <= q33, "Short", np.where(word_count <= q67, "Medium", "Verbose")
    )

    # True human latent attributes (moderate natural correlation r ~ 0.45-0.65)
    h_qual = rng.normal(0.0, 1.0, size=n)
    h_style = rng.normal(0.0, 1.0, size=n)

    human_correctness = np.clip(np.round(2.4 + 0.95 * h_qual + rng.normal(0, 0.55, n)), 0, 4)
    human_coherence = np.clip(np.round(2.6 + 0.65 * h_qual + 0.35 * h_style + rng.normal(0, 0.55, n)), 0, 4)
    # Complexity & verbosity are bell-shaped style attributes centered near 2
    human_complexity = np.clip(np.round(2.0 + 0.35 * h_style + rng.normal(0, 0.70, n)), 0, 4)
    human_verbosity = np.clip(np.round(2.0 + 0.50 * (log_wc - np.mean(log_wc)) + rng.normal(0, 0.65, n)), 0, 4)

    # Y_true = helpfulness (0..4, integer-like HelpSteer2 rating)
    y_raw = (
        0.55 * human_correctness
        + 0.30 * human_coherence
        + 0.08 * human_complexity
        - 0.05 * np.abs(human_verbosity - 2.0)
        + rng.normal(0, 0.55, n)
    )
    y_true = np.clip(np.round(y_raw), 0, 4).astype(float)

    # Clef 9B: Judge-induced Halo Effect (strong collinearity r ~ 0.85-0.93)
    halo_9b = 0.85 * h_qual + 0.35 * h_style + rng.normal(0, 0.25, n)
    x9b: dict[str, np.ndarray] = {}
    for idx, col in enumerate(RUBRIC_COLS):
        spec_noise = 0.22 if col != "X8_conciseness" else 0.35
        raw = 2.4 + 0.88 * halo_9b + rng.normal(0, spec_noise, n)
        if col == "X1_correctness":
            raw += 0.20 * (human_correctness - 2.4)
        elif col == "X3_coherence":
            raw += 0.15 * (human_coherence - 2.6)
        elif col == "X4_depth":
            raw += 0.18 * (human_complexity - 2.0)
        elif col == "X8_conciseness":
            raw -= 0.18 * (human_verbosity - 2.0)
        x9b[col] = np.round(np.clip(raw, 0.0, 4.0), 4)

    data: dict[str, object] = {
        "sample_id": np.arange(1, n + 1, dtype=int),
        "Y_true": y_true,
        "human_correctness": human_correctness,
        "human_coherence": human_coherence,
        "human_complexity": human_complexity,
        "human_verbosity": human_verbosity,
        "Task_Domain": domains,
        "Response_Length_Tier": length_tier,
        "word_count": word_count,
        **x9b,
    }

    # Optional Clef 27B: slightly higher discriminant specificity + slightly lower Halo
    if include_27b:
        halo_27b = 0.78 * h_qual + 0.25 * h_style + rng.normal(0, 0.22, n)
        for col in RUBRIC_COLS:
            spec_noise = 0.28 if col != "X8_conciseness" else 0.38
            raw = 2.4 + 0.78 * halo_27b + rng.normal(0, spec_noise, n)
            if col == "X1_correctness":
                raw += 0.35 * (human_correctness - 2.4)
            elif col == "X3_coherence":
                raw += 0.25 * (human_coherence - 2.6)
            elif col == "X4_depth":
                raw += 0.25 * (human_complexity - 2.0)
            elif col == "X8_conciseness":
                raw -= 0.28 * (human_verbosity - 2.0)
            data[f"clef27b_{col}"] = np.round(np.clip(raw, 0.0, 4.0), 4)

    data["is_mock"] = True
    return pd.DataFrame(data)


def main() -> None:
    parser = argparse.ArgumentParser(description="Generate mock CSV strictly for local R testing.")
    parser.add_argument("--n", type=int, default=200)
    parser.add_argument("--seed", type=int, default=42)
    parser.add_argument("--out", type=Path, default=Path("data/mock_clef_reward.csv"))
    parser.add_argument("--no-27b", action="store_true")
    args = parser.parse_args()

    df = generate_mock_dataset(n=args.n, seed=args.seed, include_27b=not args.no_27b)
    args.out.parent.mkdir(parents=True, exist_ok=True)
    df.to_csv(args.out, index=False)
    print(f"[Mock CSV] Wrote {len(df)} rows x {df.shape[1]} cols -> {args.out.resolve()} (is_mock=True)")


if __name__ == "__main__":
    main()
