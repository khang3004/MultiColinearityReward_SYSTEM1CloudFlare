(() => {
  'use strict';

  const data = window.seminarData;
  const run = globalThis.seminarRun;
  if (!data || !run) return;
  const contour = Array.from({ length: 7 }, (_, n) =>
    `<i class="ring" style="--ring:${n}"></i>`).join('');
  const number = (value, suffix = '', places = 0) =>
    `<span data-count="${value}" data-places="${places}" data-suffix="${suffix}">${value}${suffix}</span>`;
  const movie = (title, stem, duration) => ({
    title, clip: `assets/videos/${stem}.mp4`, duration, theme: 'dark clip-slide',
    content: `<figure class="media-frame">
      <img src="assets/posters/${stem}.png" alt="">
      <button type="button" data-action="play" class="poster-trigger" aria-label="Play clip, ${duration} seconds">
        <span class="play-symbol" aria-hidden="true">▶</span><span>Play ${duration} s</span>
      </button>
      <video class="slide-video" playsinline controls preload="none" hidden aria-label="${title}"></video>
    </figure>
    <div class="clip-links" role="group" aria-label="Video controls"><button class="play-again" type="button" data-action="play">Play clip</button>
    <button class="close-clip" type="button" data-action="close">Back to poster</button>
    <a href="assets/videos/${stem}.mp4" target="_blank" rel="noopener">Open MP4 ↗</a></div>`,
  });
  const mark = (name, className = '') =>
    `<img class="brand-mark ${className}" src="assets/brands/${name}.png" alt="">`;
  const external = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
  const sources = {
    data: 'https://huggingface.co/datasets/nvidia/HelpSteer2',
    jev: 'https://typesafe.ai/blog/introducing-system-one-models-and-jev',
    clef: 'https://blog.cloudflare.com/clef-decision-models/',
    colab: 'https://research.google.com/colaboratory/faq.html',
    nvidiaPhoto: 'https://www.nvidia.com/content/dam/en-zz/Solutions/Data-Center/nvidia-ampere-architecture-whitepaper.pdf#page=12',
    googlePhoto: 'https://datacenters.google/discover-more/photo-gallery/',
    grpo: 'https://arxiv.org/abs/2402.03300',
  };
  const reference = {
    r1: 'https://arxiv.org/abs/2501.12948v1',
    grpoFigure: 'https://arxiv.org/pdf/2402.03300#page=13',
    datasetPaper: 'https://arxiv.org/abs/2406.08673',
    datasetRow: 'https://huggingface.co/datasets/nvidia/HelpSteer2/viewer/default/train?p=0&row=68',
    scaleTransition: 'https://scale.com/blog/scale-ai-announces-next-phase-of-company-evolution',
    wangPhoto: 'https://commons.wikimedia.org/wiki/File:Alexandr_Wang,_Chief_A.I._Officer,_Meta.jpg',
    wangPhotoLicense: 'https://creativecommons.org/licenses/by-sa/4.0/',
    faraway: 'https://julianfaraway.github.io/faraway/LMR/',
  };
  const report = 'assets/reading/statistical_modeling_report.pdf';
  const charts = {
    correlation: ['Clef rubric correlations', '../r_analysis/outputs/fig01_corr_heatmap.png', 'Correlations among the ten Clef 9B rubrics on the training rows.'],
    matched: ['Human × Clef correlation', 'assets/charts/seminar_cross_method.png', 'Matched attributes are outlined. The four-by-four matrix uses the same responses.', 'assets/charts/seminar_cross_method.pdf'],
    discriminant: ['Discriminant validity', '../r_analysis/outputs/fig02_discriminant_validity.png', 'The original R rendering of the cross-method comparison.'],
    ridge: ['Ridge coefficient paths', '../r_analysis/outputs/fig03_ridge_path.png', 'Each line tracks a coefficient as the ridge penalty changes.'],
    lasso: ['Lasso coefficient paths', '../r_analysis/outputs/fig04_lasso_path.png', 'As the penalty grows, some coefficient paths reach zero.'],
    pcr: ['PCR scree plot', '../r_analysis/outputs/fig05_pcr_scree.png', 'The fraction of predictor variance explained by each principal component.'],
    bootstrap: ['Bootstrap intervals', 'assets/charts/seminar_bootstrap.png', 'Intervals from 1,000 pairs-bootstrap refits of the full training design.', 'assets/charts/seminar_bootstrap.pdf'],
    scaling: ['Scaling from 9B to 27B', '../r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png', 'Two Clef judges score the same responses. Compare conditioning, stability and held-out fit.'],
    scalingSummary: ['RQ4 Scaling: 9B vs. 27B', 'assets/charts/seminar_scaling_summary.png', 'Clef-27B lifts Ridge Test R² (+34.4%) and 4×4 Discriminant Gap (+41.4%) while narrowing OLS CIs (−31%), yet still flips 3/10 signs.', 'assets/charts/seminar_scaling_summary.pdf'],
    residuals: ['Faraway Residual Diagnostics', 'assets/charts/seminar_residuals.png', 'Five parallel diagonal stripes in Residuals vs. Fitted (discrete Y in {0..4}) and light Normal Q-Q tails justify Non-parametric Pairs Bootstrap.', 'assets/charts/seminar_residuals.pdf'],
    widths: ['Mean OLS interval width', 'assets/charts/seminar_scaling_width.png', 'Mean width of the 95% OLS bootstrap intervals on the same training responses.', '../r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png'],
    halo: ['TikZ · Halo Effect DAG', '../r_analysis/tikz/tikz_02_dag_halo.png', 'TikZ structural diagram of a shared latent impression h driving all 10 judge rubrics simultaneously.', '../r_analysis/tikz/tikz_02_dag_halo.pdf'],
    tikzGrpo: ['TikZ · GRPO & Halo Pipeline', '../r_analysis/tikz/tikz_01_grpo_halo.png', 'TikZ architecture showing how judge-induced collinearity perturbs linear weights and GRPO group advantage.', '../r_analysis/tikz/tikz_01_grpo_halo.pdf'],
    tikzRemedy: ['TikZ · Remedies & Pairs Bootstrap', '../r_analysis/tikz/tikz_03_remedy_bootstrap.png', 'TikZ statistical workflow comparing OLS, Ridge, Lasso, Elastic Net, and PCR through 1,000 Pairs Bootstrap resamples.', '../r_analysis/tikz/tikz_03_remedy_bootstrap.pdf'],
    grpo: ['PPO and GRPO · DeepSeekMath', 'assets/sources/grpo-figure.png', 'Figure 4, cropped to the diagram. The group of rewards supplies the baseline in GRPO.', reference.grpoFigure],
    r1Paper: ['DeepSeek-R1', 'assets/sources/deepseek-r1.png', 'Title-page excerpt from the original technical report. Sections 2.2–2.3 describe R1-Zero and the R1 training pipeline.', reference.r1],
    helpsteerPaper: ['HelpSteer2', 'assets/sources/helpsteer2.png', 'Title-page excerpt from the paper introducing the dataset and its human rating protocol.', reference.datasetPaper],
    helpsteerViewer: ['Hugging Face Data Studio · Row 68', 'assets/sources/helpsteer2-viewer.png', 'Actual Hugging Face Data Studio view of nvidia/HelpSteer2 highlighting training row 68 (write a joke · Helpfulness 3, Correctness 4).', reference.datasetRow],
    preprocessedCsv: ['Preprocessed Dataset · real_clef_reward.csv', 'assets/sources/real-csv-preview.png', 'First 6 of 2,000 preprocessed rows (29 columns, 0 NaNs): target Y_true, Task_Domain, Response_Length_Tier, Clef-9B & Clef-27B rubrics.'],
    colabCsv: ['Verified Colab DataFrame Output', 'assets/sources/preprocessed-csv-colab.jpg', 'Colab verification cell confirming shape=(2000, 29), NaNs=0, and all 29 exported columns on Google Drive.'],
    colabLog: ['Colab A100-80GB · Clef 27B run log', 'assets/sources/colab-27b-run.jpg', 'Recorded Colab A100-80GB terminal output: 2,000/2,000 rows in 2,458.6 s, 0 NaNs.'],
    quartoReport: ['Quarto Statistical Modeling Report', 'assets/sources/quarto-report.png', 'Full 14-page Quarto report compiled from r_analysis/final_report.qmd (RQ1–RQ4, Faraway diagnostics, pairs bootstrap).', report],
    farawayBook: ['Linear Models with R · Faraway, 3rd ed.', 'assets/sources/faraway.png', 'Chapter 8 covers collinearity. Chapter 7 covers residual diagnostics.', reference.faraway],
  };
  window.seminarCharts = charts;
  const chartButton = (key, label = charts[key][0]) =>
    `<button type="button" class="evidence-button" data-chart="${key}">${label} <span aria-hidden="true">↗</span></button>`;
  const chartPreview = key => {
    const [title, file] = charts[key];
    return `<button type="button" class="chart-preview" data-chart="${key}" aria-label="Enlarge ${title}"><img src="${file}" alt=""><span>${title} ↗</span></button>`;
  };
  const paperCredit = (key, buttonLabel, credit, note) => {
    const [, image, , url] = charts[key];
    return `<figure class="paper-credit">
      <button type="button" data-chart="${key}" aria-label="${buttonLabel}"><img src="${image}" alt=""></button>
      <figcaption>${external(url, credit)}<span>${note}</span></figcaption>
    </figure>`;
  };
  const cover = (file, title, url) =>
    `<a class="paper" href="${url}" target="_blank" rel="noopener">
      <div class="paper-art"><img src="assets/sources/${file}" alt=""></div><span>${title} ↗</span></a>`;
  const groupRows = ['A', 'B', 'C'].map((name, index) =>
    `<div class="signal-row" data-signal-row="${index}">
      <b>${name}</b>
      <span class="signal-track" aria-hidden="true"><i></i></span><strong class="signal-value"></strong>
    </div>`).join('');
  const helpfulness = [data.HelpZero, data.HelpOne, data.HelpTwo, data.HelpThree, data.HelpFour];

  const r1Stages = [
    ['R1-Zero', 'DeepSeek-V3-Base → GRPO', 'Reward correct answers and formatting. Reasoning improves, but outputs can mix languages and be hard to read.'],
    ['Start with examples', 'V3-Base → supervised fine-tuning', 'Show the model a small set of readable worked solutions.'],
    ['Train reasoning', 'Supervised model → reasoning RL', 'Practice verifiable problems in math, code and logic.'],
    ['Keep good solutions', 'Sample → filter → fine-tune V3-Base', 'Use filtered reasoning traces and general tasks to fine-tune V3-Base again.'],
    ['Align the final model', 'Broad reinforcement learning → R1', 'Keep verifiable rewards for reasoning and add feedback for helpfulness and harmlessness.'],
  ];
  const opening = [
    {
      title: 'Pick the answer to reinforce.', theme: 'explanation ranking rank-reveal', firstBuild: 0,
      content: `<div class="rank-scene" data-demo="reward">
        <div class="rank-script">
          <p class="rank-story" data-rank-story>Two answers. Two rubric scores.</p>
          <div class="rank-choices" role="group" aria-label="Predict the winning answer">
            <button type="button" data-pick="A">Choose A</button>
            <button type="button" data-pick="B">Choose B</button>
          </div>
          <div class="segmented rank-rules" role="group" aria-label="Rubric weights">
            <button type="button" data-mode="0">(1, 1)</button><button type="button" data-mode="1">(3, −1)</button>
          </div>
          <output class="demo-result" aria-live="polite"></output>
        </div>
        <div class="rank-board" aria-label="Rubric scores and rewards">
          ${['A', 'B', 'C'].map((label, i) => `<article class="rank-lane" data-signal-row="${i}">
            <b class="rank-answer">Answer ${label}</b>
            <span class="rank-rubrics"><small>Rubrics 1 / 2</small>${['3 / 4','4 / 2','2 / 2'][i]}</span>
            <span class="rank-score"><small>Reward</small><strong class="signal-value">?</strong></span>
            <b class="rank-leader" aria-hidden="true">Highest reward</b>
          </article>`).join('')}
        </div>
        <div class="rank-anchor"><span>Where the rubrics agree</span><b>(x, x) → 2x</b><span>Both rules give the same training reward.</span></div>
      </div><p class="slide-foot">Illustrative rewards · A, B and C are new answers</p>`,
    },
    {
      title: 'How DeepSeek teaches a model to reason', theme: 'editorial explanation deepseek', firstBuild: 1,
      content: `<div class="interactive-layout grpo-layout" data-demo="grpo">
          <div class="demo-copy">
            <div class="brand-line">${mark('deepseek')}<strong>DeepSeekMath<br>Group Relative Policy Optimization</strong></div>
            <div class="segmented" role="group" aria-label="DeepSeek explainer">
              <button type="button" data-mode="0">GRPO in one prompt</button><button type="button" data-mode="1">How R1 was trained</button>
            </div>
            <p class="grpo-explanation" data-grpo-copy aria-live="polite"></p>
            <div data-grpo-view="0">${paperCredit('grpo', 'Original algorithm figure',
              'DeepSeekMath · Shao et al. (2024)', 'Fig. 4 · PPO and GRPO (crop)')}</div>
            <div data-grpo-view="1" hidden>${paperCredit('r1Paper', 'Enlarge DeepSeek-R1 title page',
              'DeepSeek-R1 · DeepSeek-AI (2025)', 'Title page · Training in § 2.2–2.3')}</div>
          </div>
          <div class="grpo-visual">
            <section data-grpo-view="0" aria-label="Illustrative group rewards and advantages">
              <p class="prompt-line"><b>Prompt</b> · What is 12 × 8?</p>
              <div class="segmented grpo-stages" role="group" aria-label="Steps in one GRPO update">
                <button type="button" data-grpo-step="0">Sample</button><button type="button" data-grpo-step="1">Score</button>
                <button type="button" data-grpo-step="2">Compare</button><button type="button" data-grpo-step="3">Train</button>
              </div>
              <div class="signal-chart group-chart">${groupRows}</div>
              <p class="group-caption" aria-live="polite"></p>
            </section>
            <section data-grpo-view="1" aria-label="DeepSeek-R1 training stages" hidden>
              <div class="r1-stages" role="group" aria-label="R1 training stages">${r1Stages.map(([label], i) =>
                `<button type="button" data-r1-step="${i}">${label}</button>`).join('')}</div>
              <div class="r1-detail" aria-live="polite">${r1Stages.map(([, title, copy], i) =>
                `<div data-r1-detail="${i}" hidden><b>${title}</b><p>${copy}</p></div>`).join('')}</div>
            </section>
          </div>
        </div><p class="slide-foot">The group provides the baseline. Our project studies the scores that could feed such an update. · ${chartButton('tikzGrpo', 'TikZ pipeline')} · ${external(sources.grpo, 'DeepSeekMath')}</p>`,
    },
    {
      title: 'Affine invariance vs. sign-flip reversal', theme: 'editorial explanation',
      content: `<div class="dual-audit-grid">
        <article class="audit-sheet">
          <span class="audit-kicker">THEOREM 3.1 (PART 1) · POSITIVE AFFINE INVARIANCE</span>
          <h2>Shift &amp; scale cancel out</h2>
          <div class="math" data-katex="A_i(aR + b) = \\dfrac{(aR_i + b) - (a\\mu_R + b)}{a\\sigma_R} = A_i(R)">Aᵢ(aR + b) = Aᵢ(R)</div>
          <p>For any <span data-katex="a > 0, b \\in \\mathbb{R}"></span> (as <span data-katex="\\varepsilon \\to 0"></span>), GRPO ignores intercept <span data-katex="\\hat{\\beta}_0"></span> and global reward scale.</p>
          <div class="audit-rule" data-build="2">Gradient direction depends solely on <b>advantage sign &amp; rank</b>: <span data-katex="\\nabla_\\theta J_{\\text{GRPO}} \\propto \\sum_i A_i \\nabla_\\theta \\log \\pi_\\theta(o_i\\mid q)"></span>.</div>
        </article>
        <article class="audit-sheet is-brick" data-build="3">
          <span class="audit-kicker">THEOREM 3.1 (PART 2) · WEIGHT RATIO INSTABILITY</span>
          <h2>One negative weight flips rank</h2>
          <div class="math" data-katex="A_1 > A_2 \\iff (X_{11}-X_{21}) + \\dfrac{\\hat{\\beta}_5}{\\hat{\\beta}_1}(X_{15}-X_{25}) > 0">A₁ > A₂</div>
          <p>On real weights (<span data-katex="\\hat{\\beta}_5 = -0.440"></span>), OLS assigns the clear answer <span data-katex="A_1 = -0.32"></span> and tangled answer <span data-katex="A_2 = +1.69"></span>.</p>
          <div class="audit-rule">Lasso (<span data-katex="A_1 = +0.94"></span>) and NN-Ridge (<span data-katex="A_1 = +1.29"></span>) restore the true order <span data-katex="A_1 > A_2 > A_3 > A_4"></span>.</div>
        </article>
      </div><p class="slide-foot">Study Monograph Theorem 3.1 · Why weight stability matters far more than 0.003 Test RMSE in GRPO</p>`,
    },
  ];

  const dataSlides = [
    {
      title: 'Inside HelpSteer2', theme: 'editorial explanation dataset',
      content: `<section class="dataset-raw" aria-label="Original HelpSteer2 training data">
        <div class="dataset-raw-header">
          <div class="brand-line">${mark('nvidia')} ${mark('huggingface')} <strong>nvidia/HelpSteer2</strong></div>
          <p>Prompt + response + human ratings</p>
        </div>
        <button type="button" class="raw-capture" data-chart="helpsteerViewer" aria-label="Enlarge the original HelpSteer2 data">
          <span class="raw-capture-window"><img src="${charts.helpsteerViewer[1]}" alt="Hugging Face Data Studio shows the prompt, response, helpfulness and correctness columns. The selected training row, 68, has helpfulness 3 and correctness 4."></span>
        </button>
        <div class="dataset-raw-caption">
          ${external(reference.datasetRow, 'Hugging Face Data Studio · Training row 68')}
          <button class="evidence-button" type="button" data-slide-step="2">Ratings and credits <span aria-hidden="true">→</span></button>
        </div>
      </section>
      <div class="explain-body dataset-layout">
        <div class="dataset-example">
          <div class="brand-line">${mark('nvidia')} <strong>nvidia/HelpSteer2</strong></div>
          <article class="dataset-record">
            <div class="record-line"><span>Prompt</span><p>write a joke</p></div>
            <div class="record-line"><span>Response</span><p>What did the janitor say when he jumped out of the closet? Supplies!</p></div>
            <div class="record-scores"><b>Helpfulness 3 / 4</b><span>Correctness 4 · Coherence 4 · Complexity 1 · Verbosity 0</span></div>
          </article>
          <div class="dataset-link"><button class="evidence-button" type="button" data-slide-step="1"><span aria-hidden="true">←</span> Original data</button> · ${external(reference.datasetRow, 'Public training row 68')}</div>
        </div>
        <div class="dataset-distribution" aria-label="Helpfulness distribution for the project sample">
          <b class="chart-label">Human helpfulness in our ${data.SampleSize} rows</b>
          <div class="rating-chart">
            ${helpfulness.map((count, grade) => `<div data-build="2">
              <b>${count}</b><span style="--height:${count / Math.max(...helpfulness) * 100}%"></span>
              <i>${grade}</i></div>`).join('')}
          </div>
        </div>
        <div class="dataset-sources">
          ${paperCredit('helpsteerPaper', 'Enlarge HelpSteer2 title page', 'HelpSteer2 · Wang et al. (2024)', 'Dataset paper · NeurIPS 2024')}
          <aside class="schema-guard" aria-label="Target and anti-leakage boundary">
            <strong>Strict anti-leakage boundary</strong>
            <p><code>Y_true = helpfulness</code> (0–4) is the sole response target. The 4 auxiliary human labels stay strictly out of <code>X</code> and serve only as the RQ2B baseline.</p>
          </aside>
          <aside class="schema-guard" aria-label="Categorical dummy blocks">
            <strong>Two categorical dummy blocks (RQ1)</strong>
            <p><code>Task_Domain</code> (4 levels, ref <code>General_QA</code>) and <code>Response_Length_Tier</code> (3 tertiles, ref <code>Short</code>) enter via <span data-katex="J - 1">J−1</span> encoding.</p>
          </aside>
        </div>
      </div><p class="slide-foot dataset-sample-foot">Stratified sample from the public training split · Seed 42 · ${external(sources.data, 'Dataset card')}</p>`,
    },
    {
      title: 'From a GPU run to an R dataset', theme: 'dark field-slide',
      content: `<figure class="field-photo">
        <img src="assets/sources/colab-27b-run.jpg" alt="Colab A100-80GB terminal log showing 2,000 of 2,000 rows completed in 41.07 minutes with 0 NaNs">
        <figcaption>Verified Colab A100-80GB extraction log · 2,000/2,000 rows · 41.07 min · 0 NaNs</figcaption>
      </figure>
      <div class="field-runtime">
        <figure class="module-photo" data-build="1">
          <img src="assets/sources/a100-sxm4.jpg" alt="NVIDIA A100 chip mounted on an SXM4 circuit board">
          <figcaption>A100 SXM4 module · ${external(sources.nvidiaPhoto, 'NVIDIA Ampere white paper, Fig. 3')}</figcaption>
        </figure>
        <div class="field-spec" data-build="2"><strong>A100 · 80 GB</strong><span>Colab reported ${run.memory} GB VRAM · Sequential 9B + 27B in bfloat16</span></div>
        <div class="field-handoff" data-build="3">
          <p><b>Python</b> extracts features only. <b>R</b> runs 100% of statistical modeling.</p>
          <div class="field-brands" aria-hidden="true">${mark('python')}${mark('colab')}${mark('nvidia')}<span class="brand-sep">→</span>${mark('r')}${mark('positron')}${mark('quarto')}</div>
        </div>
      </div><p class="slide-foot">${chartButton('preprocessedCsv', 'Preprocessed CSV (2,000 × 29)')} · ${chartButton('colabCsv', 'Verified Colab DataFrame')}</p>`,
    },
    {
      title: 'From Jev to Clef', theme: 'editorial explanation decision',
      content: `<div class="explain-body">
        <p class="lead-line">System One decision models answer typed questions about an input.</p>
        <div class="model-path">
          <article data-build="1">
            <div class="brand-line">${mark('typesafe')}<span>TypeSafe AI</span></div>
            <strong>Jev</strong><p>Introduced the decision interface</p>
            ${external(sources.jev, 'TypeSafe announcement')}
          </article>
          <article data-build="2">
            <div class="brand-line">${mark('cloudflare')}<span>Cloudflare</span></div>
            <strong>Clef-flash 9B · Clef 27B</strong><p>Open-weight judges used in this study</p>
            ${external(sources.clef, 'Cloudflare announcement')}
            <img class="clef-art" src="assets/brands/clef.png" alt="Clef launch artwork">
          </article>
        </div>
        <p class="takeaway" data-build="3">One response × 10 typed scoring questions → 10 rubric features</p>
      </div>`,
    },
    {
      title: 'The preprocessed CSV', theme: 'editorial export-slide',
      content: `<div class="export-layout">
        <div class="export-legend">
          <p><b>Y<sub>true</sub></b> · human helpfulness <span>→</span> <b>Target</b></p>
          <p><b>Clef scores + domain + length</b> <span>→</span> <b>Predictors</b></p>
        </div>
        <button type="button" class="export-capture" data-chart="preprocessedCsv" aria-label="Enlarge the preprocessed CSV">
          <img src="${charts.preprocessedCsv[1]}" alt="The first six rows of the study CSV, including human helpfulness, task domain, response length and Clef rubric scores.">
        </button>
        <div class="export-caption">
          <p>First 6 rows · Selected columns · ${data.SampleSize} × ${run.columns} · ${run.missing} missing values</p>
          <button type="button" class="evidence-button" popovertarget="python-excerpt">Python excerpt <span aria-hidden="true">↗</span></button>
        </div>
        <section class="proof-source export-code" id="python-excerpt" popover aria-label="Python source">
          <div class="brand-line">${mark('python')} ${mark('colab')} <span>extract_features.py · abridged</span></div>
          <pre><code>request = {
    "state": {"prompt": prompt,
              "response": response},
    "questions": questions,
    "model": request_model_name,
}
resp = joint_schema_model.systemone(
    model, processor, request
)
answers = resp["answers"]</code></pre>
          <p>9B restored ${run.restored} rows · 27B completed ${run.completed} rows at ${run.perRow} s/row · Checkpoint every 25 rows</p>
          <button type="button" class="evidence-button" popovertarget="python-excerpt" popovertargetaction="hide">Close Python excerpt</button>
        </section>
      </div><p class="slide-foot">real_clef_reward.csv · ${chartButton('colabLog', 'Colab run log')} ${chartButton('colabCsv', 'Colab DataFrame')}</p>`,
    },
    {
      title: 'What comes out of R', theme: 'editorial proof-output',
      content: `<div class="proof-layout">
        <section class="proof-source" aria-label="R source">
          <div class="brand-line">${mark('r')} ${mark('positron')} ${mark('quarto')} <span>03_beta_stability_bootstrap.R · abridged</span></div>
          <pre><code>dat &lt;- load_and_split_data(seed = 42)
fits &lt;- run_models_and_pcr(dat)

boot &lt;- run_beta_stability_bootstrap(
    dat, fits, R_boot = 1000, seed = 42
)
boot$summary_by_model</code></pre>
          <p>${data.TrainSize} training · ${data.TestSize} held-out rows</p>
        </section>
        <div class="proof-record">
          <p>R output · mean opposite-sign rate</p>
          <div data-build="1"><b>OLS</b><code>${data.OlsFlipExact}%</code></div>
          <div data-build="2"><b>Ridge</b><code>${data.RidgeFlipExact}%</code></div>
          <div data-build="3"><b>Lasso</b><code>${data.LassoFlip}%</code></div>
          <div class="proof-shoutout" data-build="3">
            ${chartButton('quartoReport', 'Quarto report preview')} ${chartButton('bootstrap', 'Bootstrap plot')}
          </div>
        </div>
      </div><p class="slide-foot">Results from 1,000 pairs bootstraps · Sign reference from training marginal correlation</p>`,
    },
  ];

  const rankAndSvd = [
    {
      title: 'One fit. Many sets of weights.', theme: 'editorial explanation derivation',
      content: `<div class="explain-body proof derivation-body">
        <div><strong class="math" data-katex="X_{\\text{trap}}\\mathbf{v} = \\mathbf{0}, \\quad \\mathbf{v} = (-1,1,1,1,1)^\\top">Xv = 0</strong><p>Null vector <span data-katex="\\mathbf{v} \\in \\ker(X_{\\text{trap}})"></span> forces <code>rank = 4 &lt; 5</code>, <span data-katex="\\lambda_{\\min}(X^\\top X) = 0"></span>, and <code>NA</code> in <code>lm()</code>.</p></div>
        <div data-build="2"><strong class="math" data-katex="X(\\hat{\\boldsymbol{\\beta}} + c\\mathbf{v}) = X\\hat{\\boldsymbol{\\beta}}">X(β + cv) = Xβ</strong><p>For every <span data-katex="c \\in \\mathbb{R}"></span>, predictions <span data-katex="\\hat{y}"></span> and RSS stay identical — OLS is non-unique.</p></div>
        <div class="example-band" data-build="3"><span>Dummy-variable trap (exact collinearity)</span>
          <b class="math" data-katex="D_{\\text{QA}} + D_{\\text{Code}} + D_{\\text{Math}} + D_{\\text{Write}} = \\mathbf{1}">1 = Σ Dⱼ</b><p>Keep an intercept and drop one reference level (<code>General_QA</code>, <code>Short</code>).</p></div>
      </div><p class="slide-foot">Exact rank deficiency · ${chartButton('farawayBook', 'Faraway, 3rd ed. · Ch. 8')}</p>`,
    },
    {
      title: 'Small singular values amplify noise', theme: 'editorial explanation derivation',
      content: `<div class="explain-body proof derivation-body">
        <div><strong class="math" data-katex="\\tilde{X} = U\\Sigma V^\\top, \\quad \\kappa(\\tilde{X}) = \\dfrac{\\sigma_{\\max}}{\\sigma_{\\min}} = \\sqrt{\\dfrac{\\lambda_{\\max}}{\\lambda_{\\min}}}">X = UΣVᵀ</strong><p>Classical cutoffs: <span data-katex="\\kappa &lt; 10"></span> safe, <span data-katex="10 \\le \\kappa \\le 30"></span> unstable, <span data-katex="\\kappa &gt; 30"></span> severe.</p></div>
        <div data-build="2"><strong class="math" data-katex="v_k^\\top \\hat{\\beta} = \\dfrac{u_k^\\top y}{s_k}">vₖᵀβ̂ = (uₖᵀy) / sₖ</strong><p>Least squares divides the response projection by <span data-katex="s_k">s_k</span>.</p></div>
        <div class="example-band" data-build="3"><b class="math" data-katex="\\operatorname{Var}(v_k^\\top \\hat{\\beta} \\mid X) = \\dfrac{\\sigma^2}{s_k^2}">Var(vₖᵀβ̂ | X) = σ² / sₖ²</b>
          <p>Ten times smaller <span data-katex="s_k">s_k</span> inflates coefficient variance 100×.</p></div>
      </div><p class="slide-foot">Full column rank · Centered design · Homoskedastic errors · ${chartButton('correlation', 'Observed 10×10 heatmap')} · ${chartButton('farawayBook', 'Faraway, 3rd ed. · Ch. 8')}</p>`,
    },
  ];

  const vifSlide = {
    title: 'Watch the unique signal disappear.', theme: 'editorial vif-scene-slide', firstBuild: 1,
    content: `<div class="vif-scene" data-demo="vif">
      <figure class="projection-figure">
        <canvas width="900" height="520" role="img" aria-label="Projection of one predictor onto the other predictors"></canvas>
        <figcaption><span>Predictor xⱼ</span><span>Explained by the other columns</span><span>Unique residual zⱼ</span></figcaption>
      </figure>
      <div class="vif-copy">
        <label for="aux-fit">Predictor variation explained <output id="aux-fit-label">50%</output></label>
        <input id="aux-fit" type="range" min="0" max="99" value="50">
        <div class="vif-presets" role="group" aria-label="Explained variation examples">
          <button type="button" data-fit="50">50%</button><button type="button" data-fit="90">90%</button><button type="button" data-fit="99">99%</button>
        </div>
        <div class="vif-result"><strong data-vif-output>2×</strong><span>Coefficient variance multiplier</span></div>
        <p data-residual-story>50% of the predictor’s variation remains unique.</p>
      </div>
    </div><p class="slide-foot">Toy projection · VIFⱼ = 1/(1 − Rⱼ²) · Hold residual noise and predictor spread fixed</p>`,
  };

  const haloSlide = {
    title: 'Shared-backbone latent factor proof of the Halo', theme: 'editorial explanation halo',
    content: `<div class="explain-body split-explain">
      <div class="proof compact-proof">
        <div><strong class="math" data-katex="X_j = \\mathbf{w}_j^\\top \\mathbf{h} + \\epsilon_j \\;\\Longrightarrow\\; \\boldsymbol{\\Sigma}_X = \\mathbf{W}\\boldsymbol{\\Sigma}_h\\mathbf{W}^\\top + \\mathbf{D}_\\epsilon">Σ_X = WΣ_hWᵀ + D_ε</strong><p>All 10 rubrics project from one shared Transformer representation <span data-katex="\\mathbf{h}(x,y) \\in \\mathbb{R}^d"></span>.</p></div>
        <div data-build="2"><strong class="math" data-katex="\\operatorname{Corr}(X_j, X_k) \\approx \\dfrac{\\lambda_1 (\\mathbf{w}_j^\\top \\mathbf{u}_1)(\\mathbf{w}_k^\\top \\mathbf{u}_1)}{\\sqrt{\\operatorname{Var}(X_j)\\operatorname{Var}(X_k)}} \\gg 0">Corr(Xⱼ, Xₖ) ≫ 0</strong><p>One dominant rank-1 quality/fluency direction <span data-katex="\\mathbf{u}_1"></span> (<span data-katex="\\lambda_1 \\gg \\lambda_2"></span>) pulls all 10 scores up together — explaining why 27B still has Halo.</p></div>
      </div>
      <div class="matched-grid" data-build="3">
        <b>Human</b><b>Clef 9B</b>
        <span>Correctness</span><span>Correctness</span>
        <span>Coherence</span><span>Coherence</span>
        <span>Complexity</span><span>Depth*</span>
        <span>Verbosity</span><span>Conciseness*</span>
      </div>
    </div><p class="slide-foot">Study Monograph §8 · Shared-backbone factor model · *Approximate matches · ${chartButton('halo', 'TikZ Halo DAG')}</p>`,
  };

  const remedySlide = {
    title: 'How each remedy changes the fit', theme: 'editorial explanation methods',
    content: `<div class="explain-body">
      <div class="remedy-grid">
        <article><strong>Ridge</strong><b class="math" data-katex="\\lambda \\|\\boldsymbol{\\beta}\\|_2^2">λ‖β‖₂²</b><p>Smooth L₂ ball: shrinks weak directions, never hits exact 0.</p></article>
        <article data-build="2"><strong>Lasso</strong><b class="math" data-katex="\\lambda \\|\\boldsymbol{\\beta}\\|_1">λ‖β‖₁</b><p>Sharp L₁ corners on axes: prunes 5/10 redundant rubrics to 0.</p></article>
        <article data-build="3"><strong>Elastic Net</strong><b class="math" data-katex="\\alpha\\lambda\\|\\boldsymbol{\\beta}\\|_1 + \\tfrac{1-\\alpha}{2}\\lambda\\|\\boldsymbol{\\beta}\\|_2^2">L₁ + L₂</b><p>Sharp corners + strictly convex edges: grouping effect.</p></article>
        <article data-build="4"><strong>PCR</strong><b class="math" data-katex="\\hat{\\boldsymbol{\\gamma}}_{\\text{std}} = A_{1:l^*}\\hat{\\boldsymbol{\\alpha}}_{1:l^*}">γ̂ = Aα̂</b><p>Fits retained PCs, then back-projects to original rubrics.</p></article>
      </div>
      <div class="remedy-geo-row" data-build="3">
        <div class="remedy-geo-card">
          <svg viewBox="0 0 90 90" aria-hidden="true"><line x1="8" y1="45" x2="82" y2="45" stroke="#afa68e"/><line x1="45" y1="8" x2="45" y2="82" stroke="#afa68e"/><circle cx="45" cy="45" r="24" fill="#2249be22" stroke="#2249be" stroke-width="2"/><ellipse cx="67" cy="24" rx="16" ry="9" transform="rotate(-32 67 24)" fill="none" stroke="#9e4120" stroke-width="1.4"/><circle cx="62" cy="28" r="3.4" fill="#006557"/></svg>
          <div><strong>L₂ Circle</strong><span>No corners → smooth shrinkage, keeps all 10.</span></div>
        </div>
        <div class="remedy-geo-card is-brick">
          <svg viewBox="0 0 90 90" aria-hidden="true"><line x1="8" y1="45" x2="82" y2="45" stroke="#afa68e"/><line x1="45" y1="8" x2="45" y2="82" stroke="#afa68e"/><polygon points="45,19 71,45 45,71 19,45" fill="#9e412022" stroke="#9e4120" stroke-width="2"/><ellipse cx="69" cy="28" rx="15" ry="9" transform="rotate(-25 69 28)" fill="none" stroke="#2249be" stroke-width="1.4"/><circle cx="71" cy="45" r="3.4" fill="#006557"/></svg>
          <div><strong>L₁ Diamond</strong><span>Axis corners → exact sparsity (β₂ = 0).</span></div>
        </div>
        <div class="remedy-geo-card">
          <svg viewBox="0 0 90 90" aria-hidden="true"><line x1="8" y1="45" x2="82" y2="45" stroke="#afa68e"/><line x1="45" y1="8" x2="45" y2="82" stroke="#afa68e"/><path d="M45,19 Q63,27 71,45 Q63,63 45,71 Q27,63 19,45 Q27,27 45,19 Z" fill="#00655722" stroke="#006557" stroke-width="2"/><ellipse cx="67" cy="25" rx="15" ry="9" transform="rotate(-30 67 25)" fill="none" stroke="#9e4120" stroke-width="1.4"/><circle cx="63" cy="31" r="3.4" fill="#2249be"/></svg>
          <div><strong>Elastic Net</strong><span>Corners + curved edges → groups correlated rubrics.</span></div>
        </div>
      </div>
    </div><p class="slide-foot">Same 10-fold CV split · ${chartButton('tikzRemedy', 'TikZ workflow')} ${chartButton('ridge', 'Ridge path')} ${chartButton('lasso', 'Lasso path')} ${chartButton('pcr', 'PCR scree')}</p>`,
  };

  window.seminarChapters = [
    { id: 'ch0', label: '0 · Problem', start: 1 },
    { id: 'ch1', label: '1 · Theory', start: 11 },
    { id: 'ch2', label: '2 · RQ1 Dummy', start: 17 },
    { id: 'ch3', label: '3 · RQ2 Halo', start: 20 },
    { id: 'ch4', label: '4 · RQ3 Remedies', start: 24 },
    { id: 'ch5', label: '5 · RQ4 27B', start: 29 },
  ];

  window.seminarSlides = [
    {
      title: 'Same fit.\nNew winner.', theme: 'premiere',
      content: `<figure class="premiere-visual">
        <img src="assets/posters/seminar-cover.png" alt="Two answer sheets. A leads on rubric 2 and B leads on rubric 1.">
      </figure>
      <div class="premiere-kicker">
        <img src="assets/brands/hcmus.png" width="900" height="737" alt="HCMUS">
        <span>Statistical Modeling · 4 RQs</span>
      </div>
      <div class="premiere-copy">
        <p>How collinear rubrics and dummy-variable traps distort linear weights — and flip which answer a reward model learns from.</p>
      </div>
      <div class="cover-chapters" role="navigation" aria-label="Jump to chapter">
        <a class="premiere-start" href="web/present.html#slide-2" data-jump="2">Start story <span aria-hidden="true">→</span></a>
        <button type="button" data-jump="11">Ch 1 · Theory</button>
        <button type="button" data-jump="17">Ch 2 · RQ1 Dummy</button>
        <button type="button" data-jump="20">Ch 3 · RQ2 Halo</button>
        <button type="button" data-jump="24">Ch 4 · RQ3 Remedies</button>
        <button type="button" data-jump="29">Ch 5 · RQ4 27B</button>
      </div>
      <p class="slide-foot">HCMUS · Statistical Modeling · ${data.SampleSize} HelpSteer2 responses</p>`,
    },
    ...opening,
    movie('One weight changes the ranking', '02_grpo_reward_hacking_threejs', 36),
    ...dataSlides,
    {
      title: 'Same fit. Different weights.', theme: 'editorial geometry explorable', firstBuild: 0,
      content: `<div data-demo="angle" class="angle-demo">
        <div class="vector-plot" role="img" aria-label="Two equal-length predictor vectors">
          <i class="axis-x"></i><i class="axis-y"></i><i class="vector vector-one"></i>
          <span class="vector vector-two"><span class="vector-label second">x₂</span></span>
          <span class="vector-label first">x₁</span>
        </div>
        <div class="angle-readout">
          <div><span>Correlation</span><strong data-angle-r></strong></div>
          <div><span>Two-predictor VIF</span><strong data-angle-vif></strong></div>
          <label for="predictor-angle">Angle <output id="predictor-degrees"></output></label>
          <input id="predictor-angle" type="range" min="0" max="90" value="55" step="0.01">
        </div>
        <span data-build="1" class="angle-beat">Observed pair · relevance and instruction following</span>
        <p class="slide-foot">Centered unit-length columns · r = cos θ · VIF = 1 / (1 − r²) · ${chartButton('correlation', 'View all correlations')}</p>
      </div>`,
    },
    ...rankAndSvd,
    movie('The loss valley flattens', '01_multicollinearity_geometry_threejs', 32),
    vifSlide,
    {
      title: 'Closed-form proof of the sign-flip paradox', theme: 'editorial explanation derivation',
      content: `<div class="explain-body proof derivation-body">
        <div><strong class="math" data-katex="\\hat{\\beta}_2 = \\dfrac{r_{y2} - r_{12} r_{y1}}{1 - r_{12}^2}">β̂₂ = (r_y2 − r_12 r_y1) / (1 − r_12²)</strong><p>Exact 2-predictor standardized OLS solution for positive marginal correlations <span data-katex="r_{y1}, r_{y2} &gt; 0"></span>.</p></div>
        <div data-build="2"><strong class="math" data-katex="\\hat{\\beta}_2 &lt; 0 \\iff r_{y2} &lt; r_{12} r_{y1}">β̂₂ &lt; 0 ⇔ r_y2 &lt; r_12 r_y1</strong><p>Because <span data-katex="1 - r_{12}^2 &gt; 0"></span>, a high inter-rubric correlation <span data-katex="r_{12} \\to 0.93"></span> forces the weaker rubric negative.</p></div>
        <div class="example-band" data-build="3"><span>Observed on Clef-9B training split (3 of 10 rubrics invert)</span>
          <b class="math" data-katex="\\text{Clarity } (+0.424 \\to -0.440), \\; \\text{Depth } (+0.371 \\to -0.132), \\; \\text{Complete } (+0.413 \\to -0.109)">3 / 10 rubrics invert</b><p>OLS assigns negative weights solely to cancel redundant Halo variance.</p></div>
      </div><p class="slide-foot">Study Monograph §6 · Exact algebraic condition for sign reversal under collinearity</p>`,
    },
    {
      title: 'Would you trust this weight?', theme: 'editorial clarity-audit',
      content: `<div class="clarity-scene">
        <p class="clarity-rubric">Clarity</p>
        <div class="clarity-track">
          <div><span>Compared on its own</span><strong>${data.ClarityR}</strong><p>Marginal correlation with helpfulness</p></div>
          <div data-build="2"><span>Holding other inputs fixed</span><strong>${data.ClarityBeta.replace('-', '−')}</strong><p>OLS coefficient in the full model</p></div>
        </div>
        <div class="clarity-detail" data-build="3">
          <p><strong>${data.ClarityLow.replace('-', '−')} to ${data.ClarityHigh.replace('-', '−')}</strong> · 95% bootstrap interval for the Clarity weight</p>
          ${chartButton('bootstrap', 'Check all intervals')}
        </div>
      </div><p class="slide-foot">HelpSteer2 training split · Correlation and slope are on different scales</p>`,
    },
    {
      title: 'RQ1: Task domain shifts the intercept — Coding is the culprit', theme: 'editorial domain-audit',
      content: `<div class="domain-comparison">
        <div class="domain-model"><b>Rubrics + length</b><i></i><strong>100%</strong></div>
        <div class="domain-model domain-added" data-build="2"><b>+ Task domain</b><i style="--retained:${Number(data.DomainResidual) / 100}"></i><strong>${data.DomainResidual}%</strong></div>
        <p class="domain-axis">Training residual sum of squares · relative to the reduced model</p>
        <div class="domain-verdict" data-build="3"><strong>${data.DomainGain}%</strong><span>Less residual variation<br><small>Partial F(${data.DomainDf}, ${data.DomainResidDf}) = ${data.DomainF} · p = ${data.DomainPMantissa} × 10<sup>${data.DomainPExponent.replace('-', '−')}</sup></small></span></div>
        <div class="domain-culprit" data-build="4"><strong>${data.CodingBeta}</strong><span><b>Coding vs. General_QA</b> (holding all 10 rubrics fixed) · Clef-9B systematically under-scores code.<br><small>p = ${data.CodingPMantissa} × 10<sup>${data.CodingPExponent.replace('-', '−')}</sup> · 95% CI [${data.CodingLow}, ${data.CodingHigh}]</small></span></div>
      </div><p class="slide-foot">RQ1 · Nested OLS models on n = ${data.TrainSize} · Math (−0.114) and Creative (+0.082) are non-significant</p>`,
    },
    {
      title: 'Type I vs. Type III SS & Mean-Centering', theme: 'editorial explanation',
      content: `<div class="dual-audit-grid">
        <article class="audit-sheet">
          <span class="audit-kicker">ANOVA ORDER TRAP · LENGTH BIAS</span>
          <h2>Type I fakes Length Bias</h2>
          <div class="audit-metric">F = ${data.TypeOneLengthF} → ${data.TypeThreeLengthF}</div>
          <p>Entering <code>Response_Length_Tier</code> early in sequential Type I SS yields <span data-katex="p = ${data.TypeOneLengthPMantissa} \\times 10^{${data.TypeOneLengthPExponent}}"></span> — a classic order artifact.</p>
          <div class="audit-rule" data-build="2">Order-invariant <b>Type III SS</b> drops Length to marginal (<code>p = ${data.TypeThreeLengthP}</code>) once the 10 rubrics are controlled.</div>
        </article>
        <article class="audit-sheet is-brick" data-build="3">
          <span class="audit-kicker">STRUCTURAL MULTICOLLINEARITY · INTERACTION</span>
          <h2>Mean-Centering cures GVIF</h2>
          <div class="audit-metric">${data.DomainGvifRaw} → ${data.DomainGvifCentered}</div>
          <p>Adding raw <code>X4_depth × Task_Domain</code> inflates <code>Task_Domain</code> <span data-katex="\\operatorname{GVIF}_{\\text{adj}}">GVIF_adj</span> to <b>${data.DomainGvifRaw}</b>.</p>
          <div class="audit-rule">Centering <span data-katex="X_4^{\\text{c}} = X_4 - \\bar{X}_4"></span> collapses <span data-katex="\\operatorname{GVIF}_{\\text{adj}}">GVIF_adj</span> to <b>${data.DomainGvifCentered}</b> without changing predictions or <span data-katex="R^2">R²</span>.</div>
        </article>
      </div><p class="slide-foot">RQ1 · car::Anova(type = 3) and mean-centered interaction diagnostics (Faraway, Ch. 8)</p>`,
    },
    {
      title: 'Five residual bands justify Pairs Bootstrap', theme: 'editorial chart-slide',
      content: `<div class="evidence-layout">
          <div class="evidence-claim">
            <strong>5 bands</strong><span>Discrete Y ∈ {0, 1, 2, 3, 4}</span>
            <p>Residuals vs. Fitted forms 5 parallel diagonal stripes; Q-Q shows light discrete tails.</p>
            <p class="evidence-detail" data-build="2">At n = ${data.TrainSize}, CLT keeps t/F tests robust — and motivates <b>Non-parametric Pairs Bootstrap (R = 1,000)</b> for distribution-free CIs.</p>
          </div>
          ${chartPreview('residuals')}
        </div><p class="slide-foot">Faraway, Ch. 6 &amp; 12 · OLS residual diagnostics on the full training design</p>`,
    },
    haloSlide,
    movie('Judge scores move together', '03_halo_vs_human_threejs', 44),
    {
      title: 'More overlap in Clef scores', theme: 'editorial chart-slide',
      content: `<div class="evidence-layout">
          <div class="evidence-claim">
            <strong>${number(data.VifRatio, '×', 1)}</strong><span>Maximum VIF</span>
            <p>Clef 9B <b>${data.MatchJudgeVif}</b> · Human <b>${data.MatchHumanVif}</b></p>
            <p class="evidence-detail" data-build="2"><code>X4_depth</code> correlates equally with <code>human_verbosity</code> (+0.365) and <code>human_complexity</code> (+0.365) — conflating length with depth.</p>
            <div class="evidence-actions" data-build="2">${chartButton('correlation', 'Ten-rubric heatmap')} ${chartButton('discriminant', 'Original R plot')}</div>
          </div>
          ${chartPreview('matched')}
        </div><p class="slide-foot">RQ2 · Same responses, four attributes per design · VIF is computed within each source.</p>`,
    },
    remedySlide,
    movie('Three ways to stabilize weights', '04_regularization_geometry_pcr_threejs', 50),
    {
      title: 'Lasso cuts sign reversals', theme: 'editorial chart-slide',
      content: `<div class="evidence-layout">
          <div class="evidence-claim">
            <strong>${number(data.LassoFlip, '%', 2)}</strong><span>Lasso opposite-sign rate</span>
            <p>OLS ${data.OlsFlip}% · Ridge ${data.RidgeFlip}% (CI −${data.RidgeWidthDrop}%)</p>
            <p class="evidence-detail" data-build="2">Ridge narrows CIs by ${data.RidgeWidthDrop}% but still flips <code>X5_clarity</code> (${data.RidgeClarityFlip}%) and <code>X4_depth</code> (${data.RidgeDepthFlip}%).</p>
          </div>
          ${chartPreview('bootstrap')}
        </div><p class="slide-foot">RQ3 · 1,000 pairs bootstrap resamples · Marginal correlation supplies the reference sign</p>`,
    },
    {
      title: 'PCR & Non-Negative Ridge', theme: 'editorial explanation',
      content: `<div class="dual-audit-grid">
        <article class="audit-sheet">
          <span class="audit-kicker">UNSUPERVISED LIMIT · PCR &amp; ELASTIC NET</span>
          <h2>PCR keeps ${data.Components} of ${data.MaxComponents} PCs</h2>
          <div class="audit-metric">${data.Components} / ${data.MaxComponents} PCs</div>
          <p>Because PCR maximizes <span data-katex="\\operatorname{Var}(X)">Var(X)</span> without seeing <span data-katex="Y">Y</span>, 10-fold CV must keep nearly all components. PC1 is the uniform Halo; PC2 is Length &amp; Style.</p>
          <div class="audit-rule" data-build="2"><b>Elastic Net</b> (<span data-katex="\\alpha = 0.5"></span>) groups collinear rubrics and matches held-out fit (Test <span data-katex="R^2 = ${data.EnetRsq}"></span>).</div>
        </article>
        <article class="audit-sheet is-brick" data-build="3">
          <span class="audit-kicker">SAFE DEPLOYMENT RULE · ZERO REWARD HACKING</span>
          <h2>Lasso or Non-Negative Ridge</h2>
          <div class="audit-metric">lower.limits = 0</div>
          <p>Use <b>Lasso</b> (${data.LassoFlip}% flips, Test <span data-katex="R^2 = ${data.LassoRsq}"></span>) when pruning 5/10 redundant rubrics is allowed.</p>
          <div class="audit-rule">When all 10 monotonic rubrics must stay active, enforce <b>Non-Negative Ridge</b> (<code>glmnet(..., lower.limits = 0)</code>) to guarantee zero sign flips.</div>
        </article>
      </div><p class="slide-foot">RQ3 · Shared 10-fold CV across all 5 models · ${chartButton('pcr', 'PCR scree')} ${chartButton('lasso', 'Lasso path')}</p>`,
    },
    {
      title: 'Effective df & why BIC picks Elastic Net', theme: 'editorial explanation',
      content: `<div class="dual-audit-grid">
        <article class="audit-sheet">
          <span class="audit-kicker">HAT-MATRIX TRACE · EFFECTIVE DEGREES OF FREEDOM</span>
          <h2>Shrinking complexity smoothly</h2>
          <div class="math" data-katex="df_{\\text{eff}}(\\lambda) = 1 + \\sum_{j=1}^{p} \\dfrac{d_j^2}{d_j^2 + \\lambda_{\\text{rss}}}">df_eff(λ)</div>
          <p>Ridge cuts <span data-katex="df_{\\text{eff}}"></span> from 16 (OLS) to <b>12.20</b>; Lasso (<span data-katex="1 + |\\mathcal{A}|"></span>, Zou et al. 2007) drops to <b>11.00</b>; Elastic Net reaches <b>10.31</b>.</p>
          <div class="audit-rule" data-build="2">PCR retains <code>1 + 13 = 14.00</code> effective degrees of freedom.</div>
        </article>
        <article class="audit-sheet is-brick" data-build="3">
          <span class="audit-kicker">MODEL SELECTION · AIC / Cₚ VS. BIC</span>
          <h2>Why AIC &amp; BIC disagree</h2>
          <div class="math" data-katex="\\text{AIC}: 2\\,df_{\\text{eff}} \\quad \\text{vs.} \\quad \\text{BIC}: \\ln(1598)\\,df_{\\text{eff}} = 7.38\\,df_{\\text{eff}}">2 df vs 7.38 df</div>
          <p>At <span data-katex="n = 1{,}598"></span>, BIC penalizes each extra parameter <b>3.7× harder</b> than AIC or Mallows' <span data-katex="C_p"></span>.</p>
          <div class="audit-rule"><b>Ridge</b> wins AIC &amp; <span data-katex="C_p"></span>, while <b>Elastic Net</b> (<span data-katex="df = 10.31"></span>) wins BIC cleanly.</div>
        </article>
      </div><p class="slide-foot">Study Monograph §7 · Zou, Hastie &amp; Tibshirani (2007) unbiased df for Lasso</p>`,
    },
    movie('A larger judge, similar collinearity', '05_scaling_paradox_9b_27b_threejs', 34),
    {
      title: '27B lifts fit and validity — not the Halo', theme: 'editorial chart-slide',
      content: `<div class="evidence-layout">
          <div class="evidence-claim compact-num">
            <strong>+${data.RsqLift}%</strong><span>Ridge Test R² (${data.SmallRidge} → ${data.LargeRidge})</span>
            <p>4×4 Gap <b>+${data.GapLift}%</b> (${data.GapSmall} → ${data.GapLarge}) · CI <b>−${data.IntervalDrop}%</b></p>
            <p class="evidence-detail" data-build="2"><b>Paradox:</b> GVIF<sub>adj</sub> still rises (${data.SmallGvif} → ${data.LargeGvif}), κ rises (${data.SmallKappa} → ${data.LargeKappa}), and <b>${data.LargeFlips}/10</b> rubrics still flip sign. Narrower CIs come from ${data.SpreadRatio}× wider <span data-katex="S_{xx}">S_xx</span>.</p>
            <div class="evidence-actions" data-build="2">${chartButton('scaling', 'Full R scaling plot')}</div>
          </div>
          ${chartPreview('scalingSummary')}
        </div><p class="slide-foot">RQ4 · Clef-flash (9B) vs. Clef Flagship (27B) · Same 2,000 HelpSteer2 rows on A100-80GB</p>`,
    },
    {
      title: 'Before you use the weights', theme: 'dark recap summary-slide', recap: true,
      content: `<div class="summary-grid">
        <div class="summary-main" data-build="1">
          <div class="contour summary-art" aria-hidden="true">
            <i class="contour-x"></i><i class="contour-y"></i>${contour}<i class="contour-dot"></i>
          </div>
          <div class="summary-line"><b>Check the design.</b><span>Equal fit can hide uncertain weights.</span></div>
        </div>
        <div class="summary-stat" data-build="2"><b>${data.VifRatio}×</b><span>Matched maximum VIF</span></div>
        <div class="summary-stat" data-build="3"><b>${data.LassoFlip}%</b><span>Lasso opposite signs</span></div>
        <div class="summary-stat" data-build="4"><b>−${data.IntervalDrop}%</b><span>Mean OLS interval width</span></div>
      </div><div class="clip-links"><button type="button" data-action="recap">Play recap · 60 s</button></div>`,
    },
    {
      title: 'Evidence and methods', theme: 'editorial source-slide',
      content: `<div class="source-shelf">
        ${cover('deepseekmath.png', 'DeepSeekMath', sources.grpo)}
        ${cover('deepseek-r1.png', 'DeepSeek-R1', reference.r1)}
        ${cover('helpsteer2.png', 'HelpSteer2', reference.datasetPaper)}
        ${cover('faraway.png', 'Linear Models with R', reference.faraway)}
      </div>
      <div class="reading source-links">
        ${external(report, 'Full study PDF')}
        ${external(charts.matched[3], 'Matched heatmap PDF')}
        ${external(charts.bootstrap[3], 'Bootstrap intervals PDF')}
        ${external(sources.data, 'Dataset card')}
        ${external('https://huggingface.co/Cloudflare', 'Cloudflare Clef')}
      </div>`,
    },
  ];
})();
