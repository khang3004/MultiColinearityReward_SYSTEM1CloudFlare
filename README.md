<div align="center">

# 🎯 Multicollinearity & Calibration Audit for LLM Reward Models

### *Do System One LLM Estimators Get Overconfident Under Collinear Rubrics?*

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![R 4.4+](https://img.shields.io/badge/R-4.4%2B-276DC3?logo=r&logoColor=white)](https://www.r-project.org/)
[![Cloudflare System One](https://img.shields.io/badge/Cloudflare-Clef%20%26%20Clairic-F38020?logo=cloudflare&logoColor=white)](https://huggingface.co/Cloudflare)
[![Dataset: HelpSteer2](https://img.shields.io/badge/Dataset-nvidia%2FHelpSteer2-76B900?logo=nvidia&logoColor=white)](https://huggingface.co/datasets/nvidia/HelpSteer2)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<br/>

<img src="assets/demo_calibration.gif" alt="80% Prediction Interval Calibration Showdown" width="95%"/>

<br/>

**An open-source empirical benchmark & reproducible R/Python toolkit** stress-testing [`Cloudflare/clef-flash`](https://huggingface.co/Cloudflare/clef-flash) and [`Cloudflare/clairic-flash`](https://huggingface.co/Cloudflare/clairic-flash) against classical statistical remedies (**OLS, Ridge, Lasso, Elastic Net, Back-Projected PCR, and Bootstrap Prediction Intervals**) on **800 real human-rated LLM responses** from `nvidia/HelpSteer2`.

[Key Findings](#-key-findings-n--800-real-helpsteer2) • [Visual Gallery](#-visual-results-gallery) • [Architecture](#-architecture) • [30-Second Quickstart](#-30-second-quickstart) • [Full Report](r_analysis/final_report.pdf)

</div>

---

## 🔥 Key Findings (`N = 800` Real HelpSteer2)

> **TL;DR:** On an **80% nominal prediction interval** target (`α = 0.20`), classical **Ridge & PCR Bootstrap** hit **80.2% empirical coverage** (`p = 1.000`), while **`Cloudflare/clairic-flash`** suffers from **severe overconfidence** (**30.9%–35.2% coverage**, `p < 1e-34`) — yet injecting 10 collinear rubric features unexpectedly **improves** Clairic's point RMSE from **`1.24 → 1.07`** and widens its intervals (`p = 9.59e-7`).

| Method (Held-Out Test Set, `n = 160`) | Test RMSE ↓ | 80% Coverage (ECR) | Mean Width (MIW) | Winkler Score ↓ | Binomial `p`-value (`H₀: 80%`) | Calibrated? |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **OLS Analytical 80% PI** | 1.16 | **82.1%** | 3.03 | 4.03 | `0.556` | ✅ Pass |
| **Ridge Bootstrap 80% PI** (`R=1000`) | 1.16 | **80.2%** | 3.04 | 3.92 | **`1.000`** | ✅ Pass |
| **PCR Bootstrap 80% PI** (`R=1000`) | 1.16 | **80.2%** | 3.07 | 3.96 | **`1.000`** | ✅ Pass |
| **Clairic-flash (Clean Context)** | 1.24 | 30.9% | 1.84 | 3.08 | `1.71e-41` | ❌ Overconfident |
| **Clairic-flash (Collinear Context)** | **1.07** | 35.2% | 2.01 | **3.07** | `3.93e-35` | ❌ Overconfident |

### What Else Happens Under Collinear LLM Rubrics?
- **Severe Rubric Collinearity:** Pairwise correlations among `Clef-flash`'s 10 rubric dimensions (`X1_correctness` … `X10_tone`) reach **`max |r| = 0.934`**, with **7/10 predictors** exceeding $\text{GVIF}_{\text{adj}} \ge \sqrt{5}$ ($\max = 4.23$, Condition Number $\kappa = 13.59$).
- **Classic OLS Paradox in the Wild:** Global OLS $F = 13.18$ ($p = 5.08 \times 10^{-29}$), yet **4 strongly positively correlated rubric predictors flip sign** in OLS due to variance inflation.
- **Regularization Wins Cleanly:** **Ridge** achieves the highest Test $R^2$ (`0.281`), lowest AIC (`209`), and lowest Mallows' $C_p$ (`13.5`); **Lasso** shrinks 11 redundant features to exact zero ($df_{\text{eff}} = 5$), winning 10-Fold CV-RMSE (`1.18`) and BIC (`232` vs. OLS `283`).

---

## 📊 Visual Results Gallery

### 1. Prediction Interval Calibration Audit (Caterpillar & Sharpness Trade-off)

<table>
  <tr>
    <td width="52%" align="center">
      <img src="r_analysis/outputs/fig06_caterpillar_pi.png" alt="Calibration Caterpillar Plot"/><br/>
      <sub><b>80% PI Caterpillar Plot:</b> Green bars cover ground-truth human helpfulness; red bars miss.</sub>
    </td>
    <td width="48%" align="center">
      <img src="r_analysis/outputs/fig07_ecr_vs_miw.png" alt="ECR vs MIW Trade-off"/><br/>
      <sub><b>Calibration vs. Sharpness:</b> Classical Bootstrap nails 80% target; Clairic clusters at 31–35%.</sub>
    </td>
  </tr>
</table>

### 2. Rubric Multicollinearity & 5-Model Coefficient Stabilization

<table>
  <tr>
    <td width="48%" align="center">
      <img src="r_analysis/outputs/fig01_corr_heatmap.png" alt="Correlation Heatmap"/><br/>
      <sub><b>Pairwise Correlations (X1..X10):</b> Natural collinearity up to <code>|r| = 0.934</code>.</sub>
    </td>
    <td width="52%" align="center">
      <img src="r_analysis/outputs/fig05_coef_comparison.png" alt="5-Model Coefficient Comparison"/><br/>
      <sub><b>OLS vs. Ridge, Lasso, Elastic Net & Back-Projected PCR:</b> Eliminating OLS sign-flips.</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>🔎 Click to expand: Ridge Shrinkage Path, Lasso Path & PCR Scree Plot</b></summary>
<br/>
<table>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig02_ridge_path.png" alt="Ridge Path"/><br/><sub>Ridge L2 Path & 10-Fold CV</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig03_lasso_path.png" alt="Lasso Path"/><br/><sub>Lasso L1 Sparsity Path</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig04_pcr_scree.png" alt="PCR Scree"/><br/><sub>PCR CV-RMSEP & Variance Explained</sub></td>
  </tr>
</table>
</details>

---

## 🏗 Architecture

A strict **two-stage language boundary** keeps GPU inference isolated from statistical modeling:

```mermaid
flowchart LR
    A[nvidia/HelpSteer2<br/>Stratified N=800] --> B[Stage 1: Cloudflare/clef-flash<br/>10 Rubric Scores + Task_Domain]
    B -->|Free VRAM + JSONL Ckpt| C[Stage 2: Cloudflare/clairic-flash<br/>Clean vs. Collinear p10/p50/p90]
    C -->|Auto-Kill CCU| D[(data/ai_eval_multicollinearity.csv<br/>800 x 23 Tidy Table)]
    D --> E[r_analysis/01_dummy_and_diagnostics.R<br/>Trap, Partial F, GVIF, Kappa]
    D --> F[r_analysis/02_models_and_pcr.R<br/>OLS, Ridge, Lasso, ENet, PCR]
    F --> G[r_analysis/03_interval_calibration.R<br/>Bootstrap PI, Binomial & McNemar]
    E & F & G --> H[final_report.html / final_report.pdf]
```

### 5-Model Remedy Benchmark (Shared 10-Fold CV, `seed = 42`)

| Model | $df_{\text{eff}}$ | Train RMSE | 10-Fold CV RMSE | Test RMSE | Test $R^2$ | AIC | BIC | Mallows' $C_p$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **OLS (Full)** | 16.0 | 1.15 | 1.19 | 1.16 | 0.275 | 211 | 283 | 16.0 |
| **Ridge** ($\lambda = 0.0589$) | 12.8 | 1.15 | 1.19 | **1.16** | **0.281** | **209** | 266 | **13.5** |
| **Lasso** ($\lambda = 0.0478$) | **5.0** | 1.17 | **1.18** | 1.17 | 0.268 | **209** | **232** | 13.7 |
| **Elastic Net** ($\alpha = 0.5$) | 6.3 | 1.17 | 1.19 | 1.17 | 0.267 | 213 | 241 | 17.0 |
| **PCR** ($l = 15$, back-projected) | 16.0 | 1.15 | 1.19 | 1.16 | 0.275 | 211 | 283 | 16.0 |

---

## ⚡ 30-Second Quickstart

The full **800-row real dataset** (`data/ai_eval_multicollinearity.csv`) is already included — you can reproduce every model, test, figure, and report locally **without a GPU**:

```bash
# 1. Clone the repository
git clone https://github.com/khang3004/MultiColinearityReward_SYSTEM1CloudFlare.git
cd MultiColinearityReward_SYSTEM1CloudFlare

# 2. Install required R packages (one-time)
Rscript r_analysis/install_packages.R

# 3. Run all 3 statistical modules + knit HTML & PDF reports
Rscript r_analysis/01_dummy_and_diagnostics.R
Rscript r_analysis/02_models_and_pcr.R
Rscript r_analysis/03_interval_calibration.R
Rscript -e 'pandoc::pandoc_activate(); rmarkdown::render("r_analysis/final_report.Rmd", output_format = "all")'
```

### Re-Running GPU Extraction on Google Colab (L4 / A100 / G4 Blackwell)

`python_preprocess/extract_features.py` includes:
- Sequential GPU loading (`Clef-flash` → free VRAM → `Clairic-flash`) with 25-row `.jsonl` checkpoints (`--resume`).
- Universal cuBLAS BF16 matmul patch for **L4 (`sm_89`)**, **A100 (`sm_80`)**, and **G4 Blackwell (`sm_120`)**.
- Thin 5-cell [colab_runner.ipynb](python_preprocess/colab_runner.ipynb) with live log streaming + automatic `google.colab.runtime.unassign()` to save Colab Compute Units (CCU).

```bash
cp .env.example .env   # add your HF_TOKEN (optional, avoids HF rate limits)
# Open python_preprocess/colab_runner.ipynb in Colab or IDE -> select GPU -> Run All
```

---

## 📂 Repository Structure

```text
├── assets/
│   └── demo_calibration.gif              # Animated 80% calibration benchmark
├── data/
│   ├── ai_eval_multicollinearity.csv     # Real 800-row extracted dataset (0 NaNs)
│   ├── clef_stage1_n800_s42.jsonl        # Stage 1 Clef-flash checkpoint
│   └── clairic_stage2_n800_s42.jsonl     # Stage 2 Clairic-flash checkpoint
├── python_preprocess/
│   ├── extract_features.py               # Sequential Clef + Clairic GPU extractor
│   ├── colab_runner.ipynb                # Thin Drive-synced Colab runner (auto-kill CCU)
│   ├── sync_drive.sh                     # 1-command gdrive push/pull helper
│   └── generate_mock_csv.py              # Synthetic dataset generator for offline unit tests
├── r_analysis/
│   ├── install_packages.R                # 1-command CRAN package installer
│   ├── 00_data_prep.R                    # Factor reference levels & 80/20 stratified split
│   ├── 01_dummy_and_diagnostics.R        # Dummy trap, Partial F, Type I/III SS, GVIF, Kappa
│   ├── 02_models_and_pcr.R               # OLS, Ridge, Lasso, Elastic Net, Back-Projected PCR
│   ├── 03_interval_calibration.R         # Analytical & Bootstrap 80% PI, Winkler, McNemar
│   ├── final_report.Rmd                  # Full reproducible report (HTML + XeLaTeX PDF)
│   └── outputs/fig01..fig07.png          # Publication-ready figures
├── .env.example
├── CONTRIBUTING.md
└── LICENSE
```

---

## 🤝 Contributing & License

Contributions (new reward models, Conformal Prediction wrappers, additional calibration benchmarks) are welcome — see [CONTRIBUTING.md](CONTRIBUTING.md).
Released under the [MIT License](LICENSE). If you find this benchmark useful, consider giving the repo a ⭐!
