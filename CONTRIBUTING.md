# Contributing

Contributions are welcome! Whether you want to benchmark a new open-weight reward model, add Conformal Prediction post-calibration, or extend the R diagnostics suite, please follow these guidelines.

## Architecture Boundary

- **`python_preprocess/`** — GPU feature extraction, dataset sampling, and Colab/Drive orchestration only.
- **`r_analysis/`** — All statistical modeling, regularization, PCR, bootstrap intervals, hypothesis tests, and R Markdown reporting.

## How to Contribute

1. Fork the repository and create a feature branch:
   ```bash
   git checkout -b feat/conformal-calibration
   ```
2. Keep random seeds fixed (`42` in Python, `set.seed(42)` in R) for full reproducibility.
3. Verify your R changes end-to-end before opening a PR:
   ```bash
   Rscript r_analysis/01_dummy_and_diagnostics.R
   Rscript r_analysis/02_models_and_pcr.R
   Rscript r_analysis/03_interval_calibration.R
   ```
4. Follow [Conventional Commits](https://www.conventionalcommits.org/) (`feat(...)`, `fix(...)`, `docs(...)`, `chore(...)`).
5. Never commit `.env` or API tokens.
