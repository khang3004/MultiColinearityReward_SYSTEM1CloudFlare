# AGENTS.md — Statistical Modeling Final Project

## Project Objective

**Diagnosing and Remedying Judge-Induced Multicollinearity (Halo Effect) in Linear Rubric Aggregation for GRPO/RLVR Reward Modeling.**

We extract 10 naturally collinear rubric features from unstructured LLM responses on `nvidia/HelpSteer2` (`N = 2000`) using Cloudflare's open-weight System One judge models (`Cloudflare/clef-flash` 9B and optionally `Cloudflare/clef` 27B flagship) on Colab GPU, alongside the 4 auxiliary human labels, then conduct a 4-RQ classical statistical analysis in **R** and **Quarto**.

- **Target ($Y$):** `Y_true` = `helpfulness` ($0..4$) from `nvidia/HelpSteer2` (never fabricate a synthetic composite target).
- **GRPO Motivation:** With a positive denominator, group-relative advantage $A_i = (R_i - \mu_R)/(\sigma_R + \varepsilon)$ preserves within-group reward order. Positive affine transforms preserve that order. They preserve the exact standardized advantages for a nonconstant group when $\varepsilon=0$ or when $\varepsilon$ is multiplied by the same positive scale factor as the rewards. Changes in relative rubric weights can reorder rewards. The project audits fitted weights on fixed responses, and a policy-level reward-hacking claim requires separate evidence.

## Strict Language & Architecture Boundary (NON-NEGOTIABLE)

1. **Python (`python_preprocess/`) is STRICTLY limited to Data Preprocessing & Feature Extraction:**
   - Downloading and stratified-sampling `nvidia/HelpSteer2` from Hugging Face (`--limit 2000` default, `--limit 50` dry-run), preserving `Y_true` (`helpfulness`) and all 4 auxiliary human labels (`human_correctness`, `human_coherence`, `human_complexity`, `human_verbosity`).
   - Running sequential local GPU inference with `Cloudflare/clef-flash` (9B, Stage 1) and optionally `Cloudflare/clef` (27B, Stage 2 via `--run-27b`) in `bfloat16`, checkpointing every 25 rows to `.jsonl`.
   - Exporting a clean, tidy tabular dataset: `data/real_clef_reward.csv` (zero synthetic/random fallbacks).
   - **DO NOT** perform VIF, OLS, Ridge, Lasso, PCR, ANOVA, bootstrap, or hypothesis tests in Python (only basic schema/NA sanity checks).
2. **R (`r_analysis/`) MUST handle 100% of Statistical Modeling, Diagnostics, Visualization, and Reporting:**
   - All regression models, Dummy Variable Trap demonstrations, GVIF, Condition Number, Natural vs. Judge-Induced Halo audits, Partial F-tests, Regularization (`glmnet`), PCR (`pls`) with back-projection & PC1–PC3 loadings, Pairs Bootstrap $\hat{\beta}$ Stability ($R = 1000$), and 9B vs. 27B Scaling Halo analysis MUST be written in clean, reproducible R and rendered via Quarto (`r_analysis/final_report.qmd`).

## Mathematical & Statistical Invariants

- Always set fixed random seeds (`42` in Python, `set.seed(42)` in R) for full reproducibility.
- **Strict Anti-Leakage Guard:** Never include `human_*` columns in the predictor matrix $X$ of any AI Reward Model.
- Never drop individual dummy levels based on single t-test p-values; always test categorical blocks jointly via **Partial F-test** (`anova(reduced, full)`).
- Always report **GVIF^(1/(2\*Df))** via `car::vif()` when categorical variables with $J \ge 3$ levels are present.
- When adding interaction terms between continuous predictors and dummy variables (`X4_depth * Task_Domain`), demonstrate structural multicollinearity first, then fix it via **mean-centering**.
- When running PCR, always back-project PC regression coefficients to the original feature space: $\hat{\gamma}_{std} = \mathbf{A}_{1:l^*}\hat{\alpha}_{1:l^*}$.
- Use 80/20 stratified Train/Test split (on `Task_Domain`) inside R before fitting models and running Pairs Bootstrap ($R = 1000$, identical across RQ3B and RQ4).
- **Faraway Diagnostics & Variance Decomposition:** Include OLS Residual Diagnostics (`Residuals vs. Fitted` + `Normal Q-Q Plot`) and use $\text{Var}(\hat{\beta}_j) = \sigma^2 \cdot \text{VIF}_j / S_{xx,j}$ (checking both $\hat{\sigma}^2$ and predictor spread $S_{xx,j}$) when comparing CI widths across models; pull report prose numbers via inline R expressions.
- **Typography Guard:** Never use Times New Roman in PDF reports — use `CMU Serif` (`cmunrm.otf`) body + bold `Avenir Next` headings + `IBM Plex Mono` code.
- `r_analysis/final_report.qmd` MUST fail fast if `data/real_clef_reward.csv` is missing or flagged `is_mock == TRUE`.

## Execution Workflow

1. Verify a **50-row dry-run** (`--limit 50`) or local mock schema test (`data/mock_clef_reward.csv`) before launching the full 2,000-row Colab A100-80GB / G4-96GB run.
2. Checkpoint extraction results every 25 rows to `.jsonl` with `--resume` so Colab disconnects never lose GPU progress.
3. Keep `data/clef_stage1_n800_s42.jsonl` untouched as backup; export new real data to `data/real_clef_reward.csv`.
4. Render `r_analysis/final_report.qmd` cleanly to HTML & PDF via `quarto render r_analysis/final_report.qmd --to html,pdf`.

## Seminar

Use [seminar/AGENTS.md](seminar/AGENTS.md) for presentation work. The live deck, Beamer sources, and video pipeline are maintained together in `seminar/`.

## Available Agent Skills & Hooks

- `.agents/skills/system-one-colab-extractor/SKILL.md`: Colab A100/G4 sequential inference for `Cloudflare/clef-flash` (9B) + `Cloudflare/clef` (27B).
- `.agents/skills/r-multicollinearity-dummy-lab/SKILL.md`: 4-RQ R statistical modeling, Dummy Bias Audit, Halo Effect Discriminant Validity, 5-Model Remedies, Pairs Bootstrap $\hat{\beta}$ Stability, and 9B vs. 27B Scaling Audit.
- `.agents/hooks.json`: Workspace `PreToolUse` guardrail enforcing the Python/R boundary, `human_*` anti-leakage, and no-Times-New-Roman typography invariant.
