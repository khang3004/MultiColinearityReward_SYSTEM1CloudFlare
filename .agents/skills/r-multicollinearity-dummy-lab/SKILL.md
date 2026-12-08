---
name: r-multicollinearity-dummy-lab
description: Implement all classical statistical modeling, Dummy Variable analysis, multicollinearity diagnostics, and regularized/PCR regression benchmarks in R and R Markdown.
---

# R Multicollinearity & Dummy Variables Lab Skill

## Required R Packages

`tidyverse`, `car`, `glmnet`, `pls`, `corrplot`, `broom`, `knitr`, `kableExtra`, `patchwork`.

## Mandatory Analysis Sections (Implement in modular R scripts + `final_report.Rmd`)

### 1. Data Prep & Train/Test Split

- Load `data/ai_eval_multicollinearity.csv`.
- Convert `Task_Domain` (set `"General_QA"` as reference via `relevel()`) and `Response_Length_Tier` (`"Short"` as reference) to factors.
- Perform stratified 80/20 Train/Test split (`set.seed(42)`).

### 2. Dummy Variables & The Dummy Variable Trap

- **Trap Demonstration:** Explicitly build a design matrix with intercept + ALL $J=4$ dummy columns for `Task_Domain`. Show $\det(X^T X) \approx 0$ (rank deficiency) and demonstrate how `lm()` drops the aliased column with `NA`.
- **Proper $J-1$ Encoding:** Fit `lm(Y_true ~ X1 + ... + X10 + Task_Domain + Response_Length_Tier)` and interpret each dummy coefficient relative to its reference level (_ceteris paribus_).
- **Joint Block Significance:** Run **Partial F-test** (`anova(mod_no_domain, mod_full)`) to test $H_0: \beta_{D_1} = \beta_{D_2} = \beta_{D_3} = 0$. Also compare Type I (`anova()`) vs. Type III (`car::Anova(mod, type = 3)`) Sum of Squares.
- **Interaction & Mean-Centering:** Add `X4_depth * Task_Domain`, show structural GVIF inflation, then replace with `I(X4_depth - mean(X4_depth)) * Task_Domain` and verify GVIF reduction.

### 3. Multicollinearity Diagnostics

- Correlation heatmap (`corrplot`) of `X1..X10`.
- **GVIF Table:** Compute `car::vif(mod_full)` and report both `GVIF` and `GVIF^(1/(2*Df))`. Flag all predictors exceeding $\sqrt{5}$ or $\sqrt{10}$.
- **Eigenvalue & Condition Number:** Compute SVD on scaled design matrix $\tilde{X}$ and report $\kappa(\tilde{X}) = \sqrt{\lambda_{\max}/\lambda_{\min}}$ and smallest eigenvalues.
- **Classic Paradox Check:** Document any predictors where Global F-test is highly significant ($p < 0.001$) yet individual t-tests are insignificant ($p > 0.05$) or show counterintuitive sign flips.

### 4. 5-Model Remedy Comparison (Trained on Train Set, Evaluated on 10-Fold CV & Test Set)

1. **OLS (`lm`)** — baseline.
2. **Ridge Regression (`glmnet::cv.glmnet(..., alpha = 0)`)** — tune $\lambda_{\min}$ and $\lambda_{1se}$; plot coefficient shrinkage paths.
3. **Lasso Regression (`glmnet::cv.glmnet(..., alpha = 1)`)** — report which redundant rubric variables shrink to exact 0.
4. **Elastic Net (`alpha = 0.5`)** — demonstrate grouping effect on collinear rubric features.
5. **PCR (`pls::pcr(..., scale = TRUE, validation = "CV")`)** — select optimal number of components $l$ via CV-RMSEP scree plot; **explicitly back-project PC coefficients to the original feature space** ($\hat{\gamma}_{1:k} = \mathbf{A}_{1:l}\hat{\alpha}_{1:l}$) and compare stability against OLS $\hat{\beta}$.

### 5. Unified Comparison Table

Report side-by-side for all 5 models:

- Number of active parameters / effective degrees of freedom ($df_{\text{eff}}$).
- Train RMSE, 10-Fold CV-RMSE, Test RMSE, Test $R^2$.
- **AIC**, **BIC**, and **Mallows' $C_p$** (using effective df for Ridge/PCR where applicable, clearly documented).
