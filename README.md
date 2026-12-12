<div align="center">

# 🎯 Judge-Induced Multicollinearity (Halo Effect) in GRPO/RLVR Reward Modeling

### *Why Naive OLS Linear Rubric Aggregation Causes Reward Hacking — and How Ridge, Lasso & Pairs Bootstrap Fix It*

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](https://www.python.org/)
[![R 4.4+](https://img.shields.io/badge/R-4.4%2B-276DC3?logo=r&logoColor=white)](https://www.r-project.org/)
[![Quarto](https://img.shields.io/badge/Quarto-HTML%20%2B%20PDF-75AADB?logo=quarto&logoColor=white)](https://quarto.org/)
[![Cloudflare System One](https://img.shields.io/badge/Cloudflare-Clef%209B%20%26%2027B-F38020?logo=cloudflare&logoColor=white)](https://huggingface.co/Cloudflare)
[![Dataset: HelpSteer2](https://img.shields.io/badge/Dataset-nvidia%2FHelpSteer2%20(N%3D2000)-76B900?logo=nvidia&logoColor=white)](https://huggingface.co/datasets/nvidia/HelpSteer2)
[![Live Seminar Deck](https://img.shields.io/badge/Live%20Slides-Cloudflare%20Workers-F38020?logo=cloudflare&logoColor=white)](https://seminar.multicolinearitykhangds.workers.dev)
[![Knowledge Graph Explorer](https://img.shields.io/badge/Knowledge%20Graph-Liquid%20Glass%20App-0D6852?logo=cloudflare&logoColor=white)](https://seminar.multicolinearitykhangds.workers.dev/graph/)
[![License: MIT](https://img.shields.io/badge/License-MIT-green.svg)](LICENSE)

<br/>

<img src="r_analysis/outputs/fig06_bootstrap_forest.png" alt="95% Pairs Bootstrap CIs for GRPO Rubric Weights" width="92%"/>

<br/>

**An open-source empirical benchmark & reproducible Python/R/Quarto toolkit** auditing **Judge-Induced Multicollinearity (Halo Effect)** in [`Cloudflare/clef-flash`](https://huggingface.co/Cloudflare/clef-flash) (9B) and [`Cloudflare/clef`](https://huggingface.co/Cloudflare/clef) (27B) on **2,000 real human-rated LLM responses** from `nvidia/HelpSteer2`.

[Live Interactive Slides](https://seminar.multicolinearitykhangds.workers.dev) • [Knowledge Graph App](https://seminar.multicolinearitykhangds.workers.dev/graph/) • [3D Animations](#-interactive-seminar-deck--threejs-animations) • [Key Findings](#-key-findings-n--2000-real-helpsteer2) • [Visual Gallery](#-visual-results-gallery) • [5-Model Benchmark](#-5-model-remedy-benchmark-shared-10-fold-cv-seed--42) • [30-Second Quickstart](#-30-second-quickstart) • [Full Quarto Report](r_analysis/final_report.pdf)

</div>

---

## 🎬 Interactive Seminar Deck & Three.js Animations

> **Launch the live 26-slide deck (no install required):** **[seminar.multicolinearitykhangds.workers.dev](https://seminar.multicolinearitykhangds.workers.dev)**  
> Includes **interactive controls** ([Weight Switch #2](https://seminar.multicolinearitykhangds.workers.dev/#slide-2) · [GRPO/R1 Stepper #3](https://seminar.multicolinearitykhangds.workers.dev/#slide-3) · [Live VIF Angle Slider #10](https://seminar.multicolinearitykhangds.workers.dev/#slide-10)) and **6 custom 1080p Three.js math animations** with English narration. Click any preview below to jump straight into that clip:

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-4">
        <img src="seminar/assets/previews/02_grpo_flip.gif" alt="GRPO Winner Flip Animation" width="100%"/>
      </a><br/>
      <b>1. One Weight Flips the GRPO Winner</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-4">Slide 4 · 36 s ↗</a>)<br/>
      <sub>How a single sign-flipped rubric weight reverses group-relative advantage rankings.</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-13">
        <img src="seminar/assets/previews/01_loss_valley.gif" alt="Multicollinearity Loss Valley Geometry" width="100%"/>
      </a><br/>
      <b>2. The OLS Loss Valley Flattens</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-13">Slide 13 · 32 s ↗</a>)<br/>
      <sub>3D geometric intuition of why collinear predictors explode <code>Var(β̂<sub>j</sub>)</code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-18">
        <img src="seminar/assets/previews/03_halo_effect.gif" alt="Human vs Clef-9B Halo Effect" width="100%"/>
      </a><br/>
      <b>3. Judge Scores Move Together (Halo Effect)</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-18">Slide 18 · 44 s ↗</a>)<br/>
      <sub>Human HelpSteer2 labels (Max VIF 1.34) vs. Cloudflare Clef-9B (Max VIF 7.34).</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-21">
        <img src="seminar/assets/previews/04_regularization.gif" alt="Ridge, Lasso and PCR Geometry" width="100%"/>
      </a><br/>
      <b>4. Three Ways to Stabilize Weights</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-21">Slide 21 · 50 s ↗</a>)<br/>
      <sub>Visual comparison of Ridge L2 shrinkage, Lasso L1 pruning, and PCR back-projection.</sub>
    </td>
  </tr>
</table>

Also in the deck: [**9B vs. 27B Scaling Paradox (Slide 23 · 34 s ↗)**](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-23) · [**60 s Portrait Recap (Slide 25 ↗)**](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-25) · [**XeLaTeX Beamer Handout PDF**](https://seminar.multicolinearitykhangds.workers.dev/seminar_deck.pdf)

---

## 🔥 Key Findings (`N = 2,000` Real HelpSteer2)

> **Why Multicollinearity Breaks GRPO:** In Group Relative Policy Optimization, group-relative Advantage $A_i = (R_i - \mu_R)/(\sigma_R + \varepsilon)$ is invariant to positive affine scaling of $R$, but is **destroyed by sign flips and unstable weight ratios in $\hat{\beta}$** — causing direct **Reward Hacking** (e.g. penalizing clarity when $\hat{\beta}_{\text{clarity}} < 0$).

### 1. Smoking Gun: Natural (Human) vs. Judge-Induced (Clef-9B) Halo Effect

Comparing matched 4-attribute OLS models on the exact same `Train = 1,598` / `Test = 402` split proves that the LLM judge **amplifies collinearity far beyond natural human label correlation**:

| Source (4 Matched Attributes) | Mean Pairwise `\|r\|` | Max Pairwise `\|r\|` | Max VIF | Condition Number $\kappa$ | OLS Sign Flips | Train $R^2$ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: |
| **Human Baseline (`HelpSteer2`)** | `0.195` | `0.465` | **`1.34`** | `1.76` | **`0 / 4`** | `0.893` |
| **Matched `Clef-flash` (9B)** | **`0.627`** *(3.2×)* | **`0.891`** | **`7.34`** *(5.5×)* | **`5.64`** | **`1 / 4`** | `0.245` |

- Across all **10 Clef-9B rubrics** (`X1_correctness` … `X10_tone`), collinearity reaches $\text{Max GVIF}_{\text{adj}} = 4.01$ ($\text{VIF}_{\text{eq}} \approx 16.1$), $\kappa = 12.98$, and **3/10 rubrics flip sign in OLS**.
- **Domain Shift Confirmed (RQ1):** Controlling for all 10 rubrics, `Task_Domain` remains highly significant via Partial F-test ($F = 10.45, p = 8.32 \times 10^{-7}$), while `Response_Length_Tier` is borderline ($F = 2.74, p = 0.065$).

### 2. GRPO Weight Stability Under Non-Parametric Pairs Bootstrap (`R = 1,000`)

| Estimator (10 Rubrics, `R = 1,000`) | Mean Boot SE ↓ | Mean 95% CI Width ↓ | Mean Sign-Flip Rate ↓ | Max Sign-Flip Rate ↓ |
| :--- | :---: | :---: | :---: | :---: |
| **OLS (Full)** | `0.173` | `0.691` | `36.4%` | `97.1%` |
| **Ridge** ($\lambda_{\min}$) | `0.102` *(-41.0%)* | `0.406` *(-41.2%)* | `28.8%` | `90.8%` |
| **Lasso** ($\lambda_{\min}$) | **`0.091`** *(-47.6%)* | **`0.326`** *(-52.8%)* | **`4.62%`** *(-87.3%)* | **`20.7%`** |

- **Ridge** shrinks 95% CI width by up to **-57.6%** (`X2_relevance`: `0.898 → 0.381`; `X3_coherence`: `-52.3%`) while retaining all 10 rubrics.
- **Lasso** prunes **5/10 redundant rubrics** (`X4_depth`, `X5_clarity`, `X7_completeness`, `X8_conciseness`, `X10_tone`) to exact zero, cutting mean Reward-Hacking Sign-Flip Rate from **`36.4%` → `4.62%`**.

---

## 📊 Visual Results Gallery

### 1. Judge-Induced Halo Effect & 4×4 Discriminant Validity

<table>
  <tr>
    <td width="48%" align="center">
      <img src="r_analysis/outputs/fig01_corr_heatmap.png" alt="10x10 Clef-9B Correlation Heatmap"/><br/>
      <sub><b>10×10 Rubric Correlations:</b> Strong judge-induced collinearity across <code>X1..X10</code>.</sub>
    </td>
    <td width="52%" align="center">
      <img src="r_analysis/outputs/fig02_discriminant_validity.png" alt="4x4 Discriminant Validity Matrix"/><br/>
      <sub><b>4×4 Discriminant Validity:</b> Human attributes vs. matched Clef-9B rubrics (diagonal gap <code>+0.104</code>).</sub>
    </td>
  </tr>
</table>

<details>
<summary><b>🔎 Click to expand: Ridge Shrinkage Path, Lasso Sparsity Path & PCR Scree Plot</b></summary>
<br/>
<table>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig03_ridge_path.png" alt="Ridge Path"/><br/><sub>Ridge L2 Shrinkage Path & 10-Fold CV</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig04_lasso_path.png" alt="Lasso Path"/><br/><sub>Lasso L1 Pruning Path (5 Rubrics Zeroed)</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig05_pcr_scree.png" alt="PCR Scree"/><br/><sub>PCR CV-RMSEP (Unsupervised l* = 13/15)</sub></td>
  </tr>
</table>
</details>

---

## 🏆 5-Model Remedy Benchmark (Shared 10-Fold CV, `seed = 42`)

| Model (`Train = 1,598`, `Test = 402`) | $df_{\text{eff}}$ | Train RMSE | 10-Fold CV RMSE | Test RMSE | Test $R^2$ ↑ | AIC ↓ | BIC ↓ | Mallows' $C_p$ ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **OLS (Full)** | 16.0 | 1.11 | 1.12 | 1.21 | 0.210 | 367 | 453 | 16.0 |
| **Ridge** ($\lambda_{\min}$) | 12.2 | 1.11 | 1.12 | 1.21 | 0.213 | **363** | 428 | **12.0** |
| **Lasso** ($\lambda_{\min}$) | 11.0 | 1.11 | 1.12 | 1.21 | **0.217** | 368 | 427 | 17.7 |
| **Elastic Net** ($\alpha = 0.5$) | **10.3** | 1.11 | 1.12 | 1.21 | 0.216 | 367 | **423** | 16.7 |
| **PCR** ($l^* = 13$, back-projected) | 14.0 | 1.11 | 1.12 | 1.21 | 0.212 | **363** | 438 | 12.3 |

---

## 🔬 RQ4: Judge Scaling Paradox — Clef-flash (9B) vs. Clef Flagship (27B)

*Does 3× judge parameter scaling eliminate the Halo Effect?* **No.** Scaling boosts predictive $R^2$ (**+34.5%**) and discriminant validity (**+41.4%**), but structural collinearity remains just as severe — **judge scaling is NOT a substitute for statistical regularization**:

| Judge Scale (`N = 2,000`) | Mean $\|r\|$ | Max $\text{GVIF}_{\text{adj}}$ | $\kappa(\tilde{X})$ | OLS Sign Flips | OLS 95% CI Width | Ridge 95% CI Width | 4×4 Discriminant Gap ↑ | Ridge Test $R^2$ ↑ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **Clef-flash (9B)** | 0.694 | 4.008 | 12.98 | 3 / 10 | 0.691 | 0.406 | +0.104 | 0.213 |
| **Clef Flagship (27B)** | **0.710** (+2.4%) | **4.127** (+3.0%) | **13.39** (+3.1%) | **3 / 10** | **0.475** (-31.2%) | **0.310** (-55.2% vs 9B OLS) | **+0.148** (+41.4%) | **0.286** (+34.5%) |

<p align="center">
  <img src="r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png" alt="Clef 9B vs 27B Scaling Audit" width="90%"/>
</p>

---

## ⚡ 30-Second Quickstart

The [seminar guide](seminar/README.md) covers the animated 26-slide presentation, its Beamer handout, and the Three.js clips.

The full **2,000-row real dataset** (`data/real_clef_reward.csv`, zero NaNs) is included — reproduce every model, bootstrap test, figure, and Quarto HTML/PDF report locally **without a GPU**:

```bash
# 1. Clone the repository
git clone https://github.com/khang3004/MultiColinearityReward_SYSTEM1CloudFlare.git
cd MultiColinearityReward_SYSTEM1CloudFlare

# 2. Install CRAN packages (one-time)
Rscript r_analysis/install_packages.R

# 3. Run all 4 Research Question modules
Rscript r_analysis/01_dummy_and_diagnostics.R data/real_clef_reward.csv
Rscript r_analysis/02_models_and_pcr.R data/real_clef_reward.csv
Rscript r_analysis/03_beta_stability_bootstrap.R data/real_clef_reward.csv
Rscript r_analysis/04_scaling_halo_effect.R data/real_clef_reward.csv

# 4. Render publication-grade Quarto report (HTML + XeLaTeX PDF)
quarto render r_analysis/final_report.qmd --to html,pdf
```

### Optional: Re-Run GPU Extraction on Google Colab (9B + 27B)
```bash
# Push preprocessing script to Google Drive, then Run All in python_preprocess/colab_runner.ipynb
./python_preprocess/sync_drive.sh push
# Pull finished CSV back locally
./python_preprocess/sync_drive.sh pull
```

---

## 📁 Repository Structure

```text
├── python_preprocess/
│   ├── extract_features.py           # Sequential Clef 9B + optional 27B extractor (25-row JSONL ckpt)
│   ├── colab_runner.ipynb            # Thin 5-cell Drive-synced Colab runner + auto-kill CCU
│   ├── sync_drive.sh                 # 1-command gdrive CLI push/pull helper
│   └── generate_mock_csv.py          # Offline mock schema generator (is_mock=True)
├── data/
│   ├── real_clef_reward.csv          # Real 2,000 x 29 HelpSteer2 + Clef-9B + Clef-27B dataset (0 NaNs)
│   └── clef_stage1_n800_s42.jsonl    # Archived 800-row Stage 1 backup
└── r_analysis/
    ├── 00_data_prep.R                # Anti-leakage guard, factor encoding, 80/20 split, mock guard
    ├── 01_dummy_and_diagnostics.R    # RQ1 (Dummy Trap, Partial F, Centering) + RQ2A/2B (Halo Audit)
    ├── 02_models_and_pcr.R           # RQ3A: 5-Model CV Benchmark, Back-Projected PCR, PC1-PC3 Loadings
    ├── 03_beta_stability_bootstrap.R # RQ3B: Pairs Bootstrap (R=1000) SE, CI Width & Sign-Flip Rate
    ├── 04_scaling_halo_effect.R      # RQ4: Clef 9B vs. 27B Scaling Halo Audit (auto-enabled)
    └── final_report.qmd              # Quarto report -> final_report.html & final_report.pdf
```

## 📄 License

Released under the [MIT License](LICENSE).
