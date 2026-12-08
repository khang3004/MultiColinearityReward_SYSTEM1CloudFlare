---
name: r-interval-calibration-audit
description: Compare 80% prediction interval calibration and width across OLS, Bootstrapped Ridge/PCR, and Clairic-flash (Clean vs. Collinear scenarios) using formal hypothesis tests in R.
---

# R Interval Calibration Audit Skill

## Objective

Test whether Cloudflare's System One model (`Clairic-flash`) suffers from overconfidence or interval degradation when injected with severely collinear context features, benchmarked against classical OLS and Bootstrapped Regularized/PCR intervals at the **80% nominal level** (`alpha = 0.20`).

## Interval Construction (Evaluated on Held-Out Test Set)

1. **OLS Analytical 80% Prediction Interval:**
   `predict(mod_ols, newdata = test_df, interval = "prediction", level = 0.80)`
2. **Ridge & PCR 80% Prediction Intervals (Non-parametric Residual/Pairs Bootstrap):**
   Use the `boot` package (`R = 1000` resamples, `set.seed(42)`). Account for both parameter estimation variance and residual error variance $\hat{\epsilon}^*$ so intervals are true **Prediction Intervals** (not just Confidence Intervals for $E[Y|X]$).
3. **Clairic-flash 80% Intervals:**
   Directly read `[clairic_clean_p10, clairic_clean_p90]` (Scenario A) and `[clairic_collinear_p10, clairic_collinear_p90]` (Scenario B) on the exact same Test Set rows.

## Evaluation Metrics & Formal Hypothesis Tests

For each method, compute on `test_df`:

1. **Point Accuracy:** Test RMSE & MAE (using `p50` for Clairic).
2. **Empirical Coverage Rate (ECR):** $\frac{1}{n_{\text{test}}} \sum_{i=1}^{n_{\text{test}}} \mathbb{I}(y_i \in [L_i, U_i])$.
3. **Mean Interval Width (MIW):** $\frac{1}{n_{\text{test}}} \sum_{i=1}^{n_{\text{test}}} (U_i - L_i)$.
4. **Winkler Score (Proper Scoring Rule for Intervals at $\alpha = 0.20$):**
   $$S_\alpha(L, U; y) = (U - L) + \frac{2}{\alpha}(L - y)\mathbb{I}(y < L) + \frac{2}{\alpha}(y - U)\mathbb{I}(y > U)$$
5. **Hypothesis Tests:**
   - **Exact Binomial Test (`binom.test(k_covered, n_test, p = 0.80)`)** for each method to test $H_0: \text{ECR} = 0.80$.
   - **McNemar's Test (`mcnemar.test`)** on paired Test Set coverage indicators comparing `Clairic Clean` vs. `Clairic Collinear` (since both evaluate the exact same test items!).

## Required Plots (`ggplot2`)

- **Calibration Caterpillar Plot:** Sorted test observations showing `Y_true` points vs. 80% interval bars (colored green if covered, red if missed) faceted by model.
- **ECR vs. MIW Trade-off Scatter Plot:** With a vertical dashed reference line at `ECR = 0.80`.

## Environment & R Markdown Compatibility Notes

- **ggplot2 >= 4.0:** Use `geom_errorbar(aes(xmin = ..., xmax = ...), orientation = "y", width = ...)` instead of the deprecated `geom_errorbarh()`.
- **Dual HTML + Vietnamese XeLaTeX PDF Knitting:**
  - Set `mainfont: "Times New Roman"` in YAML when using `latex_engine: xelatex` for clean Vietnamese glyphs.
  - Escape `_` (`\\_`) and `%` (`\\%`) in `knitr::kable()` captions whenever `knitr::is_latex_output()` is `TRUE`.
  - If system `pandoc` is missing on macOS, activate R's managed Pandoc via `pandoc::pandoc_activate()` before `rmarkdown::render()`.
