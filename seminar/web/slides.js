(() => {
  'use strict';

  const d = window.seminarData || {};
  const k = (tex, display = false) =>
    `<span class="${display ? 'math-display' : 'math-inline'}" data-katex="${tex.replace(/"/g, '&quot;')}"></span>`;

  const refs = {
    hfDataset: 'https://huggingface.co/datasets/nvidia/HelpSteer2',
    hsPaper: 'https://arxiv.org/abs/2406.08673',
    clefBlog: 'https://blog.cloudflare.com/clef-decision-models/',
    hfCloudflare: 'https://huggingface.co/Cloudflare',
    grpoPaper: 'https://arxiv.org/abs/2402.03300',
    r1Paper: 'https://arxiv.org/abs/2501.12948v1',
    faraway: 'https://julianfaraway.github.io/faraway/LMR/',
  };

  // Verified Liquid Glass Pop-up Modals (29 audited XeLaTeX crops + R plots + TikZ)
  const charts = {
    grpoObj: ['GRPO Objective & Advantage (Eq. 3.1–3.2)', 'assets/proofs/crop_01_grpo_objective.png', 'Full GRPO objective showing how policy gradient sign tracks group-relative advantage A_i.'],
    thm31: ['Theorem 3.1 · Affine Invariance vs. Sign Flip', 'assets/proofs/crop_02_theorem31_affine_flip.png', 'Positive affine rescaling preserves A_i (for σ_R > 0, ε = 0 or scaled ε), but a sign flip reverses ranking.'],
    g4Flip: ['G = 4 Numeric Example · OLS Reward Hacking', 'assets/proofs/crop_03_grpo_numeric_example.png', 'Real Clef-9B weights for OLS (β₁=+0.570, β₅=−0.440) and Lasso (β₁=+0.517, β₅=0), plus illustrative NN-Ridge.'],
    ppoGrpo: ['PPO Critic vs. Critic-Free GRPO (TikZ)', 'assets/proofs/crop_09_ppo_vs_grpo_tikz.png', 'Architectural comparison explaining why linear rubric weights sit directly inside the GRPO gradient.'],
    tikzGrpo: ['TikZ · End-to-End Halo to Hacking Pipeline', '../r_analysis/tikz/tikz_01_grpo_halo.png', 'End-to-end schematic connecting shared-backbone Halo to OLS sign flips and policy distortion.', '../r_analysis/tikz/tikz_01_grpo_halo.pdf'],
    helpsteerViewer: ['Hugging Face Data Studio · nvidia/HelpSteer2', 'assets/sources/helpsteer2-viewer.png', 'Captured sample from nvidia/HelpSteer2 showing prompt, response, and 5 human-annotated attributes (0..4).', refs.hfDataset],
    helpsteerPaper: ['HelpSteer2 Paper (arXiv:2406.08673)', 'assets/sources/helpsteer2.png', 'NVIDIA HelpSteer2 technical report: helpfulness as overall usefulness, low verbosity correlation (r = 0.0600), #1 RewardBench (92.0%).', refs.hsPaper],
    sys12: ['System Two CoT vs. System One Clef (TikZ)', 'assets/proofs/crop_12_system1_vs_system2.png', 'One prefill-only forward pass yields continuous rubric scores X_j in [0, 4] — fast, but shares hidden representation h(x,y).'],
    lineage: ['Data Lineage & 29-Column Anti-Leakage Split', 'assets/proofs/crop_11_data_lineage_anti_leakage.png', 'Exact partition: 1 Y_true + 12 raw Clef-9B (→ 15 numeric J−1) + 10 Clef-27B + 6 audit/ID = 29 CSV columns. Zero human_* in X.'],
    pyR: ['Strict Python / R Architecture Boundary', 'assets/proofs/crop_10_pipeline_python_r.png', 'Python handles GPU extraction only; R handles 100% of statistical modeling, diagnostics, and bootstrap inference.'],
    csvPreview: ['real_clef_reward.csv Preview (N = 2,000 × 29)', 'assets/sources/real-csv-preview.png', 'First rows of the exported dataset (0 NaNs, fixed seed 42, stratified 80/20 Train/Test split).'],
    dummyTrap: ['Dummy Variable Trap · Null-Space Proof', 'assets/proofs/crop_04_dummy_trap_proof.png', 'Intercept + all 4 Task_Domain dummies produce null vector v = (−1,1,1,1,1)ᵀ, rank = 4 < 5, singular XᵀX.'],
    partialF: ['Partial F-Test Proof & Golden Rule', 'assets/proofs/crop_13_partial_f_test_proof.png', 'Block F-test formula and rule against dropping individual dummy levels via marginal t-test p-values.'],
    type13: ['Dummy OLS Table & Type I vs. Type III SS', 'assets/proofs/crop_14_type1_vs_type3_table.png', 'Full ceteris paribus dummy coefficients (Coding +0.373, p=6.23e-7) and sequential Type I (28.13) vs. marginal Type III (2.74) SS.'],
    centering: ['Mean-Centering Proof & Slope Geometry', 'assets/proofs/crop_15_mean_centering_proof.png', 'Algebraic proof that Cov(D_k, X₄^(c)·D_k) = 0 while R², fitted values, and interaction slopes stay invariant.'],
    farawayVar: ['Faraway Variance Decomposition (3 Levers)', 'assets/proofs/crop_05_faraway_var_decomp.png', 'Var(β̂_j) = σ² · VIF_j / S_xx,j — the three independent levers controlling coefficient standard errors.'],
    gvif: ['GVIF^(1/(2·Df)), Ellipsoid & Clef-9B Table', 'assets/proofs/crop_16_gvif_formula_ellipsoid.png', 'Generalized VIF comparing multi-Df categorical blocks fairly against continuous rubric predictors.'],
    kappaLadder: ['RSS Contours & κ Ladder (Human → 9B → 27B)', 'assets/proofs/crop_17_kappa_contour_ladder.png', 'Human baseline κ = 1.76 vs. Matched Clef-9B (5.64) vs. Full Clef-9B (12.98) vs. Full Clef-27B (13.39).'],
    signFlip2v: ['Closed-Form 2-Variable Sign-Flip Proof', 'assets/proofs/crop_06b_signflip_2var.png', 'Exact condition β̂₂ < 0 ⇔ r_y2 < r₁₂ · r_y1 explaining all 3/10 flipped rubrics on Clef-9B.'],
    heatmap10: ['10×10 Correlation Heatmap (Max |r| = 0.929)', '../r_analysis/outputs/fig01_corr_heatmap.png', 'Pairwise Pearson correlations among all 10 Clef-9B rubric scores on the training split (n = 1,598).'],
    sharedBB: ['Shared-Backbone Halo Proof + Fig. 8.3', 'assets/proofs/crop_08_shared_backbone_halo.png', 'Σ_X = W Σ_h Wᵀ + D_ε: dominant backbone axis u₁ pushes all 10 rubrics positive together and leaks verbosity into X4_depth.'],
    tikzDag: ['TikZ · Causal Halo Effect DAG', '../r_analysis/tikz/tikz_02_dag_halo.png', 'Structural diagram of a single latent impression h driving all 10 correlated rubric heads.', '../r_analysis/tikz/tikz_02_dag_halo.pdf'],
    matchedDisc: ['4×4 Discriminant Validity (Human vs. Clef-9B)', 'assets/charts/seminar_cross_method.png', 'Cross-correlation matrix showing +0.104 diagonal gap and X4_depth correlating equally with verbosity (+0.365) and complexity (+0.365).', '../r_analysis/outputs/fig02_discriminant_validity.png'],
    lineHat: ['LINE Assumptions + Hat Matrix H Projection', 'assets/proofs/crop_18_line_assumptions_hat_matrix.png', 'Classical LINE table, projection matrix H = X(XᵀX)⁻¹Xᵀ, leverage h_ii, and standardized residuals r_i.'],
    resLookup: ['4 Classic Residual Diagnostic Patterns', 'assets/proofs/crop_19_residual_lookup_4patterns.png', 'Quick visual reference for homoscedasticity, funnels, nonlinearity, and Q-Q tail departures.'],
    fiveObj: ['Unified 5-Model Objectives (glmnet & pls)', 'assets/proofs/crop_21_five_objectives_math.png', 'Side-by-side optimization objectives for OLS, Ridge, Lasso, Elastic Net (α = 0.5), and PCR.'],
    penGeom: ['Penalty Geometry Proof (L₂ vs. L₁ vs. ENet)', 'assets/proofs/crop_07a_penalty_geometry.png', 'Why L₁ corners create exact sparsity while L₂ circles shrink smoothly without zeroing predictors.'],
    enetGroup: ['Elastic Net Grouping Theorem + Clef-9B Table', 'assets/proofs/crop_22_enet_grouping_theorem.png', 'Zou & Hastie (2005) Grouping Effect bound and empirical sharing across top-5 collinear rubric pairs.'],
    dfEff: ['Effective df(λ), AIC, BIC & Mallows Cp', 'assets/proofs/crop_07b_df_eff_aic_bic.png', 'Trace-based df_eff(λ) explaining why Ridge (df=12.20) wins AIC/Cp while ENet (df=10.31) wins BIC (ln 1,598 = 7.38).'],
    pcrBack: ['PCR 6-Step Pipeline & Back-Projection', 'assets/proofs/crop_23_pcr_backprojection_tikz.png', 'γ̂_std = A_{1:l*} α̂_{1:l*} verified against pls::coef() with max error 2.665 × 10⁻¹⁵.'],
    pcLoad: ['PC1–PC3 Loadings Table & Interpretation', 'assets/proofs/crop_24_pc1_pc3_loadings.png', 'PC1 (49.4%) = Halo axis; PC2 (10.8%) = Length & Style (NOT depth); PC3 (9.3%) = Coding vs. Creative Writing.'],
    ridgePath: ['Ridge Coefficient Paths', '../r_analysis/outputs/fig03_ridge_path.png', 'L₂ shrinkage smoothly pulls collinear weights together across log(λ).'],
    lassoPath: ['Lasso Coefficient Paths', '../r_analysis/outputs/fig04_lasso_path.png', 'L₁ sparsity zeroes 5/10 redundant rubrics at λ_min = 0.0184 (df = 11 total with 5 dummies + intercept).'],
    pcrScree: ['PCR Scree & 10-Fold CV-RMSEP', '../r_analysis/outputs/fig05_pcr_scree.png', 'Unsupervised PCR retains 13 of 15 principal components because PC selection ignores Y.'],
    bootMath: ['Pairs Bootstrap TikZ + SE / CI / Flip Formulas', 'assets/proofs/crop_20_pairs_bootstrap_math_tikz.png', 'Non-parametric row resampling (R = 1,000, seed = 42) with λ_min fixed at 0.0833 (Ridge) and 0.0184 (Lasso).'],
    tikzRemedy: ['TikZ · Remedies & Pairs Bootstrap Workflow', '../r_analysis/tikz/tikz_03_remedy_bootstrap.png', 'Visual pipeline comparing OLS, Ridge, Lasso, Elastic Net, and PCR across 1,000 bootstrap refits.', '../r_analysis/tikz/tikz_03_remedy_bootstrap.pdf'],
    decisionTbl: ['GRPO Production Decision Matrix (6 Models)', 'assets/proofs/crop_25_production_decision_matrix.png', 'Deployment recommendation matrix comparing CI width, flip rate, sparsity, grouping, and non-negativity.'],
    colab27b: ['Colab A100-80GB · Clef-27B Run Log', 'assets/proofs/colab_27b_landscape.png', 'Verified Stage 2 completion: 2,000 rows × 29 cols, 0 NaNs, 41.07 min on A100-80GB.'],
    rq4Plot: ['RQ4 Scaling Audit · 9B vs. 27B (6 Metrics)', '../r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png', 'Six-metric comparison proving 3× scaling boosts accuracy and spread while preserving collinearity.'],
    rq4Table: ['Faraway 3-Lever & Hardware Table (9B vs. 27B)', 'assets/proofs/crop_26_rq4_scaling_faraway_table.png', 'Exact side-by-side decomposition: σ̂ drops −5.9%, S_xx grows 1.54×, OLS CI −31%, 27B+Ridge CI −55.1%.'],
  };
  window.seminarCharts = charts;

  const pop = (key, label) =>
    `<button type="button" class="evidence-button" data-chart="${key}">${label} <span aria-hidden="true">↗</span></button>`;

  const chapters = [
    { label: 'Overview', start: 1 },
    { label: 'Data & Setup', start: 3 },
    { label: 'RQ1 Dummies', start: 6 },
    { label: 'RQ2 Halo & LINE', start: 10 },
    { label: 'RQ3 Remedies', start: 16 },
    { label: 'RQ4 Scaling', start: 21 },
  ];
  window.seminarChapters = chapters;

  const slides = [
    // 1. COVER
    {
      title: 'Multicollinearity & Halo Effect in Rubric Aggregation',
      theme: 'dark v3 premiere',
      content: `<div class="v3-cover-hero">
        <div>
          <p class="v3-cover-kicker">Statistical Modeling · Classical Diagnostics to RLVR</p>
          <h2 class="v3-cover-title">Same fit.<br>New winner.</h2>
          <p class="v3-cover-sub">A linear, proof-driven audit of <strong>dummy bias</strong>, <strong>judge-induced multicollinearity</strong>, and <strong>coefficient stability</strong> on 2,000 HelpSteer2 responses scored by Clef 9B &amp; 27B.</p>
          <div class="v3-cover-pills">
            <button type="button" class="primary" data-jump="2">Start story →</button>
            <button type="button" data-jump="3">Data</button>
            <button type="button" data-jump="6">RQ1 Dummies</button>
            <button type="button" data-jump="10">RQ2 Halo</button>
            <button type="button" data-jump="16">RQ3 Remedies</button>
            <button type="button" data-jump="21">RQ4 Scaling</button>
          </div>
        </div>
        <div class="anim-stage" aria-hidden="true">
          <svg viewBox="0 0 420 260">
            <defs><linearGradient id="covGrad" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#a1e3cb" stop-opacity="0.9"/><stop offset="100%" stop-color="#f1bc7d" stop-opacity="0.85"/></linearGradient></defs>
            <line x1="28" y1="130" x2="392" y2="130" stroke="#364a54" stroke-width="1"/>
            <line x1="210" y1="22" x2="210" y2="238" stroke="#364a54" stroke-width="1"/>
            <g transform="translate(210,130) rotate(-30)">
              <ellipse cx="0" cy="0" rx="158" ry="26" fill="none" stroke="#a1e3cb" stroke-opacity="0.35" stroke-width="1.4" class="pen-ring"/>
              <ellipse cx="0" cy="0" rx="116" ry="19" fill="none" stroke="#a1e3cb" stroke-opacity="0.58" stroke-width="1.4" class="pen-ring"/>
              <ellipse cx="0" cy="0" rx="74" ry="12" fill="none" stroke="#f1bc7d" stroke-opacity="0.85" stroke-width="1.8" class="pen-ring"/>
              <line x1="-130" y1="0" x2="130" y2="0" stroke="url(#covGrad)" stroke-width="1.5" stroke-dasharray="6 4" class="halo-pulse"/>
            </g>
            <circle cx="210" cy="130" r="6" fill="#f1bc7d" class="beta-slide-dot"/>
            <text x="372" y="122" fill="#9fb4ba" font-size="12" font-family="IBM Plex Mono, monospace">β₁</text>
            <text x="218" y="34" fill="#9fb4ba" font-size="12" font-family="IBM Plex Mono, monospace">β₂</text>
            <text x="24" y="246" fill="#a1e3cb" font-size="11" font-family="IBM Plex Mono, monospace">κ = ${d.SmallKappa || '12.98'} · VIF 5.5× · 3/10 OLS sign flips</text>
          </svg>
        </div>
      </div>
      <p class="slide-foot" style="color:#8da3a8">Click chapters above · Side mouse buttons (Back / Forward) &amp; arrow keys navigate · Press F for Full Screen</p>`,
    },

    // 2. PROBLEM & STAKES
    {
      title: 'Why coefficient signs matter more than RMSE',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <p class="v3-lead">Linear rubric aggregation combines 10 AI-judge scores into one scalar reward. A single flipped weight bends the ranking — even when overall test RMSE looks nearly identical.</p>
        <div class="v3-math-box">
          ${k('R_i = \\hat{\\beta}_0 + \\sum_{j=1}^{10} \\hat{\\beta}_j X_{ij}, \\qquad A_i = \\frac{R_i - \\mu_R}{\\sigma_R + \\varepsilon} \\quad \\Longrightarrow \\quad A_i(\\tilde{R}) = A_i(R)\\text{ for }\\tilde{R}_i = aR_i+b\\;(a>0,\\,\\varepsilon=0)', true)}
        </div>
        <div class="v3-cols three">
          <article class="v3-card">
            <span class="v3-eyebrow">Empirical Trigger</span>
            <div class="v3-kpi brick">${d.ClarityBeta || '-0.440'}</div>
            <p><strong>X5_clarity</strong> correlates <strong>${d.ClarityR || '+0.424'}</strong> with human helpfulness, yet OLS assigns a negative slope (p = 0.036).</p>
          </article>
          <article class="v3-card teal">
            <span class="v3-eyebrow">Scale Invariance</span>
            <div class="v3-kpi teal">Affine OK</div>
            <p>Adding a constant or multiplying all rewards by <em>a &gt; 0</em> preserves group-relative advantage order completely.</p>
          </article>
          <article class="v3-card brick">
            <span class="v3-eyebrow">Sign-Flip Hazard</span>
            <div class="v3-kpi brick">Rank Broken</div>
            <p>In a G = 4 group, negative clarity weight penalizes the clear answer (<strong>A = −0.32</strong>) and rewards the tangled one (<strong>+1.69</strong>).</p>
          </article>
        </div>
        <div class="v3-pills">
          ${pop('grpoObj', 'GRPO Eq. (3.1–3.2)')}
          ${pop('thm31', 'Theorem 3.1 proof')}
          ${pop('g4Flip', 'G = 4 flip table')}
          ${pop('ppoGrpo', 'PPO vs. GRPO TikZ')}
          ${pop('tikzGrpo', 'End-to-end TikZ pipeline')}
        </div>
      </div>
      <p class="slide-foot">Motivated by GRPO / RLVR reward modeling · Focus of this deck: classical multicollinearity &amp; dummy-variable diagnostics</p>`,
    },

    // 3. HELPSTEER2 & GROUND-TRUTH EVIDENCE
    {
      title: 'HelpSteer2: Why helpfulness is ground truth',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-r">
          <div class="v3-card teal" style="gap:0.75cqw">
            <span class="v3-eyebrow">arXiv:2406.08673 Evidence</span>
            <h3>3 empirical proofs from NVIDIA</h3>
            <ul>
              <li><strong>Overall usefulness:</strong> HelpSteer2 defines <em>helpfulness</em> (0–4) as the primary holistic rating — used directly without fabricating any synthetic target.</li>
              <li><strong>Low verbosity bias:</strong> Human annotator correlation between verbosity and helpfulness drops to <strong>r = 0.0600</strong>, resisting length-gaming.</li>
              <li><strong>RewardBench #1:</strong> Regression-to-preference pairs derived from ~10k HelpSteer2 pairs reached <strong>92.0%</strong> accuracy (June 2024 SOTA, CC-BY-4.0).</li>
            </ul>
            <p style="font-size:clamp(10px,1.02cqw,14px)">
              <a class="v3-foot-link" href="${refs.hfDataset}" target="_blank" rel="noopener">huggingface.co/datasets/nvidia/HelpSteer2 ↗</a><br>
              <a class="v3-foot-link" href="${refs.hsPaper}" target="_blank" rel="noopener">arXiv:2406.08673 (Wang et al., 2024) ↗</a>
            </p>
          </div>
          <div style="display:grid; gap:1cqw; min-width:0">
            <div class="v3-img-frame"><img src="assets/sources/helpsteer2-viewer.png" alt="Hugging Face Data Studio view of nvidia/HelpSteer2" style="max-height:20cqw"></div>
            <div class="v3-cols five" style="display:grid; grid-template-columns:repeat(5,1fr); gap:0.6cqw">
              <div class="v3-card" style="padding:0.55cqw; text-align:center"><span class="v3-eyebrow">Y = 0</span><strong>${d.HelpZero || '191'}</strong></div>
              <div class="v3-card" style="padding:0.55cqw; text-align:center"><span class="v3-eyebrow">Y = 1</span><strong>${d.HelpOne || '202'}</strong></div>
              <div class="v3-card" style="padding:0.55cqw; text-align:center"><span class="v3-eyebrow">Y = 2</span><strong>${d.HelpTwo || '256'}</strong></div>
              <div class="v3-card teal" style="padding:0.55cqw; text-align:center"><span class="v3-eyebrow">Y = 3</span><strong>${d.HelpThree || '554'}</strong></div>
              <div class="v3-card teal" style="padding:0.55cqw; text-align:center"><span class="v3-eyebrow">Y = 4</span><strong>${d.HelpFour || '797'}</strong></div>
            </div>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('helpsteerPaper', 'HelpSteer2 paper excerpt')}
          ${pop('helpsteerViewer', 'Full HF Data Studio capture')}
        </div>
      </div>
      <p class="slide-foot">N = ${d.SampleSize || '2,000'} stratified rows from 20,324 train rows · 4 auxiliary human_* labels reserved solely for RQ2B/RQ4 audits</p>`,
    },

    // 4. SYSTEM ONE JUDGE & ANTI-LEAKAGE
    {
      title: 'System One judge & anti-leakage boundary',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two">
          <div class="v3-card">
            <span class="v3-eyebrow">Cloudflare Clef · 1 Forward Pass</span>
            <div class="v3-brand-strip">
              <img src="assets/brands/cloudflare.png" alt="Cloudflare">
              <img src="assets/brands/clef.png" alt="Clef">
              <img src="assets/brands/huggingface.png" alt="Hugging Face">
              <img src="assets/brands/python.png" alt="Python">
              <img src="assets/brands/r.png" alt="R">
            </div>
            <p><strong>Stage 1 (9B):</strong> <code>Cloudflare/clef-flash</code> scores 10 rubrics (<code>X1..X10</code>) + <code>Task_Domain</code>.</p>
            <p><strong>Stage 2 (27B):</strong> Unload 9B, load <code>Cloudflare/clef</code> on A100-80GB to score <code>clef27b_X1..X10</code> on the exact same 2,000 rows.</p>
            ${k('X_j = \\sum_{k=0}^{4} k\\,p_{jk} \\in [0,4]', true)}
          </div>
          <div class="v3-card teal">
            <span class="v3-eyebrow">29 Columns · Zero Leakage</span>
            <table class="v3-table">
              <thead><tr><th>Block</th><th class="num">Cols</th><th>Role</th></tr></thead>
              <tbody>
                <tr><td><code>Y_true</code> (helpfulness)</td><td class="num">1</td><td>Target Y (0..4)</td></tr>
                <tr><td><code>X1..X10</code> + 2 categoricals</td><td class="num">12</td><td>Design X (→ 15 numeric)</td></tr>
                <tr><td><code>clef27b_X1..X10</code></td><td class="num">10</td><td>RQ4 scaling audit</td></tr>
                <tr class="hi-bad"><td><code>human_*</code>, ID, word_count</td><td class="num">6</td><td>BLOCKED from X (audit only)</td></tr>
              </tbody>
            </table>
            <p>Stratified 80/20 split (<code>seed = 42</code>): <strong>Train = ${d.TrainSize || '1,598'}</strong> · <strong>Test = ${d.TestSize || '402'}</strong>.</p>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('sys12', 'System Two vs. System One TikZ')}
          ${pop('lineage', 'Data lineage & 29-col split')}
          ${pop('pyR', 'Python / R boundary TikZ')}
          ${pop('csvPreview', 'Preprocessed CSV preview')}
          <a class="evidence-button" href="${refs.clefBlog}" target="_blank" rel="noopener">Clef launch blog ↗</a>
        </div>
      </div>
      <p class="slide-foot">Python extracts features strictly; R runs 100% of regressions, diagnostics, regularization &amp; bootstrap</p>`,
    },

    // 5. LINEAR 4-RQ ROADMAP
    {
      title: 'Linear roadmap: Four research questions',
      theme: 'v3 editorial',
      content: `<div class="v3-body center">
        <p class="v3-lead">Following the exact order of our statistical report — from categorical encoding to scaling audits. Click any card to jump directly.</p>
        <div class="v3-cols four">
          <button type="button" class="v3-card slate v3-roadmap-card" data-jump="6">
            <span class="v3-eyebrow">RQ1 · Slides 6–9</span>
            <h3>Dummy Bias &amp; Centering</h3>
            <p>Null-space trap, Partial F-test, Coding culprit (+0.373), Type I vs. III length trap, mean-centering fix.</p>
          </button>
          <button type="button" class="v3-card v3-roadmap-card" data-jump="10">
            <span class="v3-eyebrow">RQ2 · Slides 10–15</span>
            <h3>Halo, GVIF &amp; LINE</h3>
            <p>Faraway 3 levers, κ = 12.98, 2-var sign flip, shared-backbone proof, 4×4 human audit, 5 residual bands.</p>
          </button>
          <button type="button" class="v3-card teal v3-roadmap-card" data-jump="16">
            <span class="v3-eyebrow">RQ3 · Slides 16–20</span>
            <h3>Remedies &amp; Bootstrap</h3>
            <p>L₂/L₁/ENet geometry, Grouping Effect, df_eff, PCR blind spot, Pairs Bootstrap (R = 1,000), winner flip.</p>
          </button>
          <button type="button" class="v3-card brick v3-roadmap-card" data-jump="21">
            <span class="v3-eyebrow">RQ4 · Slides 21–22</span>
            <h3>9B → 27B Scaling</h3>
            <p>3× judge scaling lifts R² +34.4% and cuts 27B+Ridge CI −55.2%, yet leaves Halo &amp; 3/10 flips intact.</p>
          </button>
        </div>
      </div>
      <p class="slide-foot">All metrics exported by seminar/film/export_data.R · Every dense derivation opens in a scrollable pop-up</p>`,
    },

    // 6. RQ1: DUMMY VARIABLE TRAP
    {
      title: 'RQ1: Dummy Variable Trap (exact singularity)',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <p class="v3-lead">Including an intercept alongside all <strong>J = 4</strong> domain indicators creates an exact linear dependency — OLS normal equations have infinitely many solutions.</p>
        <div class="v3-math-box brick">
          ${k('D_{\\text{General}} + D_{\\text{Coding}} + D_{\\text{Math}} + D_{\\text{Creative}} = \\mathbf{1} \\iff \\mathbf{X}_{\\text{trap}}\\,\\mathbf{v} = \\mathbf{0}, \\quad \\mathbf{v} = (-1,\\,1,\\,1,\\,1,\\,1)^\\top', true)}
          ${k('\\operatorname{rank}(\\mathbf{X}_{\\text{trap}}) = 4 < 5, \\qquad \\lambda_{\\min}(\\mathbf{X}_{\\text{trap}}^\\top\\mathbf{X}_{\\text{trap}}) = 0, \\qquad \\hat{\\boldsymbol{\\beta}} + c\\mathbf{v}\\text{ gives identical }\\hat{\\mathbf{y}}', true)}
        </div>
        <div class="v3-cols two">
          <div class="v3-card brick">
            <span class="v3-eyebrow">Why det ≈ 4.22×10⁻⁴ ≠ 0?</span>
            <p>Floating-point roundoff (~10⁻¹⁵) gets multiplied by the large non-zero eigenvalues of <code>XᵀX</code> at <em>n = 1,598</em>. <strong>Rank = 4 &lt; 5</strong> and <code>NA</code> in <code>lm()</code> are the definitive proof.</p>
          </div>
          <div class="v3-card teal">
            <span class="v3-eyebrow">Fix: J − 1 Reference Coding</span>
            <p>Drop <code>General_QA</code> (Task_Domain, 3 dummies) and <code>Short</code> (Response_Length_Tier, 2 dummies) into the intercept <code>β₀</code>. Full rank restored: <strong>1 + 10 + 3 + 2 = 16</strong> parameters.</p>
          </div>
        </div>
        <div class="v3-pills">${pop('dummyTrap', 'Full null-space proof')}</div>
      </div>
      <p class="slide-foot">Verified in r_analysis/01_dummy_and_diagnostics.R · Reference levels: General_QA &amp; Short</p>`,
    },

    // 7. RQ1: PARTIAL F & DOMAIN SHIFT CULPRIT
    {
      title: 'RQ1: Partial F-test finds the Coding culprit',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-math-box">
          ${k('F = \\frac{(\\text{RSS}_R - \\text{RSS}_F)/(df_R - df_F)}{\\text{RSS}_F / df_F} \\sim F_{df_R - df_F,\\,df_F} \\qquad \\text{(Golden Rule: test categorical blocks jointly, never drop 1 level by }t\\text{-test)}', true)}
        </div>
        <div class="v3-cols two-wide-l">
          <div class="v3-table-wrap">
            <table class="v3-table">
              <thead><tr><th>Dummy Level (vs. Reference)</th><th class="num">β̂</th><th class="num">SE</th><th class="num">p-value</th><th class="num">95% CI</th></tr></thead>
              <tbody>
                <tr class="hi-bad"><td>Task_Domain: Coding</td><td class="num">${d.CodingBeta || '+0.373'}</td><td class="num">0.075</td><td class="num">6.23e-7</td><td class="num">[${d.CodingLow || '0.227'}, ${d.CodingHigh || '0.520'}]</td></tr>
                <tr><td>Task_Domain: Math_Reasoning</td><td class="num">−0.114</td><td class="num">0.111</td><td class="num">0.3030</td><td class="num">[−0.332, 0.103]</td></tr>
                <tr><td>Task_Domain: Creative_Writing</td><td class="num">+0.082</td><td class="num">0.078</td><td class="num">0.2950</td><td class="num">[−0.071, 0.235]</td></tr>
                <tr><td>Length_Tier: Medium (vs. Short)</td><td class="num">+0.191</td><td class="num">0.082</td><td class="num">0.0195</td><td class="num">[0.031, 0.352]</td></tr>
                <tr><td>Length_Tier: Verbose (vs. Short)</td><td class="num">+0.151</td><td class="num">0.092</td><td class="num">0.1020</td><td class="num">[−0.030, 0.332]</td></tr>
              </tbody>
            </table>
          </div>
          <div class="v3-card brick">
            <span class="v3-eyebrow">Block Test · Task_Domain</span>
            <div class="v3-kpi brick">F = ${d.DomainF || '10.45'}</div>
            <p><strong>p = ${d.DomainPMantissa || '8.32'}×10<sup>${d.DomainPExponent || '-7'}</sup></strong> (df = 3, 1582). Holding all 10 rubrics constant, Clef-9B systematically <strong>under-scores Coding</strong> relative to human helpfulness by <strong>${d.CodingBeta || '+0.373'}</strong> points.</p>
            <p style="font-size:clamp(10px,1.02cqw,14px)">Practical variance gain: <strong>+${d.DomainGain || '1.94'}%</strong> (${d.DomainResidual || '98.06'}% residual remains in rubrics).</p>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('partialF', 'Partial F proof & Golden Rule')}
          ${pop('type13', 'Full dummy & ANOVA tables')}
        </div>
      </div>
      <p class="slide-foot">Dropping non-significant Math or Creative levels merges them silently into General_QA, biasing β₀ and every remaining contrast</p>`,
    },

    // 8. RQ1: LENGTH BIAS TRAP (TYPE I VS TYPE III)
    {
      title: 'RQ1: Type I vs. Type III unmasks the length trap',
      theme: 'v3 editorial',
      content: `<div class="v3-body center">
        <p class="v3-lead">With unbalanced observational groups, sequential <strong>Type I SS</strong> credits shared rubric variance to whichever block sits first in the formula. Marginal <strong>Type III SS</strong> matches the Partial F-test.</p>
        <div class="v3-card" style="gap:1cqw">
          <span class="v3-eyebrow">Response_Length_Tier F-Statistic</span>
          <div class="v3-bars">
            <div class="v3-bar-row">
              <strong>Type I (First)</strong>
              <div class="v3-bar-track"><div class="v3-bar-fill brick" style="--bar-w:95%"></div></div>
              <span><strong>${d.TypeOneLengthF || '28.13'}</strong> (p=9.91e-13)</span>
            </div>
            <div class="v3-bar-row">
              <strong>Type III (Marginal)</strong>
              <div class="v3-bar-track"><div class="v3-bar-fill teal" style="--bar-w:9.7%"></div></div>
              <span><strong>${d.TypeThreeLengthF || '2.74'}</strong> (p=${d.TypeThreeLengthP || '0.065'})</span>
            </div>
          </div>
        </div>
        <div class="v3-cols two">
          <div class="v3-card brick">
            <span class="v3-eyebrow">Sequential Trap (Type I)</span>
            <p>Putting <code>Response_Length_Tier</code> first falsely screams massive length bias because length correlates strongly with completeness and depth.</p>
          </div>
          <div class="v3-card teal">
            <span class="v3-eyebrow">Correct Audit (Type III)</span>
            <p>Controlling for all 10 rubrics via <code>car::Anova(..., type = 3)</code> collapses the block F from 28.13 to <strong>2.74 (borderline, p = 0.065)</strong>.</p>
          </div>
        </div>
        <div class="v3-pills">${pop('type13', 'Full Type I vs. Type III table')}</div>
      </div>
      <p class="slide-foot">Rule for observational regression: always report Type III SS / Partial F-test, never order-dependent Type I SS</p>`,
    },

    // 9. RQ1: MEAN-CENTERING PROOF
    {
      title: 'RQ1: Mean-centering kills structural collinearity',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-math-box teal">
          ${k('\\operatorname{Cov}(D_k,\\,X_4 D_k) = p_k(1 - p_k)\\,\\bar{X}_4 \\neq 0 \\quad (\\bar{X}_4 = 2.561) \\qquad \\xrightarrow{X_4^{(c)} = X_4 - \\bar{X}_4} \\qquad \\operatorname{Cov}\\bigl(D_k,\\,X_4^{(c)} D_k\\bigr) = 0', true)}
          ${k('\\delta_k D_k + \\theta_k X_4 D_k = \\underbrace{(\\delta_k + \\theta_k \\bar{X}_4)}_{\\delta_k^{(c)}} D_k + \\theta_k X_4^{(c)} D_k \\qquad (R^2,\\,\\hat{\\mathbf{y}},\\,\\hat{\\theta}_k\\text{ strictly invariant})', true)}
        </div>
        <div class="v3-cols two">
          <div class="v3-card">
            <span class="v3-eyebrow">Task_Domain GVIF<sub>adj</sub></span>
            <div class="v3-bars">
              <div class="v3-bar-row"><span>Raw X₄</span><div class="v3-bar-track"><div class="v3-bar-fill brick" style="--bar-w:96%"></div></div><strong>${d.DomainGvifRaw || '4.825'}</strong></div>
              <div class="v3-bar-row"><span>Centered</span><div class="v3-bar-track"><div class="v3-bar-fill teal" style="--bar-w:22%"></div></div><strong>${d.DomainGvifCentered || '1.102'}</strong></div>
            </div>
          </div>
          <div class="v3-card teal">
            <span class="v3-eyebrow">X₄ : Task_Domain Interaction GVIF<sub>adj</sub></span>
            <div class="v3-bars">
              <div class="v3-bar-row"><span>Raw X₄</span><div class="v3-bar-track"><div class="v3-bar-fill brick" style="--bar-w:95%"></div></div><strong>${d.RawInteraction || '4.75'}</strong></div>
              <div class="v3-bar-row"><span>Centered</span><div class="v3-bar-track"><div class="v3-bar-fill teal" style="--bar-w:24%"></div></div><strong>${d.CenteredInteraction || '1.20'}</strong></div>
            </div>
          </div>
        </div>
        <p class="v3-lead">Interaction block itself is non-significant (<strong>F = 1.734, p = 0.158</strong>), so we keep the clean additive main-effects model for RQ2–RQ4.</p>
        <div class="v3-pills">${pop('centering', 'Full algebraic proof & slope geometry')}</div>
      </div>
      <p class="slide-foot">Mean-centering removes artificial intercept-slope collinearity (raw GVIF 12,623 → 1.79) without altering fit</p>`,
    },

    // 10. RQ2: INTERACTIVE COLLINEARITY & FARAWAY DECOMPOSITION
    {
      title: 'RQ2: How collinearity inflates coefficient variance',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-math-box">
          ${k('\\operatorname{Var}(\\hat{\\beta}_j) = \\sigma^2 \\cdot \\underbrace{\\frac{1}{1 - R_j^2}}_{\\text{VIF}_j} \\cdot \\frac{1}{S_{xx,j}} = \\frac{\\sigma^2 \\cdot \\text{VIF}_j}{S_{xx,j}}', true)}
        </div>
        <div class="v3-vif-demo" data-demo="vif">
          <canvas width="760" height="460" aria-label="Projection of predictor x_j onto the span of other predictors"></canvas>
          <div class="v3-card" style="gap:0.85cqw">
            <span class="v3-eyebrow">Interactive Rⱼ² Projection</span>
            <label for="aux-fit" style="font-size:clamp(11px,1.15cqw,16px)"><strong>Rⱼ² explained by other rubrics:</strong> <output>50%</output></label>
            <input id="aux-fit" type="range" min="10" max="95" value="50" step="1">
            <div class="v3-seg vif-presets">
              <button type="button" data-fit="50" aria-pressed="true">50% (2×)</button>
              <button type="button" data-fit="90" aria-pressed="false">90% (10×)</button>
              <button type="button" data-fit="94" aria-pressed="false">94% (16.7×)</button>
            </div>
            <div class="v3-kpi brick" data-vif-output>2×</div>
            <p data-residual-story>50% unique variance remains after projecting onto the other rubrics.</p>
          </div>
        </div>
        <div class="v3-pills">${pop('farawayVar', 'Faraway Ch. 7 variance box')}</div>
      </div>
      <p class="slide-foot">X2_relevance reaches Rⱼ² = 0.938 (VIF = 16.06) — leaving barely 6.2% unique variation to identify its weight</p>`,
    },

    // 11. RQ2: GVIF, SVD KAPPA & ANIMATED CONTOUR CANYON
    {
      title: 'RQ2: GVIF & SVD condition number morph the loss valley',
      theme: 'dark v3',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-l" data-demo="contour" data-contour="clef">
          <div class="anim-stage">
            <svg viewBox="0 0 440 260" aria-label="Animated RSS contour morphing between Human and Clef-9B">
              <line x1="26" y1="130" x2="414" y2="130" stroke="#31464f" stroke-width="1"/>
              <line x1="220" y1="18" x2="220" y2="242" stroke="#31464f" stroke-width="1"/>
              <ellipse cx="220" cy="130" rx="108" ry="86" fill="none" stroke-opacity="0.38" stroke-width="1.6" class="contour-ellipse"/>
              <ellipse cx="220" cy="130" rx="72" ry="57" fill="none" stroke-opacity="0.62" stroke-width="1.8" class="contour-ellipse"/>
              <ellipse cx="220" cy="130" rx="38" ry="30" fill="none" stroke-opacity="0.92" stroke-width="2" class="contour-ellipse"/>
              <circle cx="220" cy="130" r="6.5" fill="#f1bc7d" class="beta-slide-dot"/>
              <text x="392" y="122" fill="#adc5ca" font-size="12" font-family="IBM Plex Mono, monospace">β₁</text>
              <text x="228" y="30" fill="#adc5ca" font-size="12" font-family="IBM Plex Mono, monospace">β₂</text>
            </svg>
            <div class="v3-seg">
              <button type="button" data-mode="0" aria-pressed="false">Human Baseline (κ = 1.76)</button>
              <button type="button" data-mode="1" aria-pressed="true">Clef-9B (κ = ${d.SmallKappa || '12.98'})</button>
            </div>
          </div>
          <div style="display:grid; gap:1cqw">
            <div class="v3-math-box">
              ${k('\\text{GVIF}_{\\text{adj}} = \\left(\\frac{\\det R_{11}\\det R_{22}}{\\det R}\\right)^{\\frac{1}{2\\cdot Df}}, \\quad \\kappa(\\tilde{X}) = \\frac{\\sigma_{\\max}}{\\sigma_{\\min}}', true)}
            </div>
            <div class="v3-card brick">
              <span class="v3-eyebrow">Global Instability</span>
              <p data-contour-copy>Clef-9B (κ = 12.98): steep walls compress the optimum into a flat canyon; tiny noise in y slides β̂ across zero.</p>
              <p><strong>Highest GVIF<sub>adj</sub>:</strong> X2_relevance <strong>4.01</strong> (VIF<sub>eq</sub> = 16.06) · X3_coherence <strong>3.73</strong> (13.89) · Dummies stay safe (<strong>1.09–1.18</strong>).</p>
            </div>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('gvif', 'GVIF ellipsoid & full table')}
          ${pop('kappaLadder', 'SVD κ ladder (Human → 9B → 27B)')}
        </div>
      </div>
      <p class="slide-foot" style="color:#8da3a8">Click toggle or press Next to morph the RSS bowl into the collinear canyon · Strongest predictor angle = ${d.StrongAngle || '21.69'}°</p>`,
    },

    // 12. RQ2: CLOSED-FORM SIGN-FLIP PARADOX
    {
      title: 'RQ2: Exact 2-variable condition for OLS sign flips',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-math-box brick">
          ${k('\\begin{pmatrix}1 & r_{12}\\\\ r_{12} & 1\\end{pmatrix}\\begin{pmatrix}\\hat{\\beta}_1\\\\ \\hat{\\beta}_2\\end{pmatrix} = \\begin{pmatrix}r_{y1}\\\\ r_{y2}\\end{pmatrix} \\implies \\hat{\\beta}_2 = \\frac{r_{y2} - r_{12}\\,r_{y1}}{1 - r_{12}^2} < 0 \\iff r_{y2} < r_{12}\\,r_{y1}', true)}
        </div>
        <p class="v3-lead">When Halo pushes <strong>r₁₂ → 0.93</strong>, any rubric with slightly smaller marginal correlation flips negative to "cancel out" its neighbor. <strong>3 of 10</strong> Clef-9B rubrics flip sign:</p>
        <div class="v3-table-wrap">
          <table class="v3-table">
            <thead><tr><th>Flipped Rubric (Clef-9B Train)</th><th class="num">Marginal r(X, Y)</th><th class="num">OLS β̂</th><th class="num">p-value</th><th>Consequence</th></tr></thead>
            <tbody>
              <tr class="hi-bad"><td><code>X5_clarity</code></td><td class="num">${d.ClarityR || '+0.424'}</td><td class="num">${d.ClarityBeta || '-0.440'}</td><td class="num">0.036</td><td>Penalizes clear answers</td></tr>
              <tr class="hi-bad"><td><code>X4_depth</code></td><td class="num">+0.371</td><td class="num">−0.132</td><td class="num">0.226</td><td>Negative despite +r</td></tr>
              <tr class="hi-bad"><td><code>X7_completeness</code></td><td class="num">+0.413</td><td class="num">−0.109</td><td class="num">0.497</td><td>Unstable cancellation</td></tr>
            </tbody>
          </table>
        </div>
        <div class="v3-pills">
          ${pop('signFlip2v', 'Full 2-var algebraic proof')}
          ${pop('heatmap10', '10×10 correlation heatmap (max 0.929)')}
        </div>
      </div>
      <p class="slide-foot">Pairwise max |r| = 0.929 (X2_relevance ↔ X6_instruction_following) · Mean |r| = 0.694 across 45 rubric pairs</p>`,
    },

    // 13. RQ2: SHARED-BACKBONE HALO PROOF
    {
      title: 'RQ2: Why Clef generates Halo (shared backbone)',
      theme: 'dark v3',
      content: `<div class="v3-body">
        <div class="v3-math-box">
          ${k('X_j = \\mathbf{w}_j^\\top \\mathbf{h}(x,y) + \\epsilon_j \\implies \\boldsymbol{\\Sigma}_X = \\mathbf{W}\\boldsymbol{\\Sigma}_h\\mathbf{W}^\\top + \\mathbf{D}_\\epsilon, \\qquad \\operatorname{Corr}(X_j, X_k) \\approx \\frac{\\lambda_1 (\\mathbf{w}_j^\\top\\mathbf{u}_1)(\\mathbf{w}_k^\\top\\mathbf{u}_1)}{\\sqrt{\\operatorname{Var}(X_j)\\operatorname{Var}(X_k)}} \\gg 0', true)}
        </div>
        <div class="anim-stage">
          <svg viewBox="0 0 760 215" aria-label="Animated latent Halo signal pulsing into 10 rubrics">
            <rect x="18" y="72" width="128" height="70" rx="8" fill="#1b2a34" stroke="#6c818a" stroke-width="1.5"/>
            <text x="82" y="103" text-anchor="middle" fill="#ecf5f6" font-size="13" font-weight="700">(prompt, resp)</text>
            <text x="82" y="122" text-anchor="middle" fill="#9fb4ba" font-size="11">1 forward pass</text>
            <ellipse cx="290" cy="107" rx="92" ry="52" fill="#162936" stroke="#a1e3cb" stroke-width="2.2"/>
            <text x="290" y="99" text-anchor="middle" fill="#a1e3cb" font-size="14" font-weight="700">Shared h(x, y)</text>
            <text x="290" y="119" text-anchor="middle" fill="#f1bc7d" font-size="11.5">Dominant axis u₁ (Halo)</text>
            <line x1="146" y1="107" x2="196" y2="107" stroke="#a1e3cb" stroke-width="2.2" class="halo-pulse"/>
            <g font-size="12" font-family="IBM Plex Mono, monospace">
              <line x1="382" y1="90" x2="488" y2="36" stroke="#a1e3cb" stroke-width="2" class="halo-pulse"/>
              <line x1="382" y1="100" x2="488" y2="82" stroke="#a1e3cb" stroke-width="2" class="halo-pulse"/>
              <line x1="382" y1="112" x2="488" y2="132" stroke="#f1bc7d" stroke-width="2.4" class="halo-pulse"/>
              <line x1="382" y1="122" x2="488" y2="180" stroke="#a1e3cb" stroke-width="2" class="halo-pulse"/>
              <rect x="492" y="16" width="146" height="36" rx="6" fill="#142b2a" stroke="#a1e3cb"/><text x="565" y="38" text-anchor="middle" fill="#ecf5f6">X₁ correctness</text>
              <rect x="492" y="64" width="146" height="36" rx="6" fill="#142b2a" stroke="#a1e3cb"/><text x="565" y="86" text-anchor="middle" fill="#ecf5f6">X₃ coherence</text>
              <rect x="492" y="114" width="146" height="36" rx="6" fill="#2e2018" stroke="#f1bc7d"/><text x="565" y="136" text-anchor="middle" fill="#f1bc7d">X₄ depth (+verb)</text>
              <rect x="492" y="162" width="146" height="36" rx="6" fill="#142b2a" stroke="#a1e3cb"/><text x="565" y="184" text-anchor="middle" fill="#ecf5f6">X₁₀ tone (X₂..X₉)</text>
            </g>
            <text x="698" y="96" text-anchor="middle" fill="#f1bc7d" font-size="13" font-weight="700">PC1 = 49.4%</text>
            <text x="698" y="115" text-anchor="middle" fill="#adc5ca" font-size="10.5">All 10 loadings</text>
            <text x="698" y="130" text-anchor="middle" fill="#adc5ca" font-size="10.5">same sign</text>
          </svg>
        </div>
        <div class="v3-pills">
          ${pop('sharedBB', 'Full proof + Fig. 8.3')}
          ${pop('tikzDag', 'TikZ causal Halo DAG')}
        </div>
      </div>
      <p class="slide-foot" style="color:#8da3a8">Simultaneous scoring shares one latent vector h(x, y) — explaining both PC1 dominance (49.4%) and uniform positive |r|</p>`,
    },

    // 14. RQ2B: NATURAL VS JUDGE HALO (4x4 AUDIT)
    {
      title: 'RQ2B: Natural vs. judge-induced Halo (4×4 audit)',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-r">
          <div style="display:grid; gap:1cqw">
            <div class="v3-card teal">
              <span class="v3-eyebrow">Matched 4-Rubric Control</span>
              <table class="v3-table">
                <thead><tr><th>Metric</th><th class="num">Human</th><th class="num">Clef-9B</th></tr></thead>
                <tbody>
                  <tr><td>Mean |r|</td><td class="num">0.195</td><td class="num">0.627</td></tr>
                  <tr class="hi-bad"><td>Max VIF</td><td class="num">${d.MatchHumanVif || '1.34'}</td><td class="num">${d.MatchJudgeVif || '7.34'} (${d.VifRatio || '5.5'}×)</td></tr>
                  <tr><td>Condition κ</td><td class="num">1.76</td><td class="num">5.64 (3.2×)</td></tr>
                  <tr><td>Sign flips</td><td class="num">0 / 4</td><td class="num">1 / 4</td></tr>
                </tbody>
              </table>
            </div>
            <div class="v3-card brick">
              <span class="v3-eyebrow">Length-as-Depth Conflation</span>
              <p><strong>X4_depth</strong> correlates equally with <code>human_verbosity</code> (<strong>+0.365</strong>) and <code>human_complexity</code> (<strong>+0.365</strong>) — even though human verbosity barely tracks helpfulness (<em>r = 0.0600</em>).</p>
            </div>
          </div>
          <div class="v3-img-frame tall"><img src="../r_analysis/outputs/fig02_discriminant_validity.png" alt="4x4 Discriminant Validity matrix between human and Clef-9B rubrics"></div>
        </div>
        <div class="v3-pills">${pop('matchedDisc', 'Expand 4×4 matrix')}</div>
      </div>
      <p class="slide-foot">4×4 Discriminant Gap (diagonal − off-diagonal) = ${d.Gap || '+0.104'} on Clef-9B · Note: complexity &amp; verbosity are bell-shaped style traits</p>`,
    },

    // 15. RQ2: FARAWAY LINE & 5 PARALLEL RESIDUAL BANDS
    {
      title: 'RQ2: 5 residual bands justify Pairs Bootstrap',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-l">
          <div class="v3-img-frame tall"><img src="assets/charts/seminar_residuals.png" alt="Faraway Residuals vs Fitted 5 parallel diagonal stripes and Normal Q-Q plot"></div>
          <div style="display:grid; gap:1cqw">
            <div class="v3-card">
              <span class="v3-eyebrow">Why 5 Diagonal Stripes?</span>
              <p><code>Y_true ∈ {0, 1, 2, 3, 4}</code> is discrete integer data, so <code>e = Y − Ŷ</code> lies strictly on 5 parallel lines. Normality is impossible in small samples.</p>
            </div>
            <div class="v3-card teal">
              <span class="v3-eyebrow">Bridge to RQ3B</span>
              <p><strong>CLT (n = ${d.TrainSize || '1,598'})</strong> keeps OLS <em>t/F</em> tests serviceable, yet parametric SE misleads: <strong>X5_clarity</strong> shows <em>p = 0.036</em> while Pairs Bootstrap 95% CI <strong>[${d.ClarityLow || '-0.891'}, ${d.ClarityHigh || '+0.035'}]</strong> crosses zero.</p>
            </div>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('lineHat', 'LINE assumptions + Hat matrix H')}
          ${pop('resLookup', '4 classic residual patterns')}
        </div>
      </div>
      <p class="slide-foot">H = X(XᵀX)⁻¹Xᵀ · Var(e_i) = σ²(1 − h_ii) · Non-parametric Pairs Bootstrap (R = 1,000) drops normality &amp; homoscedasticity assumptions</p>`,
    },

    // 16. RQ3: ANIMATED PENALTY GEOMETRY
    {
      title: 'RQ3: Constraint geometry — L₂ vs. L₁ vs. Elastic Net',
      theme: 'dark v3',
      content: `<div class="v3-body">
        <p class="v3-lead">By Lagrange duality, shrinking coefficients restricts (β₁, β₂) inside a geometric ball. <strong>Shape</strong> decides whether redundant rubrics shrink smoothly or drop to exact zero.</p>
        <div class="v3-cols three">
          <div class="anim-stage" style="text-align:center">
            <svg viewBox="0 0 220 185"><line x1="18" y1="100" x2="202" y2="100" stroke="#364a54"/><line x1="110" y1="16" x2="110" y2="176" stroke="#364a54"/><circle cx="110" cy="100" r="52" fill="#2249be33" stroke="#7ea8ff" stroke-width="2.5" class="pen-ring"/><ellipse cx="152" cy="54" rx="44" ry="20" transform="rotate(-32 152 54)" fill="none" stroke="#f1bc7d" stroke-width="1.6" stroke-dasharray="5 4" class="halo-pulse"/><circle cx="144" cy="62" r="4.5" fill="#a1e3cb"/></svg>
            <strong style="color:#a1e3cb">Ridge (L₂: β₁² + β₂² ≤ t)</strong>
            <small style="color:#adc5ca">Smooth circle → never exact 0</small>
          </div>
          <div class="anim-stage" style="text-align:center">
            <svg viewBox="0 0 220 185"><line x1="18" y1="100" x2="202" y2="100" stroke="#364a54"/><line x1="110" y1="16" x2="110" y2="176" stroke="#364a54"/><polygon points="110,44 166,100 110,156 54,100" fill="#1c5c4744" stroke="#a1e3cb" stroke-width="2.5" class="pen-ring"/><ellipse cx="174" cy="62" rx="44" ry="20" transform="rotate(-32 174 62)" fill="none" stroke="#f1bc7d" stroke-width="1.6" stroke-dasharray="5 4" class="halo-pulse"/><circle cx="166" cy="100" r="4.8" fill="#f1bc7d"/></svg>
            <strong style="color:#f1bc7d">Lasso (L₁: |β₁| + |β₂| ≤ t)</strong>
            <small style="color:#adc5ca">Sharp corner → exact sparsity</small>
          </div>
          <div class="anim-stage" style="text-align:center">
            <svg viewBox="0 0 220 185"><line x1="18" y1="100" x2="202" y2="100" stroke="#364a54"/><line x1="110" y1="16" x2="110" y2="176" stroke="#364a54"/><path d="M110,46 Q150,64 164,100 Q150,136 110,154 Q70,136 56,100 Q70,64 110,46 Z" fill="#9e412033" stroke="#f1bc7d" stroke-width="2.5" class="pen-ring"/><ellipse cx="158" cy="58" rx="42" ry="18" transform="rotate(-32 158 58)" fill="none" stroke="#a1e3cb" stroke-width="1.6" stroke-dasharray="5 4" class="halo-pulse"/><circle cx="148" cy="70" r="4.5" fill="#a1e3cb"/></svg>
            <strong style="color:#f4f6f0">Elastic Net (α = 0.5)</strong>
            <small style="color:#adc5ca">Corners + strictly convex edges</small>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('fiveObj', 'Unified 5-model objectives')}
          ${pop('penGeom', 'Constraint geometry proof')}
        </div>
      </div>
      <p class="slide-foot" style="color:#8da3a8">glmnet minimizes (1/2n)‖y − β₀ − Xβ‖² + λ[(1−α)/2‖β‖₂² + α‖β‖₁]</p>`,
    },

    // 17. RQ3: GROUPING EFFECT & EFFECTIVE DF
    {
      title: 'RQ3: Grouping Effect & effective degrees of freedom',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two">
          <div class="v3-card">
            <span class="v3-eyebrow">Zou &amp; Hastie (2005) Grouping Bound</span>
            ${k('|\\hat{\\beta}_j - \\hat{\\beta}_k| \\le \\frac{\\|\\mathbf{y}\\|_2}{n\\,\\lambda_2}\\sqrt{2(1 - \\rho_{jk})}', true)}
            <p>As <strong>ρ<sub>jk</sub> → 1</strong>, Elastic Net pulls correlated rubrics together instead of dropping one arbitrarily (e.g., <code>X2_relevance</code> &amp; <code>X6_instruction</code>, <em>r = 0.929</em>: Lasso 0.090/0.159 → ENet <strong>0.116/0.150</strong>).</p>
          </div>
          <div class="v3-card teal">
            <span class="v3-eyebrow">Trace-Based Effective df</span>
            ${k('df_{\\text{eff}}(\\lambda) = 1 + \\sum_{j=1}^p \\frac{d_j^2}{d_j^2 + n\\lambda}', true)}
            <p>At <em>n = 1,598</em>, BIC penalizes complexity by <strong>ln(1,598) = 7.38</strong> (3.7× heavier than AIC's 2):</p>
            <ul>
              <li><strong>AIC / C<sub>p</sub> winner:</strong> Ridge (<code>df = 12.20</code>)</li>
              <li><strong>BIC winner:</strong> Elastic Net (<code>df = 10.31</code>, BIC 422.86)</li>
            </ul>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('enetGroup', 'Grouping theorem + top-5 table')}
          ${pop('dfEff', 'df_eff, AIC, BIC & Mallows Cp')}
        </div>
      </div>
      <p class="slide-foot">Lasso df_eff = 1 + |A| = 11 (1 intercept + 5 kept rubrics + 5 categorical dummies, zeroing 5/10 rubrics)</p>`,
    },

    // 18. RQ3A: 5-MODEL BENCHMARK & PCR BLIND SPOT
    {
      title: 'RQ3A: 5-model CV benchmark & PCR’s blind spot',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-l">
          <div class="v3-img-frame tall"><img src="../r_analysis/outputs/fig05_pcr_scree.png" alt="PCR Scree Plot and 10-Fold CV-RMSEP"></div>
          <div style="display:grid; gap:0.85cqw">
            <div class="v3-card teal">
              <span class="v3-eyebrow">10-Fold CV Benchmark (n = 1,598 / 402)</span>
              <table class="v3-table">
                <thead><tr><th>Model</th><th class="num">df<sub>eff</sub></th><th class="num">Test R²</th><th class="num">BIC</th></tr></thead>
                <tbody>
                  <tr><td>OLS (Full)</td><td class="num">16.00</td><td class="num">0.2105</td><td class="num">452.65</td></tr>
                  <tr><td>Ridge (α = 0)</td><td class="num">12.20</td><td class="num">${d.SmallRidge || '0.213'}</td><td class="num">AIC/C<sub>p</sub> win</td></tr>
                  <tr class="hi-good"><td>Lasso (α = 1)</td><td class="num">11.00</td><td class="num">${d.LassoRsq || '0.217'}</td><td class="num">Best R²</td></tr>
                  <tr class="hi-good"><td>Elastic Net (0.5)</td><td class="num">10.31</td><td class="num">${d.EnetRsq || '0.216'}</td><td class="num">422.86 ★</td></tr>
                  <tr class="hi-bad"><td>PCR (${d.Components || '13'}/${d.MaxComponents || '15'} PCs)</td><td class="num">14.00</td><td class="num">0.212</td><td class="num">Blind to Y</td></tr>
                </tbody>
              </table>
            </div>
            <div class="v3-card brick">
              <span class="v3-eyebrow">Why PCR Fails Here</span>
              <p>Unsupervised PCA ignores <strong>Y</strong>, forcing CV to keep <strong>13 of 15 PCs</strong>. <strong>PC1</strong> (49.4%) = Halo · <strong>PC2</strong> (10.8%) = Length &amp; Style (NOT depth) · <strong>PC3</strong> (9.3%) = Coding vs. Creative.</p>
            </div>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('pcrBack', 'PCR back-projection (err 2.665e-15)')}
          ${pop('pcLoad', 'PC1–PC3 loadings table')}
          ${pop('ridgePath', 'Ridge path')}
          ${pop('lassoPath', 'Lasso path')}
          ${pop('pcrScree', 'PCR scree plot')}
        </div>
      </div>
      <p class="slide-foot">Lasso prunes 5/10 rubrics (X4_depth, X5_clarity, X7_completeness, X8_conciseness, X10_tone) while topping Test R²</p>`,
    },

    // 19. RQ3B: PAIRS BOOTSTRAP FOREST
    {
      title: 'RQ3B: Pairs Bootstrap exposes Ridge’s hidden flips',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols two-wide-l">
          <div class="v3-img-frame tall"><img src="assets/charts/seminar_bootstrap.png" alt="Bootstrap 95% confidence interval forest plot for OLS, Ridge, and Lasso"></div>
          <div style="display:grid; gap:1cqw">
            <div class="v3-card">
              <span class="v3-eyebrow">R = ${d.resamples || '1,000'} Resamples · Mean Flip Rate</span>
              <div class="v3-bars">
                <div class="v3-bar-row"><span>OLS</span><div class="v3-bar-track"><div class="v3-bar-fill brick" style="--bar-w:92%"></div></div><strong>${d.OlsFlipExact || '36.39'}%</strong></div>
                <div class="v3-bar-row"><span>Ridge</span><div class="v3-bar-track"><div class="v3-bar-fill" style="--bar-w:73%"></div></div><strong>${d.RidgeFlipExact || '28.82'}%</strong></div>
                <div class="v3-bar-row"><span>Lasso</span><div class="v3-bar-track"><div class="v3-bar-fill teal" style="--bar-w:12%"></div></div><strong>${d.LassoFlip || '4.62'}%</strong></div>
              </div>
            </div>
            <div class="v3-card brick">
              <span class="v3-eyebrow">Crucial Nuance</span>
              <p>Standard Ridge slashes 95% CI width by <strong>−${d.RidgeWidthDrop || '41.3'}%</strong>, yet still flips <code>X5_clarity</code> (<strong>${d.RidgeClarityFlip || '90.8'}%</strong>) and <code>X4_depth</code> (<strong>${d.RidgeDepthFlip || '82.2'}%</strong>). Variance reduction ≠ sign safety.</p>
            </div>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('bootMath', 'Bootstrap TikZ & SE / CI / Flip formulas')}
          ${pop('tikzRemedy', 'TikZ remedy workflow')}
        </div>
      </div>
      <p class="slide-foot">Lasso zeroes exact 0s (not counted as flips), lowering mean flip rate 7.9× vs. OLS (36.39% → 4.62%)</p>`,
    },

    // 20. RQ3B: INTERACTIVE WINNER FLIP & SHIP RULE
    {
      title: 'Interactive: Same fit, new winner — and what to ship',
      theme: 'v3 editorial',
      content: `<div class="v3-body" data-demo="reward">
        <div class="v3-seg">
          <button type="button" data-mode="0" aria-pressed="true">Healthy weights</button>
          <button type="button" data-mode="1" aria-pressed="false">Real OLS flip (β₅ = −0.440)</button>
          <button type="button" data-mode="2" aria-pressed="false">Real Lasso pruned (β₅ = 0)</button>
        </div>
        <div class="v3-reward-banner" data-reward-banner data-state="ok">Winner: Answer A · Healthy weights</div>
        <div class="v3-reward-grid">
          <article class="v3-reward-card" data-reward-card>
            <span class="v3-eyebrow">Answer A · Clear &amp; accurate</span>
            <small>X₁ = 3.6 · X₅ = 3.9</small>
            <div class="v3-kpi cobalt" data-r>2.40</div>
            <p>Advantage = <strong data-a>+1.21</strong></p>
            <div class="v3-reward-bar"><i data-bar style="width:88%"></i></div>
          </article>
          <article class="v3-reward-card" data-reward-card>
            <span class="v3-eyebrow">Answer B · Verbose &amp; tangled</span>
            <small>X₁ = 3.4 · X₅ = 1.4</small>
            <div class="v3-kpi brick" data-r>1.81</div>
            <p>Advantage = <strong data-a>+0.02</strong></p>
            <div class="v3-reward-bar"><i data-bar style="width:51%"></i></div>
          </article>
          <article class="v3-reward-card" data-reward-card>
            <span class="v3-eyebrow">Answer C · Brief &amp; partial</span>
            <small>X₁ = 2.1 · X₅ = 2.6</small>
            <div class="v3-kpi" data-r>1.47</div>
            <p>Advantage = <strong data-a>−1.23</strong></p>
            <div class="v3-reward-bar"><i data-bar style="width:12%"></i></div>
          </article>
        </div>
        <div class="v3-cols two">
          <div class="v3-card teal">
            <span class="v3-eyebrow">Ship #1 · Sparse</span>
            <p><strong>Lasso (λ<sub>min</sub> = 0.0184)</strong> — best Test R² (0.217), drops 5 redundant rubrics, 4.62% mean flip rate.</p>
          </div>
          <div class="v3-card">
            <span class="v3-eyebrow">Ship #2 · Keep all 10 rubrics</span>
            <p><strong>Non-Negative Ridge (<code>lower.limits = 0</code>)</strong> — mathematical guarantee against sign-flip reward hacking.</p>
          </div>
        </div>
        <div class="v3-pills">
          ${pop('decisionTbl', '6-model production decision matrix')}
          ${pop('thm31', 'Theorem 3.1 proof')}
        </div>
      </div>
      <p class="slide-foot">Illustrative candidate group scored with real Clef-9B OLS &amp; Lasso weights from R · Click buttons to compare rankings</p>`,
    },

    // 21. RQ4: 3x SCALING LIFT (9B vs 27B)
    {
      title: 'RQ4: Scaling Clef 9B → 27B lifts signal 3 ways',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-cols three">
          <div class="v3-card teal">
            <span class="v3-eyebrow">Ridge Test R² Lift</span>
            <div class="v3-kpi teal">+${d.RsqLift || '34.4'}%</div>
            <p>${d.SmallRidge || '0.213'} → <strong>${d.LargeRidge || '0.286'}</strong> on identical 402-row test set.</p>
          </div>
          <div class="v3-card">
            <span class="v3-eyebrow">4×4 Discriminant Gap</span>
            <div class="v3-kpi cobalt">+${d.GapLift || '41.4'}%</div>
            <p>${d.GapSmall || '+0.104'} → <strong>${d.GapLarge || '+0.148'}</strong> sharper trait separation.</p>
          </div>
          <div class="v3-card brick">
            <span class="v3-eyebrow">27B + Ridge CI Width</span>
            <div class="v3-kpi brick">−55.2%</div>
            <p>Combined win: <strong>0.691</strong> (9B OLS) → <strong>0.310</strong> (27B Ridge).</p>
          </div>
        </div>
        <div class="v3-img-frame"><img src="assets/charts/seminar_scaling_summary.png" alt="RQ4 3-metric scaling summary Clef-9B vs Clef-27B" style="max-height:19.5cqw"></div>
        <div class="v3-pills">
          ${pop('rq4Plot', '6-metric scaling audit chart')}
          ${pop('colab27b', 'Verified A100-80GB 27B log')}
        </div>
      </div>
      <p class="slide-foot">Same 2,000 HelpSteer2 rows · Same 80/20 split · Same R = 1,000 bootstrap seed = 42 · Stage 2 completed in 41.07 min</p>`,
    },

    // 22. RQ4: FARAWAY DECOMPOSITION OF SCALING PARADOX
    {
      title: 'RQ4: CIs shrink via Sₓₓ — not by curing Halo',
      theme: 'v3 editorial',
      content: `<div class="v3-body">
        <div class="v3-math-box">
          ${k('\\operatorname{Var}(\\hat{\\beta}_j) = \\frac{\\hat{\\sigma}^2 \\cdot \\text{VIF}_j}{S_{xx,j}} \\quad \\Longrightarrow \\quad \\hat{\\sigma}:\\;-5.9\\%,\\quad \\text{VIF}_{\\text{eq}}:\\;+6.0\\%,\\quad \\mathbf{S_{xx}:\\;1.54\\times\\text{ wider}}', true)}
        </div>
        <div class="v3-table-wrap">
          <table class="v3-table">
            <thead><tr><th>Audit Metric (n = 1,598, R = 1,000)</th><th class="num">Clef-9B</th><th class="num">Clef-27B</th><th class="num">Change</th></tr></thead>
            <tbody>
              <tr><td>Residual SE (σ̂)</td><td class="num">1.116</td><td class="num">1.051</td><td class="num">−5.9%</td></tr>
              <tr class="hi-bad"><td>Max GVIF<sub>adj</sub> (VIF<sub>eq</sub>)</td><td class="num">${d.SmallGvif || '4.008'} (16.06)</td><td class="num">${d.LargeGvif || '4.127'} (17.03)</td><td class="num">+3.0% / +6.0%</td></tr>
              <tr class="hi-bad"><td>Condition Number κ(X̃)</td><td class="num">${d.SmallKappa || '12.98'}</td><td class="num">${d.LargeKappa || '13.39'}</td><td class="num">Persists</td></tr>
              <tr class="hi-good"><td>Mean Predictor Spread S<sub>xx</sub></td><td class="num">SD 0.482</td><td class="num">SD 0.603</td><td class="num">${d.SpreadRatio || '1.54'}×</td></tr>
              <tr class="hi-good"><td>OLS Mean 95% CI Width</td><td class="num">${d.SmallCI || '0.691'}</td><td class="num">${d.LargeCI || '0.475'}</td><td class="num">−${d.IntervalDrop || '31'}%</td></tr>
              <tr class="hi-bad"><td>OLS Sign Flips</td><td class="num">3 / 10</td><td class="num">${d.LargeFlips || '3'} / 10</td><td class="num">Unchanged</td></tr>
            </tbody>
          </table>
        </div>
        <div class="v3-pills">${pop('rq4Table', 'Faraway 3-lever & hardware table')}</div>
      </div>
      <p class="slide-foot">Conclusion: scaling 3× sharpens score spread (1.54× S_xx) but cannot replace statistical regularization</p>`,
    },

    // 23. RECAP: FOUR PRODUCTION CHECKS
    {
      title: 'Four checks before shipping a rubric reward model',
      theme: 'v3 editorial',
      content: `<div class="v3-body center">
        <div class="v3-cols two">
          <article class="v3-card slate">
            <span class="v3-eyebrow">Check 01 · Design &amp; Dummies</span>
            <h3>Verify rank &amp; Type III SS</h3>
            <p>Use <em>J − 1</em> reference coding, test blocks jointly via Partial F (Coding +0.373), report Type III (2.74, not Type I 28.13), and mean-center interactions (GVIF 4.825 → 1.102).</p>
          </article>
          <article class="v3-card">
            <span class="v3-eyebrow">Check 02 · Collinearity Audit</span>
            <h3>Measure Halo, not just R²</h3>
            <p>Compare judge VIF against human baseline (1.34 → 7.34, 5.5×), track κ (12.98), inspect 4×4 discriminant validity, and check 5 discrete residual bands.</p>
          </article>
          <article class="v3-card teal">
            <span class="v3-eyebrow">Check 03 · Sign Stability</span>
            <h3>Resample weights, reject raw OLS</h3>
            <p>Run Pairs Bootstrap (R = 1,000). Standard Ridge still flips X5 (90.8%) — deploy <strong>Lasso</strong> (4.62% flip, Test R² = 0.217) or <strong>Non-Negative Ridge</strong>.</p>
          </article>
          <article class="v3-card brick">
            <span class="v3-eyebrow">Check 04 · Judge Scale</span>
            <h3>Scale AND regularize</h3>
            <p>Clef-27B lifts Ridge R² +34.4% and slashes CI width via 1.54× S<sub>xx</sub> (27B+Ridge: −55.2% CI), yet still flips 3/10 OLS signs without regularization.</p>
          </article>
        </div>
      </div>
      <p class="slide-foot">Explore live sliders &amp; all 10 rubrics in the interactive Halo Lab (graph/ → bottom dock link)</p>`,
    },

    // 24. VERIFIED SOURCES & LITERATURE
    {
      title: 'Verified sources & primary literature',
      theme: 'v3 editorial',
      content: `<div class="v3-body center">
        <div class="v3-source-shelf">
          <a class="v3-source-card" href="${refs.hsPaper}" target="_blank" rel="noopener">
            <img src="assets/sources/helpsteer2.png" alt="HelpSteer2 paper">
            <strong>HelpSteer2 (2024)</strong>
            <small>arXiv:2406.08673 · Ground-truth helpfulness &amp; r(verb)=0.0600</small>
          </a>
          <a class="v3-source-card" href="${refs.grpoPaper}" target="_blank" rel="noopener">
            <img src="assets/sources/deepseekmath.png" alt="DeepSeekMath paper">
            <strong>DeepSeekMath (2024)</strong>
            <small>arXiv:2402.03300 · GRPO group-relative advantage</small>
          </a>
          <a class="v3-source-card" href="${refs.r1Paper}" target="_blank" rel="noopener">
            <img src="assets/sources/deepseek-r1.png" alt="DeepSeek-R1 paper">
            <strong>DeepSeek-R1 (2025)</strong>
            <small>arXiv:2501.12948 · RLVR training pipeline</small>
          </a>
          <a class="v3-source-card" href="${refs.faraway}" target="_blank" rel="noopener">
            <img src="assets/sources/faraway.png" alt="Linear Models with R cover">
            <strong>Linear Models with R</strong>
            <small>Faraway (3rd ed.) · Collinearity &amp; residual diagnostics</small>
          </a>
        </div>
        <div class="v3-pills" style="justify-content:center; margin-top:0.6cqw">
          <a class="evidence-button" href="${refs.hfDataset}" target="_blank" rel="noopener">nvidia/HelpSteer2 on Hugging Face ↗</a>
          <a class="evidence-button" href="${refs.clefBlog}" target="_blank" rel="noopener">Cloudflare Clef Blog ↗</a>
          <a class="evidence-button" href="${refs.hfCloudflare}" target="_blank" rel="noopener">Cloudflare Models on HF ↗</a>
          <a class="evidence-button" href="graph/" target="_blank" rel="noopener">Open Interactive Halo Lab ↗</a>
        </div>
      </div>
      <p class="slide-foot">All numerical results generated reproducibly in R · Zero mock data · Zero videos</p>`,
    },
  ];

  window.seminarSlides = slides;
})();
