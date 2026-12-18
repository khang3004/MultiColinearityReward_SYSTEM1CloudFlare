<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="seminar/assets/previews/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="seminar/assets/previews/hero-light.svg" />
  <img alt="Same fit. New winner. Judge-Induced Multicollinearity in GRPO Reward Modeling" src="seminar/assets/previews/hero-light.svg" width="100%" />
</picture>

<br/><br/>

[![Live 32-Slide Deck](https://img.shields.io/badge/Launch%2032--Slide%20Deck-Three.js%20%2B%20Laser%20Mode-2249BE?style=for-the-badge&logo=cloudflare&logoColor=white)](https://seminar.multicolinearitykhangds.workers.dev)
[![Interactive Halo Lab](https://img.shields.io/badge/Launch%20Halo%20Lab-Interactive%20Studio-9E4120?style=for-the-badge&logo=cloudflare&logoColor=white)](https://seminar.multicolinearitykhangds.workers.dev/graph/)
[![Quarto Report PDF](https://img.shields.io/badge/Full%20Report-Quarto%20PDF-006557?style=for-the-badge&logo=quarto&logoColor=white)](r_analysis/final_report.pdf)

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](python_preprocess/extract_features.py)
[![R 4.4+](https://img.shields.io/badge/R-4.4%2B-276DC3?logo=r&logoColor=white)](r_analysis/)
[![Cloudflare Clef](https://img.shields.io/badge/Cloudflare-Clef%209B%20%26%2027B-F38020?logo=cloudflare&logoColor=white)](https://huggingface.co/Cloudflare)
[![HelpSteer2](https://img.shields.io/badge/Dataset-HelpSteer2%20(2,000%20rows)-76B900?logo=nvidia&logoColor=white)](https://huggingface.co/datasets/nvidia/HelpSteer2)
[![License: MIT](https://img.shields.io/badge/License-MIT-2249BE.svg)](LICENSE)

</div>

## Live 3D Animations & Interactive Studio

Click any preview to launch that exact **1080p60 Three.js clip** in the [live 32-slide deck](https://seminar.multicolinearitykhangds.workers.dev) (6 clickable Chapters, GoodNotes-style Full Screen laser pointer), or explore live sliders and all 2,000 rows in [Halo Lab](https://seminar.multicolinearitykhangds.workers.dev/graph/).

<table>
  <tr>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-5"><img src="seminar/assets/previews/02_grpo_flip.gif" alt="GRPO Winner Flip" width="100%"/></a><br/>
      <b>1. One Weight Flips the GRPO Winner</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-5">Slide 5 · 36 s ↗</a>)<br/>
      <sub>Affine-invariant advantage breaks when <code>β̂<sub>5</sub> = -0.440</code> reverses ranking.</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-14"><img src="seminar/assets/previews/01_loss_valley.gif" alt="OLS Loss Valley Geometry" width="100%"/></a><br/>
      <b>2. The OLS Loss Valley Flattens</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-14">Slide 14 · 32 s ↗</a>)<br/>
      <sub>Dummy traps and collinear rubrics explode <code>Var(β̂<sub>j</sub>) = σ² · VIF<sub>j</sub> / S<sub>xx,j</sub></code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-22"><img src="seminar/assets/previews/03_halo_effect.gif" alt="Human vs Clef-9B Halo Effect" width="100%"/></a><br/>
      <b>3. Judge Scores Move Together (Halo Effect)</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-22">Slide 22 · 44 s ↗</a>)<br/>
      <sub>Human Max VIF <code>1.34</code> vs. Clef-9B Max VIF <code>7.34</code> (<code>5.5×</code>).</sub>
    </td>
    <td width="50%" align="center">
      <a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-25"><img src="seminar/assets/previews/04_regularization.gif" alt="Ridge, Lasso, ENet and PCR Geometry" width="100%"/></a><br/>
      <b>4. Stabilizing Weights: Ridge, Lasso, ENet &amp; PCR</b> (<a href="https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-25">Slide 25 · 50 s ↗</a>)<br/>
      <sub>Lasso cuts flips to <code>4.62%</code>; PCR keeps <code>13/15</code> PCs; Non-Negative Ridge keeps all 10.</sub>
    </td>
  </tr>
</table>

More in the deck: [9B vs. 27B Scaling Paradox (Slide 29 · 34 s ↗)](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-29) · [60 s Vertical Recap (Slide 31 ↗)](https://seminar.multicolinearitykhangds.workers.dev/?play=1#slide-31) · [Beamer PDF](https://seminar.multicolinearitykhangds.workers.dev/seminar_deck.pdf)

## 4-RQ Empirical Scorecard (`N = 2,000` Real HelpSteer2)

For standardized collinear rubrics with $r_{y1}, r_{y2} > 0$, OLS satisfies $\hat{\beta}_2 = (r_{y2} - r_{12}r_{y1})/(1 - r_{12}^2) < 0 \iff r_{y2} < r_{12}r_{y1}$. When an AI judge's shared Transformer backbone ($\boldsymbol{\Sigma}_X = \mathbf{W}\boldsymbol{\Sigma}_h\mathbf{W}^\top + \mathbf{D}_\epsilon$) pushes $r_{12} \to 0.93$, OLS flips positive rubrics negative (`X5_clarity`: `+0.424` → `-0.440`), directly inverting GRPO policy advantage.

| RQ | Core Statistical Question | Verified R Finding (`Train = 1,598`, `Test = 402`, `seed = 42`) |
| :--- | :--- | :--- |
| **RQ1** | Dummy traps, bias & centering | `Task_Domain` Partial F = **`10.45`** ($p = 8.32 \times 10^{-7}$); **`Coding`** under-scored by **`+0.373`** ($p = 6.23 \times 10^{-7}$). Type I fakes Length Bias ($F = 28.13$) vs. Type III marginal ($F = 2.74, p = 0.065$). Mean-centering cuts $\text{GVIF}_{\text{adj}}$ **`4.825` → `1.102`**. |
| **RQ2** | Residuals & Judge Halo | Discrete $Y \in \{0..4\}$ forms **5 parallel residual bands** (motivating Pairs Bootstrap). Matched Max VIF jumps **`5.5×`** (Human `1.34` → Clef-9B `7.34`, mean `|r|` `0.195` → `0.627`); **3/10** rubrics flip sign. |
| **RQ3** | Remedies & Bootstrap ($R=1{,}000$) | **Ridge** cuts 95% CI width **`-41.3%`** yet still flips `X5_clarity` (`90.8%`). **Lasso** prunes 5/10 rubrics and cuts flips **`-87.3%`** (`36.4%` → **`4.62%`**, Test $R^2 = 0.217$). **PCR** is blind to $Y$ (`13/15` PCs); **Elastic Net** ($df = 10.31$) wins BIC; **Non-Negative Ridge** (`lower.limits = 0`) keeps all 10 safely. |
| **RQ4** | 9B vs. 27B Scaling Paradox | **Clef-27B** lifts Ridge Test $R^2$ **`+34.4%`** (`0.213` → `0.286`), 4×4 Discriminant Gap **`+41.4%`** (`+0.104` → `+0.148`), and narrows OLS CIs **`-31%`** via `1.54×` wider $S_{xx}$, yet $\text{GVIF}_{\text{adj}}$ rises (`4.008` → `4.127`) with **`3/10`** OLS flips. |

## Visual Evidence

<table>
  <tr>
    <td width="50%" align="center"><img src="r_analysis/outputs/fig06_bootstrap_forest.png" alt="95% Pairs Bootstrap Forest Plot"/><br/><sub><b>Pairs Bootstrap (R = 1,000):</b> OLS vs. Ridge vs. Lasso 95% CIs across all 10 rubrics.</sub></td>
    <td width="50%" align="center"><img src="seminar/assets/charts/seminar_scaling_summary.png" alt="Clef 9B vs 27B 3-Metric Scaling"/><br/><sub><b>RQ4 Scaling:</b> 27B lifts signal (+34.4% R²) and spread (1.54× S<sub>xx</sub>), not conditioning.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="seminar/assets/charts/seminar_residuals.png" alt="Faraway 5-Band Residual Diagnostics"/><br/><sub><b>Faraway Diagnostics:</b> 5 parallel residual stripes justify distribution-free Pairs Bootstrap.</sub></td>
    <td width="50%" align="center"><img src="r_analysis/outputs/fig02_discriminant_validity.png" alt="4x4 Discriminant Validity"/><br/><sub><b>4×4 Validity:</b> <code>X4_depth</code> correlates equally with verbosity (+0.365) and complexity (+0.365).</sub></td>
  </tr>
</table>

<details>
<summary><b>Expand: Full 5-Model CV Table, TikZ Architecture Diagrams &amp; 10×10 Heatmaps</b></summary>
<br/>

| Model (10-Fold CV, `seed = 42`) | `df_eff` | CV10 RMSE | Test RMSE | Test R² ↑ | AIC ↓ | BIC ↓ | Mallows' Cp ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **OLS (Full)** | 16.0 | 1.1224 | 1.2138 | 0.2105 | 366.6 | 452.7 | 16.0 |
| **Ridge (lambda=0.0833)** | 12.2 | 1.1210 | 1.2120 | 0.2127 | 362.6 | 428.2 | 12.0 |
| **Lasso (lambda=0.0184)** | 11.0 | 1.1221 | 1.2089 | 0.2168 | 368.4 | 427.5 | 17.7 |
| **Elastic Net (alpha=0.5, lambda=0.0368)** | 10.3 | 1.1217 | 1.2095 | 0.2161 | 367.4 | 422.9 | 16.7 |
| **PCR (l*=13 PCs)** | 14.0 | 1.1212 | 1.2123 | 0.2123 | 363.0 | 438.2 | 12.3 |

<table>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_01_grpo_halo.png" alt="TikZ GRPO Halo"/><br/><sub>TikZ · GRPO &amp; Halo Pipeline</sub></td>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_02_dag_halo.png" alt="TikZ Halo DAG"/><br/><sub>TikZ · Shared-Backbone DAG</sub></td>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_03_remedy_bootstrap.png" alt="TikZ Remedies"/><br/><sub>TikZ · Remedies &amp; Bootstrap</sub></td>
  </tr>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig01_corr_heatmap.png" alt="10x10 Correlation"/><br/><sub>10×10 Clef-9B Correlations</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig04_lasso_path.png" alt="Lasso Path"/><br/><sub>Lasso Pruning Path (5 Zeroed)</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png" alt="9B vs 27B Audit"/><br/><sub>Full 9B vs. 27B Audit</sub></td>
  </tr>
</table>
</details>

## 30-Second Quickstart (No GPU Required)

The full `2,000 × 29` real dataset (`data/real_clef_reward.csv`, 0 NaNs) is checked in:

```bash
git clone https://github.com/khang3004/MultiColinearityReward_SYSTEM1CloudFlare.git && cd MultiColinearityReward_SYSTEM1CloudFlare
Rscript r_analysis/install_packages.R
Rscript r_analysis/04_scaling_halo_effect.R data/real_clef_reward.csv   # Runs RQ1 -> RQ4
quarto render r_analysis/final_report.qmd --to html,pdf                # Rebuilds Quarto report
cd seminar && ./present.sh                                             # Launches 32-slide deck locally
```

Architecture: `python_preprocess/` (Colab A100-80GB Clef 9B+27B extraction) · `r_analysis/` (100% of statistical modeling & Quarto) · `seminar/` (32-slide deck, Beamer PDF, Three.js clips) · `graph_app/` (Halo Lab at `/graph/`). Generated automatically by `node seminar/film/build-readme.mjs` · [MIT License](LICENSE).
