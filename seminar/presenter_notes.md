# Presenter Notes · *When AI Judges Agree Too Much* (26 Slides)

Run `./present.sh` inside `seminar/` to open the animated deck in Chrome. Use **Right Arrow** to advance builds, **Page Down** to skip slides, **Space** to play inline video clips, and **Escape** to return to the poster. Narration starts muted so you can speak over the clips.

## Act I · The Problem & Motivation (Slides 1–4)

1. **When AI judges agree too much (30 s).** Open with the question: *“If two sets of rubric weights achieve nearly the same training fit, can we use either one as a reward model?”* Let the elongated RSS contour ellipse land visually.
2. **Same training fit. Opposite winner (40 s).** Show how near-identical training predictions hide opposite coefficient signs—flipping which candidate response wins inside a GRPO group.
3. **A reward is a training signal (45 s).** In GRPO/RLVR, group-relative advantage $A_i = (R_i - \mu_R)/(\sigma_R + \varepsilon)$ is invariant to positive affine scaling of $R$, but breaks immediately when one rubric weight flips sign or ratios destabilize.
4. **Clip — One weight changes the ranking (36 s).** Play `02_grpo_reward_hacking_threejs.mp4`. Contrast uniform rescaling (ranking preserved) against flipping a single rubric weight (reward hacking).

## Act II · Data, System One Judges & Code Pipeline (Slides 5–9)

5. **What is in HelpSteer2? (45 s).** `nvidia/HelpSteer2` (`N = 2,000` stratified sample): target $Y = \text{helpfulness} \in \{0,1,2,3,4\}$ plus 4 auxiliary human labels reserved strictly for the separate halo audit (zero leakage into model $X$).
6. **How a judge becomes a data pipeline (40 s).** Walk the strict two-language seam: Python on Colab A100-80GB extracts 10 rubric scores → tidy CSV → R runs 100% of statistical modeling, diagnostics, and bootstrap audits.
7. **From Jev to Clef (45 s).** Explain System One decision models (API pioneered by TypeSafeAI’s Jev; open weights by Cloudflare’s `clef-flash` 9B and `clef` 27B) using a Joint Schema Head for single-pass rubric scoring.
8. **Python extracts the scores (35 s).** Highlight checkpointed `bfloat16` sequential inference (`python_preprocess/extract_features.py`), stratified 80/20 split (`1,598` train / `402` test, `seed = 42`).
9. **R fits and audits the weights (35 s).** Highlight the modular R pipeline (`r_analysis/00..04*.R`): `car::vif()`, `glmnet`, `pls::pcr`, and `R = 1,000` pairs bootstrap.

## Act III · Mathematical Foundations of Multicollinearity (Slides 10–15)

10. **Same fit. Different weights (45 s).** For centered, unit-length columns, $r = \cos\theta$. As the angle $\theta$ shrinks, individual directions become hard for OLS to separate.
11. **Exact dependence makes weights non-unique (45 s).** Dummy variable trap: intercept + all 4 domain indicators satisfy $1 = \sum D_j$, so $\operatorname{rank}(X) < p$ and $(X^\top X)^{-1}$ does not exist.
12. **Small singular values amplify noise (50 s).** Spectral decomposition $\operatorname{Cov}(\hat{\boldsymbol{\beta}}) = \sigma^2 \sum_{k=1}^p \lambda_k^{-1}\mathbf{v}_k\mathbf{v}_k^\top$: a tiny singular value $s_{\min}$ explodes variance along $\mathbf{v}_p$.
13. **Clip — The loss valley flattens (32 s).** Play `01_multicollinearity_geometry_threejs.mp4`. Watch the RSS valley stretch as $r \to 0.929$ (observed max pair: relevance vs. instruction following).
14. **A coefficient needs its own variation (45 s).** Faraway’s variance formula $\operatorname{Var}(\hat{\beta}_j) = \sigma^2 \cdot \mathrm{VIF}_j / S_{xx,j}$: stability depends on residual noise $\sigma^2$, overlap $\mathrm{VIF}_j = 1/(1 - R_j^2)$, and predictor spread $S_{xx,j}$.
15. **Three checks for stability (40 s).** Introduce our three instruments: Adjusted GVIF ($\mathrm{GVIF}^{1/(2\,\mathrm{df})}$) for multi-level factors, Condition Number $\kappa = s_{\max}/s_{\min}$, and Pairs Bootstrap ($R = 1,000$).

