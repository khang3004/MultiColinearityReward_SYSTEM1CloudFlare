---
name: r-multicollinearity-dummy-lab
description: Implement all 4-RQ classical statistical modeling, Dummy Variable bias audits, Halo Effect discriminant validity, 5-model remedies, Pairs Bootstrap beta stability, and 9B vs 27B scaling analysis in R and Quarto.
---

# R Multicollinearity, Halo Effect & GRPO Reward Stability Lab Skill

## Required R Packages

`tidyverse`, `car`, `glmnet`, `pls`, `corrplot`, `broom`, `knitr`, `kableExtra`, `patchwork`.

## 4-RQ Modular Pipeline (`r_analysis/`)

1. **`00_data_prep.R`:** Load `data/real_clef_reward.csv`, set reference factors (`Task_Domain`: `"General_QA"`, `Response_Length_Tier`: `"Short"`), stratified 80/20 Train/Test split (`set.seed(42)`). **Strict Anti-Leakage Guard:** never include `human_*` in predictor matrix `X`. Provide `assert_real_data(dat)`.
2. **`01_dummy_and_diagnostics.R` (RQ1 & RQ2):**
   - **RQ1:** Dummy Variable Trap (`rank < 5`, `det ≈ 0`, `NA`), $J-1$ OLS, Partial F-tests (Length Bias & Domain Shift), Type I vs. Type III SS, `X4_depth * Task_Domain` mean-centering GVIF fix.
   - **RQ2A:** 10×10 correlation heatmap, `car::vif()` (`GVIF^(1/(2*Df))`), SVD Condition Number $\kappa$, OLS Sign-Flip Paradox table.
   - **RQ2B:** Human Baseline OLS (`human_correctness + human_coherence + human_complexity + human_verbosity`) vs. Matched Clef OLS (`X1_correctness + X3_coherence + X4_depth + X8_conciseness`), plus 4×4 Cross-Correlation Matrix (Discriminant Validity) noting bell-shaped style attributes (`complexity`, `verbosity`).
3. **`02_models_and_pcr.R` (RQ3A):** 5-model 10-Fold CV (`set.seed(42)`) — OLS, Ridge, Lasso, Elastic Net, Back-Projected PCR ($\hat{\gamma}_{std} = \mathbf{A}_{1:l^*}\hat{\alpha}_{1:l^*}$), plus PC1–PC3 loadings table and unified IC table (`df_eff`, Train/CV/Test RMSE, Test $R^2$, AIC, BIC, Mallows' $C_p$).
4. **`03_beta_stability_bootstrap.R` (RQ3B):** Non-parametric Pairs Bootstrap ($R = 1000$, `set.seed(42)`) on Train for OLS, Ridge (fixed $\lambda_{\min}$), and Lasso (fixed $\lambda_{\min}$): Bootstrap Mean, SE, 95% Percentile CI, CI Width (% reduction), Sign-Flip Rate (%), and Forest/Error-Bar Plot (`ggplot2`).
5. **`04_scaling_halo_effect.R` (RQ4):** Auto-enabled when `clef27b_*` columns exist; compares 9B vs. 27B on pairwise $|r|$, max $\text{GVIF}_{\text{adj}}$, $\kappa$, sign flips, Bootstrap CI width, and 4×4 diagonal dominance.
6. **`final_report.qmd`:** Quarto report (Vietnamese academic prose, dual HTML + PDF XeLaTeX, strict `assert_real_data(dat)` guard).

## R & Quarto Pitfalls (Verified Fixes)

- **`car::recode` vs. `dplyr::recode` Masking:** Because `car` is loaded alongside `tidyverse`, bare `recode(...)` inside `dplyr::mutate()` resolves to `car::recode()` and throws `unused arguments`. Always qualify `dplyr::recode(...)` or use `dplyr::case_match(...)`.
- **Faraway Residual Diagnostics (Mandatory for OLS):** Always include a concise Residual Diagnostics subsection (`Residuals vs. Fitted` + `Normal Q-Q Plot`, Faraway Ch. 6 & 12). When $Y$ is discrete ordinal ($\{0..4\}$), explain the 5 parallel diagonal residual bands, CLT asymptotic validity at large $n$, and why non-normality directly motivates Non-parametric Pairs Bootstrap ($R = 1000$).
- **Typography (NO Times New Roman):** Use authentic LaTeX Computer Modern Serif for Vietnamese PDF body (`mainfont: "cmunrm"`, `Path=/usr/local/texlive/2025/texmf-dist/fonts/opentype/public/cm-unicode/`, `Extension=.otf`, `BoldFont=cmunbx`, `ItalicFont=cmunti`, `BoldItalicFont=cmunbi`) paired with bold sans-serif headings (`sansfont: "Avenir Next"`, `\addtokomafont{disposition}{\sffamily\bfseries}`) and `monofont: "IBM Plex Mono"`. Omit top-level `lang: vi` (prevents `vietnamese.ldf` `babel` error on local TeX Live) and set `toc-title: "Mục lục"`, `latex-auto-install: false`.
- **Quarto PDF `kableExtra` Overflow, Escaping & Double Captions:** Always pass `format = if (is_latex) "latex" else "html"` and `escape = TRUE` to `knitr::kable()`, escape `_`, `%`, `^` in captions, and apply `kable_styling(latex_options = c("striped", "hold_position", "scale_down"), font_size = 8.5)`. Use `table-*` (not `tbl-*`) chunk labels when `kable()` sets `caption` to prevent duplicate `Table N` headers.
- **Standalone TikZ Diagrams & Visual PDF QA:** Compile standalone Vietnamese TikZ `.tex` files with `xelatex` (vector `.pdf` for PDF) + `pdftoppm -png -r 300 -singlefile` (for HTML). Always inspect rasterized PDF pages (`pdftoppm -png -r 140`) to verify zero table clipping, generous `corrplot` `mar` / `ggplot2` `plot.margin`, and explicit `fig-width`/`fig-height` on `patchwork` plots.
- **Faraway Ch. 7 Variance Decomposition Across Models:** When comparing raw-scale OLS 95% CI widths across judge scales (e.g., 9B vs. 27B), never attribute CI shrinkage solely to lower residual $\hat{\sigma}^2$. Always check $\text{Var}(\hat{\beta}_j) = \sigma^2 \cdot \text{VIF}_j / S_{xx,j}$ and measure predictor spread $S_{xx,j} = \sum(x_{ij} - \bar{x}_j)^2$ (or $\overline{\text{SD}}(X_j)$) empirically.
- **Cross-Section Bootstrap Parity & Inline R Prose:** Use identical `R_boot = 1000` and `seed = 42` across all sections evaluating overlapping models (RQ3B and RQ4) so tables match to every decimal digit, and compute prose metrics via inline R (`sprintf(...)`) rather than hardcoded numbers.
- **`ggplot2` PDF Title Clipping & X-Axis Ordering:** On multi-facet or heatmap ggplots rendered to Quarto PDF, set `plot.margin = margin(t = 22, r = 12, b = 10, l = 10)` with explicit `plot.title` top margin, and wrap comparison x-axes in explicit `factor(..., levels = ...)` (e.g., `9B` -> `27B`) instead of alphabetical sorting.
