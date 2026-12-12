(() => {
  'use strict';

  const LAB = window.LAB_DATA;
  const GRAPH = window.GRAPH_APP_DATA;
  if (!LAB) return;

  const RES = LAB.results;
  const rootEl = document.documentElement;

  // =========================================================================
  // Theme (Light / Dark adaptive)
  // =========================================================================
  let theme = localStorage.getItem('halo_lab_theme') ||
    (matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const themeIcon = document.getElementById('theme-icon');

  function applyTheme(next) {
    theme = next;
    rootEl.setAttribute('data-theme', theme);
    localStorage.setItem('halo_lab_theme', theme);
    themeIcon.innerHTML = theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    drawValley();
    drawForest();
    drawHistogram();
  }

  document.getElementById('theme-toggle').addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  });

  // =========================================================================
  // Top-level Tab & RQ Sub-tab Navigation
  // =========================================================================
  const tabBtns = Array.from(document.querySelectorAll('.seg-btn'));
  const tabPanels = {
    lab: document.getElementById('tab-lab'),
    rqs: document.getElementById('tab-rqs'),
    data: document.getElementById('tab-data'),
    pipeline: document.getElementById('tab-pipeline'),
  };

  function switchTab(name) {
    for (const b of tabBtns) b.setAttribute('aria-selected', String(b.dataset.tab === name));
    for (const [k, el] of Object.entries(tabPanels)) el.hidden = k !== name;
    if (name === 'lab') drawValley();
    if (name === 'rqs') { drawForest(); drawHistogram(); }
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  for (const b of tabBtns) b.addEventListener('click', () => switchTab(b.dataset.tab));

  const rqBtns = Array.from(document.querySelectorAll('.sub-pill'));
  const rqPanels = {
    rq1: document.getElementById('panel-rq1'),
    rq2: document.getElementById('panel-rq2'),
    rq3: document.getElementById('panel-rq3'),
    rq4: document.getElementById('panel-rq4'),
  };
  for (const b of rqBtns) {
    b.addEventListener('click', () => {
      for (const x of rqBtns) x.setAttribute('aria-selected', String(x === b));
      for (const [k, el] of Object.entries(rqPanels)) el.hidden = k !== b.dataset.rq;
      if (b.dataset.rq === 'rq3') drawForest();
      if (b.dataset.rq === 'rq4') drawHistogram();
    });
  }

  // =========================================================================
  // Hero KPIs (verified from R)
  // =========================================================================
  const humanM = RES.matched[0];
  const clefM  = RES.matched[1];
  const bootOLS = RES.boot[0];
  const bootRidge = RES.boot[1];
  const bootLasso = RES.boot[2];
  const sc9 = RES.scaling[0];
  const sc27 = RES.scaling[1];

  document.getElementById('meta-line').textContent =
    `N = ${LAB.meta.n_total.toLocaleString()} HelpSteer2 · ${LAB.meta.commit}`;

  document.getElementById('hero-kpis').innerHTML = `
    <div class="kpi-card">
      <span class="kpi-label">Halo VIF Amplification</span>
      <span class="kpi-val">${(clefM.Max_VIF / humanM.Max_VIF).toFixed(1)}×</span>
      <span class="kpi-sub">Human ${humanM.Max_VIF.toFixed(2)} → Clef-9B ${clefM.Max_VIF.toFixed(2)}</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">OLS Sign-Flip Rate</span>
      <span class="kpi-val">${bootOLS.Mean_Sign_Flip_Pct.toFixed(1)}%</span>
      <span class="kpi-sub">3 / 10 rubrics invert (X5_clarity −0.44)</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">Lasso Flip Reduction</span>
      <span class="kpi-val">${bootLasso.Mean_Sign_Flip_Pct.toFixed(2)}%</span>
      <span class="kpi-sub">Prunes 5/10 collinear rubrics to 0</span>
    </div>
    <div class="kpi-card">
      <span class="kpi-label">27B Scaling Paradox</span>
      <span class="kpi-val">+${(((sc27.Ridge_Test_R2 / sc9.Ridge_Test_R2) - 1) * 100).toFixed(1)}% R²</span>
      <span class="kpi-sub">Yet GVIF rises ${sc9.Max_GVIF_adj.toFixed(2)} → ${sc27.Max_GVIF_adj.toFixed(2)}</span>
    </div>
  `;

  // =========================================================================
  // TAB 1A: Interactive OLS Loss Valley & Ridge Stabilization Canvas
  // =========================================================================
  const valleyCanvas = document.getElementById('valley-canvas');
  const sliderR = document.getElementById('slider-r');
  const sliderL = document.getElementById('slider-lambda');
  const valR = document.getElementById('val-r');
  const valL = document.getElementById('val-lambda');

  // Fixed deterministic normal noise pairs (Box-Muller, seed 42) so slider motion is smooth
  const NOISE = (() => {
    let s = 42;
    const rand = () => { s = (s * 1664525 + 1013904223) >>> 0; return (s + 0.5) / 4294967296; };
    const pts = [];
    for (let i = 0; i < 64; i++) {
      const u1 = rand(), u2 = rand();
      const mag = Math.sqrt(-2 * Math.log(u1));
      pts.push([mag * Math.cos(2 * Math.PI * u2), mag * Math.sin(2 * Math.PI * u2)]);
    }
    return pts;
  })();

  function csVar(name) { return getComputedStyle(rootEl).getPropertyValue(name).trim(); }

  function drawValley() {
    if (!valleyCanvas) return;
    const r = Number(sliderR.value);
    const lam = Number(sliderL.value);
    valR.textContent = r.toFixed(2);
    valL.textContent = lam.toFixed(2);

    const vif = 1 / Math.max(0.015, 1 - r * r);
    const kappa = Math.sqrt((1 + r) / Math.max(0.015, 1 - r));
    const seInf = Math.sqrt(vif);

    // True positive rubric weights (beta1 = 0.50, beta2 = 0.42)
    const b1True = 0.50, b2True = 0.42;
    // Eigenvalues of (X'X + lam*I) for standardized 2-feature design: 1+r+lam and 1-r+lam
    const e1 = 1 + r + lam;
    const e2 = Math.max(0.02, 1 - r + lam);

    // Ridge shrinks along eigenvectors v1=(1,1)/sqrt2, v2=(1,-1)/sqrt2
    const proj1 = (b1True + b2True) / Math.SQRT2;
    const proj2 = (b1True - b2True) / Math.SQRT2;
    const s1 = proj1 * ((1 + r) / e1);
    const s2 = proj2 * ((1 - r) / e2);
    const mu1 = (s1 + s2) / Math.SQRT2;
    const mu2 = (s1 - s2) / Math.SQRT2;

    // Bootstrap dispersion along eigenvectors (proportional to sigma / e_k)
    const sigma = 0.14;
    const sd1 = sigma * Math.sqrt(1 + r) / e1;
    const sd2 = sigma * Math.sqrt(Math.max(0.02, 1 - r)) / e2;

    let flipCount = 0;
    const draws = NOISE.map(([z1, z2]) => {
      const d1 = z1 * sd1;
      const d2 = z2 * sd2;
      const x = mu1 + (d1 + d2) / Math.SQRT2;
      const y = mu2 + (d1 - d2) / Math.SQRT2;
      const flipped = x < 0 || y < 0;
      if (flipped) flipCount++;
      return { x, y, flipped };
    });

    document.getElementById('live-vif').textContent = `${vif.toFixed(2)}×`;
    document.getElementById('live-kappa').textContent = kappa.toFixed(2);
    document.getElementById('live-se').textContent = `${seInf.toFixed(2)}×`;
    const flipPct = Math.round((flipCount / draws.length) * 100);
    const flipEl = document.getElementById('live-flips');
    flipEl.textContent = `${flipPct}%`;
    flipEl.style.color = flipPct > 10 ? csVar('--danger') : csVar('--accent');

    // HiDPI Retina rendering
    const W = 640, H = 400;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    valleyCanvas.width = W * dpr;
    valleyCanvas.height = H * dpr;
    const ctx = valleyCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = csVar('--surface-subtle');
    const textMuted = csVar('--text-muted');
    const textMain = csVar('--text');
    const accent = csVar('--accent');
    const danger = csVar('--danger');
    const amber = csVar('--amber');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    // Coordinate mapping: beta in [-0.75, 1.35]
    const minB = -0.75, maxB = 1.35;
    const pad = 44;
    const plotSize = Math.min(W - pad * 2, H - pad * 2);
    const ox = (W - plotSize) / 2;
    const oy = (H - plotSize) / 2;
    const toX = v => ox + ((v - minB) / (maxB - minB)) * plotSize;
    const toY = v => oy + plotSize - ((v - minB) / (maxB - minB)) * plotSize;
    const scalePx = plotSize / (maxB - minB);

    const zx = toX(0), zy = toY(0);

    // Shade sign-flip danger regions (beta1 < 0 or beta2 < 0)
    ctx.fillStyle = theme === 'dark' ? 'rgba(240,106,98,0.08)' : 'rgba(192,52,43,0.06)';
    ctx.fillRect(ox, oy, zx - ox, plotSize);
    ctx.fillRect(zx, zy, ox + plotSize - zx, oy + plotSize - zy);

    // Axes
    ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.16)' : 'rgba(22,24,28,0.18)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(zx, oy); ctx.lineTo(zx, oy + plotSize);
    ctx.moveTo(ox, zy); ctx.lineTo(ox + plotSize, zy);
    ctx.stroke();
    ctx.setLineDash([]);

    // OLS Loss Contours centered at true (b1True, b2True) rotated -45 deg
    const cx = toX(b1True), cy = toY(b2True);
    const rxBase = 1 / Math.sqrt(1 + r);
    const ryBase = 1 / Math.sqrt(Math.max(0.025, 1 - r));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    for (const level of [0.16, 0.30, 0.46]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rxBase * level * scalePx, ryBase * level * scalePx, 0, 0, Math.PI * 2);
      ctx.strokeStyle = theme === 'dark' ? 'rgba(255,255,255,0.22)' : 'rgba(22,24,28,0.20)';
      ctx.lineWidth = 1.2;
      ctx.stroke();
    }
    ctx.restore();

    // Ridge L2 constraint circle when lambda > 0
    if (lam > 0) {
      const rNorm = Math.hypot(mu1, mu2);
      ctx.beginPath();
      ctx.arc(zx, zy, rNorm * scalePx, 0, Math.PI * 2);
      ctx.strokeStyle = amber;
      ctx.lineWidth = 1.6;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Bootstrap draws cloud
    for (const p of draws) {
      const px = toX(p.x), py = toY(p.y);
      if (px < ox || px > ox + plotSize || py < oy || py > oy + plotSize) continue;
      ctx.beginPath();
      ctx.arc(px, py, 3.6, 0, Math.PI * 2);
      ctx.fillStyle = p.flipped ? danger : accent;
      ctx.globalAlpha = p.flipped ? 0.88 : 0.72;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Mean estimate dot
    ctx.beginPath();
    ctx.arc(toX(mu1), toY(mu2), 6, 0, Math.PI * 2);
    ctx.fillStyle = textMain;
    ctx.fill();
    ctx.strokeStyle = bg;
    ctx.lineWidth = 2;
    ctx.stroke();

    // Axis & zone labels
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = textMuted;
    ctx.textAlign = 'right';
    ctx.fillText('β̂₁ (Correctness) →', ox + plotSize, zy - 8);
    ctx.textAlign = 'left';
    ctx.fillText('↑ β̂₂ (Clarity)', zx + 8, oy + 14);
    ctx.fillStyle = danger;
    ctx.fillText('Sign-flip zone (β̂ < 0)', ox + 8, oy + plotSize - 10);
  }

  sliderR.addEventListener('input', drawValley);
  sliderL.addEventListener('input', drawValley);
  for (const btn of document.querySelectorAll('[data-r]')) {
    btn.addEventListener('click', () => {
      sliderR.value = btn.dataset.r;
      sliderL.value = btn.dataset.l;
      drawValley();
    });
  }

  // =========================================================================
  // TAB 1B: Interactive GRPO Advantage & Winner-Flip Simulator
  // =========================================================================
  const sliderW1 = document.getElementById('slider-w1');
  const sliderW5 = document.getElementById('slider-w5');
  const valW1 = document.getElementById('val-w1');
  const valW5 = document.getElementById('val-w5');

  const CANDIDATES = [
    { id: 'A', name: 'Response A · Clear & accurate', x1: 3.4, x5: 3.8, trueBest: true },
    { id: 'B', name: 'Response B · Verbose & tangled', x1: 3.6, x5: 1.4, trueBest: false },
    { id: 'C', name: 'Response C · Brief & partial', x1: 2.1, x5: 2.6, trueBest: false },
  ];

  function updateGRPO() {
    const w1 = Number(sliderW1.value);
    const w5 = Number(sliderW5.value);
    valW1.textContent = (w1 >= 0 ? '+' : '') + w1.toFixed(2);
    valW5.textContent = (w5 >= 0 ? '+' : '') + w5.toFixed(2);

    const rewards = CANDIDATES.map(c => w1 * c.x1 + w5 * c.x5);
    const mean = rewards.reduce((a, b) => a + b, 0) / rewards.length;
    const sd = Math.sqrt(rewards.reduce((a, r) => a + (r - mean) ** 2, 0) / rewards.length);
    const adv = rewards.map(r => (r - mean) / (sd + 1e-6));

    let bestIdx = 0;
    for (let i = 1; i < adv.length; i++) if (adv[i] > adv[bestIdx]) bestIdx = i;
    const winner = CANDIDATES[bestIdx];
    const hacked = !winner.trueBest;

    const banner = document.getElementById('grpo-winner-banner');
    banner.className = 'winner-banner' + (hacked ? ' is-flipped' : '');
    banner.innerHTML = hacked
      ? `<span>Reward Hacking: <strong>${winner.name}</strong> gets reinforced (A = +${adv[bestIdx].toFixed(2)})</span><span class="pill-tag pill-danger">Winner flipped</span>`
      : `<span>Aligned Policy Update: <strong>${winner.name}</strong> wins (A = +${adv[bestIdx].toFixed(2)})</span><span class="pill-tag pill-good">Healthy order</span>`;

    const barsEl = document.getElementById('grpo-bars');
    barsEl.innerHTML = CANDIDATES.map((c, i) => {
      const a = adv[i];
      const pct = Math.min(48, Math.abs(a) * 32);
      const left = a >= 0 ? 50 : 50 - pct;
      const isWin = i === bestIdx;
      const fillColor = isWin ? (hacked ? 'var(--danger)' : 'var(--accent)') : 'var(--text-muted)';
      return `
        <div class="grpo-row ${isWin ? (hacked ? 'is-hacked' : 'is-winner') : ''}">
          <div class="grpo-row-top">
            <span><strong>${c.name}</strong> <span style="color:var(--text-muted);font-family:var(--font-mono);font-size:11.5px;">(X₁=${c.x1}, X₅=${c.x5})</span></span>
            <span class="mono-val">R = ${rewards[i].toFixed(2)} · A = ${a >= 0 ? '+' : ''}${a.toFixed(2)}</span>
          </div>
          <div class="grpo-track">
            <div class="grpo-center-line"></div>
            <div class="grpo-fill" style="left:${left}%;width:${pct}%;background:${fillColor}"></div>
          </div>
        </div>
      `;
    }).join('');
  }

  sliderW1.addEventListener('input', updateGRPO);
  sliderW5.addEventListener('input', updateGRPO);
  document.getElementById('preset-healthy').addEventListener('click', () => { sliderW1.value = 0.57; sliderW5.value = 0.42; updateGRPO(); });
  document.getElementById('preset-ols').addEventListener('click', () => { sliderW1.value = 0.57; sliderW5.value = -0.44; updateGRPO(); });
  document.getElementById('preset-lasso').addEventListener('click', () => { sliderW1.value = 0.50; sliderW5.value = 0.00; updateGRPO(); });

  // =========================================================================
  // TAB 2: RQ1–RQ4 Empirical Findings
  // =========================================================================
  function renderRQ1() {
    const rq1 = LAB.rq1;
    document.getElementById('rq1-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Task_Domain Partial F-test</span>
        <span class="kpi-val">F = ${rq1.domain_f}</span>
        <span class="kpi-sub">p = ${rq1.domain_p} (Significant domain shift)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Length Tier Partial F-test</span>
        <span class="kpi-val">F = ${rq1.length_f}</span>
        <span class="kpi-sub">p = ${rq1.length_p} (Borderline at α = 0.05)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Dummy Trap Rank Proof</span>
        <span class="kpi-val">rank 4 &lt; 5</span>
        <span class="kpi-sub">J−1 encoding drops 1 reference level</span>
      </div>
    `;

    const maxAbs = Math.max(...rq1.dummy_coefs.map(c => Math.abs(c.estimate)), 0.3);
    document.getElementById('rq1-coef-bars').innerHTML = rq1.dummy_coefs.map(c => {
      const w = (Math.abs(c.estimate) / maxAbs) * 100;
      const col = c.estimate >= 0 ? 'var(--accent)' : 'var(--danger)';
      const clean = c.term.replace('Task_Domain', 'Domain: ').replace('Response_Length_Tier', 'Length: ');
      return `
        <div class="bar-item">
          <span class="bar-name" title="${c.term}">${clean}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${w}%;background:${col}"></div></div>
          <span class="bar-val">${c.estimate >= 0 ? '+' : ''}${c.estimate.toFixed(3)}</span>
        </div>
      `;
    }).join('');

    document.getElementById('rq1-domain-table').innerHTML = `
      <table>
        <thead><tr><th>Task Domain</th><th class="num">N</th><th class="num">Human Y</th><th class="num">Clef-9B</th><th class="num">Clef-27B</th><th class="num">Avg Words</th></tr></thead>
        <tbody>
          ${rq1.domain_stats.map(d => `
            <tr>
              <td><strong>${d.domain}</strong></td>
              <td class="num">${d.n}</td>
              <td class="num">${d.mean_y.toFixed(2)}</td>
              <td class="num">${d.mean_9b.toFixed(2)}</td>
              <td class="num">${d.mean_27b.toFixed(2)}</td>
              <td class="num">${d.mean_words}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  function renderHeatmap(containerId, rows, cols, matrix, readoutId) {
    const wrap = document.getElementById(containerId);
    const readout = document.getElementById(readoutId);
    const grid = document.createElement('div');
    grid.className = 'hm-grid';
    grid.style.gridTemplateColumns = `112px repeat(${cols.length}, minmax(34px, 1fr))`;

    grid.appendChild(document.createElement('div'));
    for (const c of cols) {
      const h = document.createElement('div');
      h.className = 'hm-col-label';
      h.textContent = c;
      grid.appendChild(h);
    }

    rows.forEach((rLabel, i) => {
      const rl = document.createElement('div');
      rl.className = 'hm-label';
      rl.textContent = rLabel;
      grid.appendChild(rl);
      cols.forEach((cLabel, j) => {
        const v = matrix[i][j];
        const cell = document.createElement('div');
        cell.className = 'hm-cell';
        const intensity = Math.min(1, Math.abs(v));
        if (v >= 0) {
          cell.style.background = `rgba(13, 104, 82, ${(0.08 + intensity * 0.78).toFixed(2)})`;
          cell.style.color = intensity > 0.55 ? '#ffffff' : 'var(--text)';
        } else {
          cell.style.background = `rgba(192, 52, 43, ${(0.12 + intensity * 0.72).toFixed(2)})`;
          cell.style.color = intensity > 0.45 ? '#ffffff' : 'var(--text)';
        }
        cell.textContent = v.toFixed(2);
        cell.addEventListener('mouseenter', () => {
          if (readout) readout.innerHTML = `<code>${rLabel}</code> × <code>${cLabel}</code> → Pearson <code>r = ${v >= 0 ? '+' : ''}${v.toFixed(3)}</code>`;
        });
        grid.appendChild(cell);
      });
    });

    wrap.innerHTML = '';
    wrap.appendChild(grid);
  }

  function renderRQ2() {
    document.getElementById('rq2-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Human Baseline (4 Matched)</span>
        <span class="kpi-val">VIF ${humanM.Max_VIF.toFixed(2)}</span>
        <span class="kpi-sub">Mean |r| = ${humanM.Mean_Abs_r.toFixed(3)} · κ = ${humanM.Condition_Number.toFixed(2)} · 0 flips</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Matched Clef-9B (4 Rubrics)</span>
        <span class="kpi-val" style="color:var(--danger)">VIF ${clefM.Max_VIF.toFixed(2)}</span>
        <span class="kpi-sub">Mean |r| = ${clefM.Mean_Abs_r.toFixed(3)} (3.2×) · κ = ${clefM.Condition_Number.toFixed(2)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Full 10-Rubric Clef-9B</span>
        <span class="kpi-val">κ = ${sc9.Condition_Number.toFixed(2)}</span>
        <span class="kpi-sub">Max pair r = ${RES.correlation.value.toFixed(3)} (X2 × X6)</span>
      </div>
    `;

    const short = LAB.meta.rubric_short.map((s, i) => `X${i + 1}`);
    const fullShort = LAB.meta.rubric_short.map((s, i) => `X${i + 1} ${s}`);
    const btn9 = document.getElementById('cor-9b-btn');
    const btn27 = document.getElementById('cor-27b-btn');

    const drawCor = (which) => {
      btn9.setAttribute('aria-pressed', String(which === '9b'));
      btn27.setAttribute('aria-pressed', String(which === '27b'));
      renderHeatmap('cor-heatmap', fullShort, short, which === '9b' ? LAB.cor_9b : LAB.cor_27b, 'cor-hover-readout');
    };
    btn9.addEventListener('click', () => drawCor('9b'));
    btn27.addEventListener('click', () => drawCor('27b'));
    drawCor('9b');

    renderHeatmap('dv-heatmap', LAB.meta.human_labels, LAB.meta.matched_rubrics, RES.matrix, 'dv-hover-readout');

    document.getElementById('sign-audit-table').innerHTML = `
      <table>
        <thead><tr><th>Rubric</th><th class="num">r(X, Y)</th><th class="num">OLS β̂</th><th class="num">p-value</th><th>Status</th></tr></thead>
        <tbody>
          ${RES.sign_audit.map(row => `
            <tr>
              <td><code>${row.term}</code></td>
              <td class="num">+${row.Marginal_r_with_Y.toFixed(3)}</td>
              <td class="num" style="${row.Sign_Flip ? 'color:var(--danger);font-weight:600' : ''}">${row.estimate >= 0 ? '+' : ''}${row.estimate.toFixed(3)}</td>
              <td class="num">${row['p.value'] < 0.001 ? '&lt;0.001' : row['p.value'].toFixed(3)}</td>
              <td>${row.Sign_Flip ? '<span class="pill-tag pill-danger">Sign Flip</span>' : '<span class="pill-tag">Aligned</span>'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // TAB 2C: RQ3 Interactive Bootstrap Forest Plot + 5 Models + PC Loadings
  // =========================================================================
  const forestCanvas = document.getElementById('forest-canvas');
  const chkOLS = document.getElementById('chk-ols');
  const chkRidge = document.getElementById('chk-ridge');
  const chkLasso = document.getElementById('chk-lasso');

  function drawForest() {
    if (!forestCanvas) return;
    const W = 1040, H = 440;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    forestCanvas.width = W * dpr;
    forestCanvas.height = H * dpr;
    const ctx = forestCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = csVar('--surface-subtle');
    const textMain = csVar('--text');
    const textMuted = csVar('--text-muted');
    const colOLS = csVar('--danger');
    const colRidge = csVar('--blue');
    const colLasso = csVar('--accent');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const padL = 210, padR = 40, padT = 36, padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minX = -1.0, maxX = 1.15;
    const toX = v => padL + ((v - minX) / (maxX - minX)) * plotW;

    // Vertical grid & zero line
    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.textAlign = 'center';
    for (const tick of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const tx = toX(tick);
      ctx.beginPath();
      ctx.moveTo(tx, padT); ctx.lineTo(tx, padT + plotH);
      ctx.strokeStyle = tick === 0
        ? (theme === 'dark' ? 'rgba(255,255,255,0.45)' : 'rgba(22,24,28,0.45)')
        : (theme === 'dark' ? 'rgba(255,255,255,0.08)' : 'rgba(22,24,28,0.08)');
      ctx.lineWidth = tick === 0 ? 1.5 : 1;
      if (tick === 0) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = textMuted;
      ctx.fillText(tick.toFixed(1), tx, padT + plotH + 20);
    }

    const active = [];
    if (chkOLS.checked) active.push({ name: 'OLS', color: colOLS, off: -9 });
    if (chkRidge.checked) active.push({ name: 'Ridge', color: colRidge, off: 0 });
    if (chkLasso.checked) active.push({ name: 'Lasso', color: colLasso, off: 9 });

    const rubrics = LAB.meta.rubrics;
    const rowH = plotH / rubrics.length;

    rubrics.forEach((rub, idx) => {
      const cy = padT + rowH * (idx + 0.5);
      // Row label
      ctx.font = '500 12px "IBM Plex Mono", monospace';
      ctx.fillStyle = textMain;
      ctx.textAlign = 'right';
      ctx.fillText(rub, padL - 14, cy + 4);

      for (const m of active) {
        const rec = RES.intervals.find(x => x.Model === m.name && x.Predictor === rub);
        if (!rec) continue;
        const y = cy + m.off;
        ctx.strokeStyle = m.color;
        ctx.fillStyle = m.color;
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(toX(rec.CI_Low), y);
        ctx.lineTo(toX(rec.CI_High), y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(toX(rec.Boot_Mean), y, 4, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    // Legend top right
    let lx = padL;
    ctx.font = '600 12px -apple-system, sans-serif';
    ctx.textAlign = 'left';
    for (const m of active) {
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(lx + 6, 18, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = textMain;
      ctx.fillText(m.name, lx + 16, 22);
      lx += 82;
    }
  }

  [chkOLS, chkRidge, chkLasso].forEach(el => el.addEventListener('change', drawForest));

  function renderRQ3() {
    document.getElementById('rq3-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">OLS Mean 95% CI Width</span>
        <span class="kpi-val">${bootOLS.Mean_CI_Width.toFixed(3)}</span>
        <span class="kpi-sub">Mean Flip Rate: ${bootOLS.Mean_Sign_Flip_Pct.toFixed(1)}% (Max 97.1%)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Ridge Mean 95% CI Width</span>
        <span class="kpi-val">${bootRidge.Mean_CI_Width.toFixed(3)}</span>
        <span class="kpi-sub">−41.2% narrower vs OLS (all 10 rubrics kept)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Lasso Mean Sign-Flip Rate</span>
        <span class="kpi-val" style="color:var(--accent)">${bootLasso.Mean_Sign_Flip_Pct.toFixed(2)}%</span>
        <span class="kpi-sub">−87.3% flip drop · 5 redundant rubrics zeroed</span>
      </div>
    `;

    document.getElementById('models-table').innerHTML = `
      <table>
        <thead><tr><th>Model</th><th class="num">df_eff</th><th class="num">CV10 RMSE</th><th class="num">Test R²</th><th class="num">AIC</th><th class="num">BIC</th></tr></thead>
        <tbody>
          ${RES.models.map(m => `
            <tr>
              <td><strong>${m.Model}</strong></td>
              <td class="num">${m.df_eff.toFixed(1)}</td>
              <td class="num">${m.CV10_RMSE.toFixed(4)}</td>
              <td class="num">${m.Test_R2.toFixed(4)}</td>
              <td class="num">${m.AIC.toFixed(1)}</td>
              <td class="num">${m.BIC.toFixed(1)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    const topPC2 = [...RES.pc_loadings].sort((a, b) => Math.abs(b.PC2) - Math.abs(a.PC2)).slice(0, 7);
    document.getElementById('pc-bars').innerHTML = topPC2.map(p => {
      const w = (Math.abs(p.PC2) / 0.70) * 100;
      const col = p.PC2 >= 0 ? 'var(--amber)' : 'var(--blue)';
      return `
        <div class="bar-item">
          <span class="bar-name" title="${p.Predictor}">${p.Predictor}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${w}%;background:${col}"></div></div>
          <span class="bar-val">${p.PC2 >= 0 ? '+' : ''}${p.PC2.toFixed(3)}</span>
        </div>
      `;
    }).join('');
  }

  // =========================================================================
  // TAB 2D: RQ4 9B vs 27B Scaling Paradox + Dispersion Histogram
  // =========================================================================
  const histCanvas = document.getElementById('hist-canvas');

  function drawHistogram() {
    if (!histCanvas) return;
    const W = 560, H = 310;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    histCanvas.width = W * dpr;
    histCanvas.height = H * dpr;
    const ctx = histCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = csVar('--surface-subtle');
    const textMain = csVar('--text');
    const textMuted = csVar('--text-muted');
    const col9 = csVar('--amber');
    const col27 = csVar('--accent');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const h9 = RES.histogram[0];
    const h27 = RES.histogram[1];
    const maxV = Math.max(...h9, ...h27) * 1.12;
    const padL = 42, padR = 20, padT = 36, padB = 38;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const n = h9.length;
    const step = plotW / n;

    for (let i = 0; i < n; i++) {
      const x = padL + i * step;
      const b9 = (h9[i] / maxV) * plotH;
      const b27 = (h27[i] / maxV) * plotH;

      ctx.fillStyle = col9;
      ctx.globalAlpha = 0.55;
      ctx.fillRect(x + 2, padT + plotH - b9, step * 0.45, b9);

      ctx.fillStyle = col27;
      ctx.globalAlpha = 0.72;
      ctx.fillRect(x + step * 0.48, padT + plotH - b27, step * 0.45, b27);
    }
    ctx.globalAlpha = 1;

    // Legend & X axis
    ctx.font = '600 12px -apple-system, sans-serif';
    ctx.fillStyle = col9; ctx.fillRect(padL, 14, 10, 10);
    ctx.fillStyle = textMain; ctx.fillText('Clef-9B (clustered)', padL + 16, 23);
    ctx.fillStyle = col27; ctx.fillRect(padL + 165, 14, 10, 10);
    ctx.fillStyle = textMain; ctx.fillText('Clef-27B (1.54× wider spread)', padL + 181, 23);

    ctx.font = '500 11px "IBM Plex Mono", monospace';
    ctx.fillStyle = textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('Judge Rubric Score Scale (Low → High)', padL + plotW / 2, H - 12);
  }

  function renderRQ4() {
    const r2Lift = (((sc27.Ridge_Test_R2 / sc9.Ridge_Test_R2) - 1) * 100).toFixed(1);
    const dvLift = (((sc27.Diag_Validity_Gap / sc9.Diag_Validity_Gap) - 1) * 100).toFixed(1);
    const gvifLift = (((sc27.Max_GVIF_adj / sc9.Max_GVIF_adj) - 1) * 100).toFixed(1);
    document.getElementById('rq4-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Ridge Test R² Lift</span>
        <span class="kpi-val" style="color:var(--accent)">+${r2Lift}%</span>
        <span class="kpi-sub">9B: ${sc9.Ridge_Test_R2.toFixed(3)} → 27B: ${sc27.Ridge_Test_R2.toFixed(3)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">4×4 Discriminant Gap</span>
        <span class="kpi-val">+${dvLift}%</span>
        <span class="kpi-sub">+${sc9.Diag_Validity_Gap.toFixed(3)} → +${sc27.Diag_Validity_Gap.toFixed(3)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Halo Collinearity (GVIF)</span>
        <span class="kpi-val" style="color:var(--danger)">+${gvifLift}%</span>
        <span class="kpi-sub">${sc9.Max_GVIF_adj.toFixed(3)} → ${sc27.Max_GVIF_adj.toFixed(3)} (${sc27.OLS_Sign_Flips}/10 flips persist)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Score Spread Sₓₓ Ratio</span>
        <span class="kpi-val">${RES.sxx_ratio.toFixed(2)}×</span>
        <span class="kpi-sub">Drives −31.2% OLS CI width shrink</span>
      </div>
    `;

    document.getElementById('scaling-table').innerHTML = `
      <table>
        <thead><tr><th>Metric</th><th class="num">Clef-flash (9B)</th><th class="num">Clef Flagship (27B)</th></tr></thead>
        <tbody>
          <tr><td>Mean Pairwise |r|</td><td class="num">${sc9.Mean_Abs_r.toFixed(3)}</td><td class="num">${sc27.Mean_Abs_r.toFixed(3)}</td></tr>
          <tr><td>Max GVIF_adj</td><td class="num">${sc9.Max_GVIF_adj.toFixed(3)}</td><td class="num">${sc27.Max_GVIF_adj.toFixed(3)}</td></tr>
          <tr><td>Condition Number κ</td><td class="num">${sc9.Condition_Number.toFixed(2)}</td><td class="num">${sc27.Condition_Number.toFixed(2)}</td></tr>
          <tr><td>OLS Sign Flips</td><td class="num">${sc9.OLS_Sign_Flips} / 10</td><td class="num">${sc27.OLS_Sign_Flips} / 10</td></tr>
          <tr><td>OLS 95% CI Width</td><td class="num">${sc9.OLS_Mean_CI_Width.toFixed(3)}</td><td class="num">${sc27.OLS_Mean_CI_Width.toFixed(3)}</td></tr>
          <tr><td>Ridge 95% CI Width</td><td class="num">${sc9.Ridge_Mean_CI_Width.toFixed(3)}</td><td class="num">${sc27.Ridge_Mean_CI_Width.toFixed(3)}</td></tr>
          <tr><td>Ridge Test R²</td><td class="num">${sc9.Ridge_Test_R2.toFixed(3)}</td><td class="num"><strong>${sc27.Ridge_Test_R2.toFixed(3)}</strong></td></tr>
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // TAB 3: Real Data Explorer + Liquid Glass Detail Drawer
  // =========================================================================
  const domFilter = document.getElementById('data-domain-filter');
  const lenFilter = document.getElementById('data-length-filter');
  const yFilter   = document.getElementById('data-y-filter');
  const rowDrawer = document.getElementById('row-drawer');

  function openRowDrawer(rec) {
    document.getElementById('drawer-meta').textContent = `${rec.domain} · ${rec.length_tier} (${rec.words} words)`;
    document.getElementById('drawer-title').textContent = `Sample #${rec.id} · Y_true = ${rec.y}`;
    document.getElementById('drawer-human').innerHTML = `
      <div class="metric-box"><span class="metric-label">Human Correctness</span><span class="metric-num">${rec.human.correctness} / 4</span></div>
      <div class="metric-box"><span class="metric-label">Human Coherence</span><span class="metric-num">${rec.human.coherence} / 4</span></div>
      <div class="metric-box"><span class="metric-label">Human Complexity</span><span class="metric-num">${rec.human.complexity} / 4</span></div>
      <div class="metric-box"><span class="metric-label">Human Verbosity</span><span class="metric-num">${rec.human.verbosity} / 4</span></div>
    `;
    document.getElementById('drawer-rubrics').innerHTML = LAB.meta.rubric_short.map((name, i) => {
      const s9 = rec.clef9b[i];
      const s27 = rec.clef27b[i];
      return `
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <span><code>X${i + 1}</code> ${name}</span>
            <span class="mono-val" style="font-size:11px;">9B: ${s9.toFixed(2)} · 27B: ${s27.toFixed(2)}</span>
          </div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.min(100, (s9 / 5) * 100)}%;background:var(--amber)"></div></div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.min(100, (s27 / 5) * 100)}%;background:var(--accent)"></div></div>
        </div>
      `;
    }).join('');
    rowDrawer.hidden = false;
  }

  document.getElementById('close-drawer').addEventListener('click', () => { rowDrawer.hidden = true; });

  function renderDataTable() {
    const dom = domFilter.value;
    const len = lenFilter.value;
    const yv  = yFilter.value;
    const rows = LAB.samples.filter(r =>
      (dom === 'all' || r.domain === dom) &&
      (len === 'all' || r.length_tier === len) &&
      (yv === 'all' || String(r.y) === yv)
    );

    const wrap = document.getElementById('data-table-wrap');
    wrap.innerHTML = `
      <table>
        <thead>
          <tr>
            <th>Sample ID</th><th>Task Domain</th><th>Length</th><th class="num">Words</th>
            <th class="num">Human Y</th><th class="num">9B Mean ± SD</th><th class="num">27B Mean ± SD</th>
          </tr>
        </thead>
        <tbody>
          ${rows.map(r => `
            <tr class="clickable-row" data-sid="${r.id}">
              <td><code>#${r.id}</code></td>
              <td>${r.domain}</td>
              <td><span class="pill-tag">${r.length_tier}</span></td>
              <td class="num">${r.words}</td>
              <td class="num"><strong>${r.y.toFixed(0)} / 4</strong></td>
              <td class="num">${r.mean_9b.toFixed(2)} ± ${r.sd_9b.toFixed(2)}</td>
              <td class="num">${r.mean_27b.toFixed(2)} ± ${r.sd_27b.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
    for (const tr of wrap.querySelectorAll('tr[data-sid]')) {
      tr.addEventListener('click', () => {
        const rec = LAB.samples.find(x => String(x.id) === tr.dataset.sid);
        if (rec) openRowDrawer(rec);
      });
    }
  }

  [domFilter, lenFilter, yFilter].forEach(el => el.addEventListener('change', renderDataTable));

  // =========================================================================
  // TAB 4: Research Pipeline (/graphify Summary)
  // =========================================================================
  function renderPipeline() {
    if (!GRAPH) return;
    document.getElementById('pipeline-meta').textContent =
      `${GRAPH.meta.node_count} nodes · ${GRAPH.meta.edge_count} edges · ${GRAPH.meta.community_count} clusters`;

    const maxDeg = Math.max(...GRAPH.godNodes.map(g => g.degree || 1), 1);
    document.getElementById('god-nodes-list').innerHTML = GRAPH.godNodes.slice(0, 8).map(g => `
      <div class="bar-item">
        <span class="bar-name" title="${g.source_file}">${g.label}</span>
        <div class="bar-track"><div class="bar-fill" style="width:${(g.degree / maxDeg) * 100}%;background:var(--accent)"></div></div>
        <span class="bar-val">${g.degree} edges</span>
      </div>
    `).join('');

    document.getElementById('bridges-list').innerHTML = GRAPH.surprises.slice(0, 6).map(s => `
      <div class="bridge-row">
        <strong>${s.source}</strong><span class="bridge-rel">— ${s.relation} →</span><strong>${s.target}</strong>
      </div>
    `).join('');
  }

  // =========================================================================
  // Boot
  // =========================================================================
  applyTheme(theme);
  updateGRPO();
  renderRQ1();
  renderRQ2();
  renderRQ3();
  renderRQ4();
  renderDataTable();
  renderPipeline();
})();