## Act IV · Empirical Findings: RQ1–RQ4 (Slides 16–24)

16. **RQ1 — Task domain still matters (50 s).** Partial $F$-test for the `Task_Domain` block yields $F = 10.45$ ($p = 8.32 \times 10^{-7}$) after controlling for all 10 rubrics and length (`Response_Length_Tier` $p = 0.065$). Mean-centering `X4_depth` drops interaction $\mathrm{GVIF}_{\text{adj}}$ from `4.75` to `1.20`.
17. **RQ2 — A shared impression can drive several scores (40 s).** Define the Judge Halo Effect: a single latent impression inflates inter-rubric correlation far above natural human label correlation.
18. **Clip — Judge scores move together (44 s).** Play `03_halo_vs_human_threejs.mp4`. Compare the 4-attribute human baseline vs. matched Clef-9B rubrics on the exact same responses.
19. **RQ2 — More overlap in Clef scores (45 s).** Max VIF jumps **5.5×** (`1.34` human → `7.34` Clef-9B) on the 4 matched attributes. Full 10-rubric OLS exhibits 3 sign reversals; `X4_depth` correlates equally (`+0.365`) with human verbosity and complexity (open `assets/charts/seminar_cross_method.pdf` if asked).
20. **RQ3 — How each remedy changes the fit (45 s).** Contrast Ridge ($L_2$ shrinkage), Lasso ($L_1$ sparsity/pruning), Elastic Net, and PCR (unsupervised orthogonal components back-projected to original rubrics; CV keeps 13 PCs).
21. **Clip — Three ways to stabilize weights (50 s).** Play `04_regularization_geometry_pcr_threejs.mp4`. Compare OLS, Ridge, Lasso, Elastic Net, and PCR on the same 10-fold CV split.
22. **RQ3 — Lasso cuts sign reversals (55 s).** Mean bootstrap opposite-sign rate drops from `36.4%` (OLS) and `28.8%` (Ridge) down to **`4.62%`** (Lasso, which prunes 5 redundant rubrics to exact zero). Open `assets/charts/seminar_bootstrap.pdf` for per-rubric 95% CIs.
23. **Clip — A larger judge, similar collinearity (34 s).** Play `05_scaling_paradox_9b_27b_threejs.mp4`. Does scaling 3× from Clef-9B to Clef-27B cure the Halo Effect?
24. **RQ4 — Narrower intervals at 27B (55 s).** Collinearity persists ($\kappa$: `12.98 → 13.39`, still 3 OLS sign flips), yet OLS 95% CI width narrows **31%** (`0.691 → 0.475`) because Clef-27B scores spread wider (mean $S_{xx}$ increases **1.54×** in $\sigma^2 \mathrm{VIF}_j / S_{xx,j}$) alongside lower $\hat{\sigma}^2$ and higher Ridge Test $R^2$ (`0.213 → 0.286`).

## Act V · Takeaways & Q&A (Slides 25–26)

25. **Before you use the weights (45 s).** Four operational checks before shipping a linear GRPO reward: (1) check dummy coding, (2) measure VIF/Halo, (3) audit bootstrap sign flips, (4) re-audit across judge scales. Optional 60 s recap video available on click.
26. **Evidence and methods (30 s).** Point to the [Quarto report](../r_analysis/final_report.pdf), [project README](../README.md), and live vector plots for Q&A.
