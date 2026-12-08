# AGENTS.md — Statistical Modeling Final Project

## Project Objective

Investigate **Multicollinearity**, **Dummy Variables**, and **Prediction Interval Calibration** in AI Evaluation / Reward Modeling.
We extract collinear rubric features from unstructured LLM responses using Cloudflare's open-weight System One models (`Cloudflare/clef-flash` and `Cloudflare/clairic-flash`) on Colab GPU, then conduct a rigorous classical statistical analysis in **R**.

## Strict Language & Architecture Boundary (NON-NEGOTIABLE)

1. **Python (`python_preprocess/`) is STRICTLY limited to Data Preprocessing & Feature Extraction:**
   - Downloading and stratified-sampling `nvidia/HelpSteer2` from Hugging Face.
   - Running local GPU inference with `Cloudflare/clef-flash` (rubric scoring) and `Cloudflare/clairic-flash` (numerical estimation + `[p10, p90]` quantiles under Clean vs. Collinear scenarios).
   - Exporting a clean, tidy tabular dataset: `data/ai_eval_multicollinearity.csv`.
   - **DO NOT** perform VIF, OLS, Ridge, Lasso, PCR, ANOVA, or hypothesis tests in Python (except basic sanity checks on missing values/schema).
2. **R (`r_analysis/`) MUST handle 100% of Statistical Modeling, Diagnostics, Visualization, and Reporting:**
   - All regression models, Dummy Variable Trap demonstrations, GVIF, Condition Number, Partial F-tests, Regularization (`glmnet`), PCR (`pls`) with coefficient back-projection, Bootstrap CIs (`boot`), and Binomial/Chi-square coverage tests MUST be written in clean, reproducible R and compiled via R Markdown (`r_analysis/final_report.Rmd`).

## Mathematical & Statistical Invariants

- Always set fixed random seeds (`42` in Python, `set.seed(42)` in R) for full reproducibility.
- Never drop individual dummy levels based on single t-test p-values; always test categorical blocks jointly via **Partial F-test** (`anova(reduced, full)`).
- Always report **GVIF^(1/(2\*Df))** via `car::vif()` when categorical variables with $J \ge 3$ levels are present.
- When adding interaction terms between continuous predictors and dummy variables, demonstrate structural multicollinearity first, then fix it via **mean-centering** the continuous variable.
- When running PCR, always back-project PC regression coefficients to the original standardized/unstandardized feature space: $\hat{\gamma}_{1:k} = \mathbf{A}_{1:l}\hat{\alpha}_{1:l}$.
- Use 80/20 stratified Train/Test split (on `Task_Domain`) inside R before fitting regularized models and evaluating interval coverage.

## Execution Workflow

1. Always build and verify a **50-row dry-run** (`--limit 50`) in Python first before running the full 800-row extraction.
2. Checkpoint extraction results every 25 rows to `.jsonl` so Colab disconnects never lose GPU progress.
3. Verify `data/ai_eval_multicollinearity.csv` schema before writing R scripts.
4. Ensure `r_analysis/final_report.Rmd` knits cleanly to HTML/PDF with zero warnings/errors.

## Available Agent Skills

Load the relevant skill before working in its domain:

- `.agents/skills/system-one-colab-extractor/SKILL.md`: Colab A100 inference for Clef-flash & Clairic-flash.
- `.agents/skills/r-multicollinearity-dummy-lab/SKILL.md`: R statistical modeling, Dummy Variables, GVIF, OLS/Ridge/Lasso/ElasticNet/PCR.
- `.agents/skills/r-interval-calibration-audit/SKILL.md`: OLS analytical PI, Ridge/PCR Bootstrap PI, Clairic `[p10, p90]` calibration audit.
