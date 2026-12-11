(() => {
  'use strict';

  const data = window.seminarData;
  if (!data) return;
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
    <div class="clip-links"><button class="play-again" type="button" data-action="play">Play clip</button>
    <button class="close-clip" type="button" data-action="close">Back to poster</button>
    <a href="assets/videos/${stem}.mp4" target="_blank" rel="noopener">Open MP4 ↗</a></div>`,
  });
  const row = (name, value, max, step, accent = false, suffix = '') =>
    `<div class="bar-row${accent ? ' accent' : ''}" data-build="${step}">
      <span class="bar-label">${name}</span>
      <span class="bar-plot"><span class="bar-fill" style="--bar:${value / max * 100}%"></span>
      <strong>${value}${suffix}</strong></span>
    </div>`;

  const mark = (name, className = '') =>
    `<img class="brand-mark ${className}" src="assets/brands/${name}.png" alt="">`;
  const external = (url, label) => `<a href="${url}" target="_blank" rel="noopener">${label} ↗</a>`;
  const sources = {
    data: 'https://huggingface.co/datasets/nvidia/HelpSteer2',
    jev: 'https://typesafe.ai/blog/introducing-system-one-models-and-jev',
    clef: 'https://blog.cloudflare.com/clef-decision-models/',
    colab: 'https://research.google.com/colaboratory/faq.html',
    grpo: 'https://arxiv.org/abs/2402.03300',
  };
  const helpfulness = [data.HelpZero, data.HelpOne, data.HelpTwo, data.HelpThree, data.HelpFour];

  const opening = [
    {
      title: 'Same training fit. Opposite winner.', theme: 'dark explanation ranking',
      content: `<div class="explain-body">
        <p class="lead-line">If two rubric scores always agree, the training data only identify the sum of their weights.</p>
        <table class="rank-table">
          <thead><tr><th scope="col">New answer</th><th scope="col">Rubric scores</th>
          <th scope="col">Weights (1, 1)</th><th scope="col">Weights (3, −1)</th></tr></thead>
          <tbody><tr><th scope="row">A</th><td>(3, 4)</td><td><b>7</b></td><td><b data-build="2">5</b></td></tr>
          <tr><th scope="row">B</th><td>(4, 2)</td><td>6</td><td><b class="new-winner" data-build="2">10</b></td></tr></tbody>
        </table>
        <p class="takeaway" data-build="3">Which answer will training reinforce?</p>
      </div><p class="slide-foot">Illustrative example · Two rubric scores on a 0–4 scale</p>`,
    },
    {
      title: 'A reward is a training signal', theme: 'explanation',
      content: `<div class="explain-body">
        <div class="path-flow">
          <div><strong>One prompt</strong><span>Sample several responses</span></div><i aria-hidden="true">→</i>
          <div data-build="1"><strong>Rubric scores</strong><span>Judge each response</span></div><i aria-hidden="true">→</i>
          <div data-build="2"><strong>Scalar reward</strong><span>Rank within the group</span></div>
        </div>
        <div class="formula-split">
          <div data-build="2"><strong class="math">Rᵢ = β₀ + xᵢᵀβ</strong><p>Fit rubric weights to human helpfulness.</p></div>
          <div data-build="3"><strong class="math">Aᵢ = (Rᵢ − μ<sub>R</sub>) / (σ<sub>R</sub> + ε)</strong><p>Group normalization preserves reward order.</p></div>
        </div>
      </div><p class="slide-foot">Reward-model audit · ${external(sources.grpo, 'GRPO paper')}</p>`,
    },
  ];

  const dataSlides = [
    {
      title: 'What is in HelpSteer2?', theme: 'explanation dataset',
      content: `<div class="explain-body split-explain">
        <div>
          <div class="brand-line">${mark('nvidia')} ${mark('huggingface')} <strong>nvidia/HelpSteer2</strong></div>
          <div class="label-stack">
            <p>One row · prompt + assistant response</p>
            <p data-build="1"><b>Target</b> · Human helpfulness, 0–4</p>
            <p data-build="2"><b>Audit labels</b> · Correctness, coherence, complexity, verbosity</p>
          </div>
        </div>
        <div aria-label="Helpfulness distribution for the project sample">
          <b class="chart-label">Human helpfulness in our ${data.SampleSize} rows</b>
          <div class="rating-chart">
            ${helpfulness.map((count, grade) => `<div data-build="3">
              <b>${count}</b><span style="--height:${count / Math.max(...helpfulness) * 100}%"></span>
              <i>${grade}</i></div>`).join('')}
          </div>
        </div>
      </div><p class="slide-foot">Stratified sample from the public training split · Seed 42 · ${external(sources.data, 'Dataset card')}</p>`,
    },
    {
      title: 'How a judge becomes a data pipeline', theme: 'explanation pipeline',
      content: `<div class="explain-body">
        <div class="path-flow">
          <div><div class="brand-line">${mark('huggingface')}<strong>Source</strong></div><span>Prompt, response, human labels</span></div><i aria-hidden="true">→</i>
          <div data-build="1"><div class="brand-line">${mark('python')}${mark('googlecloud')}${mark('nvidia')}</div>
            <strong>Score on Colab</strong><span>NVIDIA A100 · 80 GB VRAM</span></div><i aria-hidden="true">→</i>
          <div data-build="2"><div class="brand-line">${mark('r')}<strong>Analyze in R</strong></div>
            <span>${data.TrainSize} train · ${data.TestSize} test</span></div>
        </div>
        <p class="takeaway" data-build="3">CSV handoff · 10 AI rubrics + domain + length → human helpfulness</p>
      </div><p class="slide-foot">Sequential GPU inference · Domain-stratified R split · ${external(sources.colab, 'Colab FAQ')}</p>`,
    },
    {
      title: 'From Jev to Clef', theme: 'explanation decision',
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
      title: 'Python extracts the scores', theme: 'dark explanation code-slide',
      content: `<div class="explain-body code-layout">
        <div class="code-panel">
          <p class="brand-line">${mark('python')} <span>extract_features.py · abridged</span></p>
          <pre><code><span>request = {</span>
  <span class="code-key">"state"</span>: {<span class="code-key">"prompt"</span>: prompt, <span class="code-key">"response"</span>: response},
  <span class="code-key">"questions"</span>: questions,
  <span class="code-key">"model"</span>: request_model_name,
}
answers = systemone(model, processor, request)[<span class="code-key">"answers"</span>]
<span class="code-emphasis" data-build="2">scores = {key: answers[key]["score"] for key in RUBRIC_COLS}</span></code></pre>
        </div>
        <div class="code-notes">
          <p>9B first · 27B second</p>
          <p data-build="1">bfloat16 on NVIDIA A100</p>
          <p data-build="2">Checkpoint every 25 rows</p>
          <p data-build="3">Export <code>real_clef_reward.csv</code></p>
        </div>
      </div>`,
    },
    {
      title: 'R fits and audits the weights', theme: 'dark explanation code-slide',
      content: `<div class="explain-body code-layout">
        <div class="code-panel">
          <p class="brand-line">${mark('r')} <span>R analysis · abridged</span></p>
          <pre><code>dat <span class="code-key">&lt;-</span> load_and_split_data(seed = 42)
fit <span class="code-key">&lt;-</span> lm(dat$form_full, data = dat$train_df)
<span data-build="2">car::vif(fit)
svd(scale(dat$X_train))$d</span>
<span class="code-emphasis" data-build="3">run_beta_stability_bootstrap(dat, R_boot = 1000)</span></code></pre>
        </div>
        <div class="code-notes">
          <p>Fit 10 rubric weights + factor controls</p>
          <p data-build="1">Four auxiliary human labels stay in the audit</p>
          <p data-build="3">Evaluate on held-out rows</p>
        </div>
      </div>`,
    },
  ];

  const rankAndSvd = [
    {
      title: 'Exact dependence makes weights non-unique', theme: 'explanation',
      content: `<div class="explain-body proof">
        <div><strong class="math">Xv = 0, &nbsp;v ≠ 0</strong><p>A nonzero direction disappears in the design matrix.</p></div>
        <div data-build="2"><strong class="math">X(β + tv) = Xβ</strong><p>Move along that direction. Predictions and RSS stay fixed.</p></div>
        <div class="example-band" data-build="3"><span>Dummy-variable trap</span>
          <b class="math">1 = D₁ + D₂ + D₃ + D₄</b><p>Keep an intercept and omit one domain level.</p></div>
      </div>`,
    },
    {
      title: 'Small singular values amplify noise', theme: 'explanation',
      content: `<div class="explain-body proof">
        <div><strong class="math">X = UΣVᵀ</strong><p>The singular value sₖ measures how much X stretches direction vₖ.</p></div>
        <div data-build="2"><strong class="math">vₖᵀβ̂ = (uₖᵀy) / sₖ</strong><p>The least-squares estimate divides the response projection by sₖ.</p></div>
        <div class="example-band" data-build="3"><b class="math">Var(vₖᵀβ̂ ∣ X) = σ² / sₖ²</b>
          <p>Ten times smaller sₖ gives 100 times more variance.</p></div>
      </div><p class="slide-foot">Full column rank · Centered design · Homoskedastic errors</p>`,
    },
  ];

  const vifSlide = {
    title: 'A coefficient needs its own variation', theme: 'explanation',
    content: `<div class="explain-body proof">
      <div><strong class="math">zⱼ = xⱼ − x̂ⱼ</strong><p>Regress xⱼ on the other columns. Keep what they cannot explain.</p></div>
      <div data-build="2"><strong class="math">‖zⱼ‖² = S<sub>xx,j</sub>(1 − Rⱼ²)</strong><p>Rⱼ² measures how well the other predictors recover xⱼ.</p></div>
      <div class="example-band" data-build="3"><b class="math">Var(β̂ⱼ ∣ X) = σ² · VIFⱼ / S<sub>xx,j</sub></b>
        <p>VIFⱼ = 1/(1 − Rⱼ²) · At Rⱼ² = 0.90, the variance multiplier is 10.</p></div>
    </div><p class="slide-foot">Frisch–Waugh–Lovell · S<sub>xx,j</sub> is the centered sum of squares</p>`,
  };

  const haloSlide = {
    title: 'A shared impression can drive several scores', theme: 'explanation halo',
    content: `<div class="explain-body split-explain">
      <div class="proof compact-proof">
        <div><strong class="math">xⱼ = λⱼh + eⱼ</strong><p>A common impression h can pull rubrics together.</p></div>
        <div data-build="2"><strong>Same rows, two rating sources</strong><p>Compare overlap within each four-score design.</p></div>
        <div data-build="3"><strong>Compare across sources</strong><p>Do matched attributes correlate more than off-diagonal pairs?</p></div>
      </div>
      <div class="matched-grid" data-build="2">
        <b>Human</b><b>Clef 9B</b>
        <span>Correctness</span><span>Correctness</span>
        <span>Coherence</span><span>Coherence</span>
        <span>Complexity</span><span>Depth*</span>
        <span>Verbosity</span><span>Conciseness*</span>
      </div>
    </div><p class="slide-foot">Illustrative shared-factor model · *Approximate matches</p>`,
  };

  const remedySlide = {
    title: 'How each remedy changes the fit', theme: 'explanation',
    content: `<div class="explain-body remedy-grid">
      <article><strong>Ridge</strong><b class="math">λ‖β‖₂²</b><p>Shrinks weak directions smoothly.</p></article>
      <article data-build="2"><strong>Lasso</strong><b class="math">λ‖β‖₁</b><p>Can set redundant weights to zero.</p></article>
      <article data-build="3"><strong>Elastic Net</strong><b class="math">L₁ + L₂</b><p>Balances selection and shrinkage.</p></article>
      <article data-build="4"><strong>PCR</strong><b class="math">β̂ = V<sub>k</sub>α̂</b><p>Fits retained PCs, then maps weights back.</p></article>
    </div><p class="slide-foot">Compare held-out fit and coefficient stability · Same training folds</p>`,
  };

  window.seminarSlides = [
    {
      title: 'When AI judges agree too much', theme: 'dark hero',
      content: `<span class="hero-kicker">HCMUS · Statistical Modeling Seminar</span>
        <p class="hero-sub">Multicollinearity in<br>GRPO reward models</p>
        <p class="hero-sample">${data.SampleSize} HelpSteer2 responses</p>
        <div class="contour" role="img" aria-label="An elongated loss contour with two near-equivalent solutions">
          <i class="contour-x"></i><i class="contour-y"></i>${contour}
          <i class="contour-dot"></i><span class="x-label">β₁</span><span class="y-label">β₂</span>
        </div>`,
    },
    ...opening,
    movie('One weight changes the ranking', '02_grpo_reward_hacking_threejs', 36),
    ...dataSlides,
    {
      title: 'Same fit. Different weights.', theme: 'geometry', firstBuild: 0,
      content: `<div class="vector-plot" aria-label="Two predictor vectors approach the same direction">
        <i class="axis-x"></i><i class="axis-y"></i><i class="vector vector-one"></i>
        <span class="vector vector-two"><span class="vector-label second">x₂</span></span>
        <span class="vector-label first">x₁</span>
        <span class="angle-note" data-build="1">θ ≈ 21.7°</span>
      </div>
      <div class="equation" data-build="2"><strong>r = cos θ</strong><p>Centered columns · Unit length</p></div>`,
    },
    ...rankAndSvd,
    movie('The loss valley flattens', '01_multicollinearity_geometry_threejs', 32),
    vifSlide,
    {
      title: 'Three checks for stability',
      content: `<div class="checks">
        <div data-build="1"><strong>Adj. GVIF</strong><span>Term overlap · GVIF<sup>1/(2df)</sup></span></div>
        <div data-build="2"><strong>κ</strong><span>Weakest direction · s<sub>max</sub> / s<sub>min</sub></span></div>
        <div data-build="3"><strong>Bootstrap</strong><span>Refit on resampled training rows</span></div>
      </div>`,
    },
    {
      title: 'Task domain still matters',
      content: `<div class="domain-stat">
        <strong data-build="1">${number(data.DomainF, '', 2)}</strong>
        <span data-build="1">Partial F statistic for the domain block</span>
        <p data-build="2">Joint test · Compare the model with and without all domain terms.</p>
      </div><p class="slide-foot">RQ1 · HelpSteer2 training split</p>`,
    },
    haloSlide,
    movie('Judge scores move together', '03_halo_vs_human_threejs', 44),
    {
      title: 'More overlap in Clef scores',
      content: `<div class="comparison">
        <div class="hero-number" data-build="3"><strong>${number(data.VifRatio, '×', 1)}</strong>
          <span>Maximum VIF ratio</span><p>Clef 9B vs. human ratings</p></div>
        <div class="comparison-bars">
          ${row('Human ratings', data.MatchHumanVif, 8, 1)}
          ${row('Clef 9B', data.MatchJudgeVif, 8, 2, true)}
        </div>
      </div><p class="slide-foot">RQ2 · Four matched attributes · Same responses</p>`,
    },
    remedySlide,
    movie('Three ways to stabilize weights', '04_regularization_geometry_pcr_threejs', 50),
    {
      title: 'Lasso cuts sign reversals',
      content: `<div class="estimator-bars">
        ${row('OLS', data.OlsFlip, 40, 1, false, '%')}
        ${row('Ridge', data.RidgeFlip, 40, 2, false, '%')}
        ${row('Lasso', data.LassoFlip, 40, 3, true, '%')}
      </div>
      <p class="chart-caption" data-build="1">Mean opposite-sign rate · 1,000 resamples</p>
      <p class="slide-foot">RQ3 · Reference sign from each marginal correlation</p>`,
    },
    movie('A larger judge, similar collinearity', '05_scaling_paradox_9b_27b_threejs', 34),
    {
      title: 'Narrower intervals at 27B',
      content: `<div class="comparison scaling">
        <div class="hero-number" data-build="2"><strong>${number(data.IntervalDrop, '%')}</strong>
          <span>Narrower OLS CIs</span></div>
        <div class="metric-lines">
          <div data-build="1"><span>Mean interval width</span><strong>${data.SmallCI} → ${data.LargeCI}</strong></div>
          <div data-build="3"><span>Condition number</span><strong>${data.SmallKappa} → ${data.LargeKappa}</strong></div>
          <p data-build="3">Mean S<sub>xx</sub> grows ${data.SpreadRatio}×</p>
        </div>
      </div><p class="slide-foot">RQ4 · Clef 9B → 27B · Same training rows</p>`,
    },
    {
      title: 'Before you use the weights', theme: 'dark recap', recap: true,
      content: `<div class="recap-grid">
        <div class="recap-design" data-build="1"><strong>Check the design</strong><b>1 = ∑ Dⱼ</b><span>Use one reference level</span></div>
        <div class="recap-overlap" data-build="2"><b>${data.VifRatio}×</b><strong>Measure overlap</strong><span>Matched max VIF</span></div>
        <div data-build="3"><b>${data.LassoFlip}%</b><strong>Check signs</strong><span>Lasso opposite signs</span></div>
        <div data-build="4"><b>−${data.IntervalDrop}%</b><strong>Audit scale</strong><span>OLS interval width</span></div>
      </div><div class="clip-links"><button type="button" data-action="recap">▶ Play recap · 60 s</button>
      <a href="assets/videos/teaser_reward_ranking_9x16.mp4" target="_blank" rel="noopener">Open MP4 ↗</a></div>`,
    },
    {
      title: 'Evidence and methods',
      content: `<div class="reading">
        <div><strong>Full study</strong><a href="assets/reading/statistical_modeling_report.pdf" target="_blank" rel="noopener">Quarto report ↗</a></div>
        <div><strong>Plots</strong><span><a href="assets/charts/seminar_cross_method.pdf" target="_blank" rel="noopener">Matched heatmap ↗</a>
          <a href="assets/charts/seminar_bootstrap.pdf" target="_blank" rel="noopener">Bootstrap intervals ↗</a></span></div>
        <div><strong>Data &amp; models</strong><span><a href="https://huggingface.co/datasets/nvidia/HelpSteer2" target="_blank" rel="noopener">HelpSteer2 ↗</a>
          <a href="https://huggingface.co/Cloudflare" target="_blank" rel="noopener">Cloudflare Clef ↗</a></span></div>
      </div>`,
    },
  ];
})();
