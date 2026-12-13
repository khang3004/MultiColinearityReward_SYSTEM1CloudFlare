(() => {
  'use strict';

  const LAB = window.LAB_DATA;
  if (!LAB) return;

  const RES = LAB.results;
  const rootEl = document.documentElement;
  const csVar = (name) => getComputedStyle(rootEl).getPropertyValue(name).trim();

  // =========================================================================
  // KaTeX LaTeX Math Renderer
  // =========================================================================
  function renderMath(scope = document) {
    if (!window.katex) return;
    for (const el of scope.querySelectorAll('[data-katex]')) {
      const tex = el.getAttribute('data-katex');
      if (!tex) continue;
      try {
        window.katex.render(tex, el, { throwOnError: false, displayMode: el.classList.contains('rail-formula') });
      } catch {
        el.textContent = tex;
      }
    }
  }

  // =========================================================================
  // Theme: Editorial Paper (Light — strict default matching seminar slides)
  //        or Graphite Theatre (Dark — optional toggle)
  // =========================================================================
  let theme = localStorage.getItem('halo_lab_theme_v2') || 'light';
  const themeIcon = document.getElementById('theme-icon');

  function applyTheme(next) {
    theme = next;
    rootEl.setAttribute('data-theme', theme);
    localStorage.setItem('halo_lab_theme_v2', theme);
    themeIcon.innerHTML = theme === 'dark'
      ? '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>'
      : '<path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/>';
    drawValley();
    drawForest();
    drawHistogram();
    if (typeof refreshHeatmaps === 'function') refreshHeatmaps();
  }

  document.getElementById('theme-toggle').addEventListener('click', () => {
    applyTheme(theme === 'dark' ? 'light' : 'dark');
  });

  // Pointer specular glint on floating Liquid Glass rail (mirrors seminar .glass-dock)
  const sidebarEl = document.querySelector('.glass-sidebar');
  if (sidebarEl) {
    sidebarEl.addEventListener('pointermove', (e) => {
      const rect = sidebarEl.getBoundingClientRect();
      const pct = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
      sidebarEl.style.setProperty('--glint-x', `${pct.toFixed(1)}%`);
    });
  }

  // =========================================================================
  // Sidebar 6-View Navigation + Halo Sub-lens Switcher
  // =========================================================================
  const navBtns = Array.from(document.querySelectorAll('.nav-item'));
  const viewPanels = {
    valley: document.getElementById('view-valley'),
    grpo: document.getElementById('view-grpo'),
    halo: document.getElementById('view-halo'),
    bootstrap: document.getElementById('view-bootstrap'),
    scaling: document.getElementById('view-scaling'),
    data: document.getElementById('view-data'),
  };

  function switchView(name) {
    for (const b of navBtns) b.setAttribute('aria-selected', String(b.dataset.view === name));
    for (const [k, el] of Object.entries(viewPanels)) el.hidden = k !== name;
    if (name === 'valley') drawValley();
    if (name === 'bootstrap') drawForest();
    if (name === 'scaling') drawHistogram();
    document.getElementById('row-drawer').hidden = true;
    window.scrollTo({ top: 0, behavior: 'instant' });
  }
  for (const b of navBtns) b.addEventListener('click', () => switchView(b.dataset.view));

  const haloBtns = Array.from(document.querySelectorAll('.sub-seg-btn'));
  const haloLenses = {
    cor: document.getElementById('lens-cor'),
    dv: document.getElementById('lens-dv'),
    rq1: document.getElementById('lens-rq1'),
  };
  for (const b of haloBtns) {
    b.addEventListener('click', () => {
      for (const x of haloBtns) x.setAttribute('aria-selected', String(x === b));
      for (const [k, el] of Object.entries(haloLenses)) el.hidden = k !== b.dataset.halo;
    });
  }

  document.getElementById('meta-line').textContent =
    `HelpSteer2 · N = ${LAB.meta.n_total.toLocaleString()}`;

  // =========================================================================
  // VIEW 1: Interactive OLS Loss Valley & Ridge Stabilization
  //         Dark graphite instrument surface (#101a20), matching seminar .projection-figure
  // =========================================================================
  const valleyCanvas = document.getElementById('valley-canvas');
  const sliderR = document.getElementById('slider-r');
  const sliderL = document.getElementById('slider-lambda');
  const valR = document.getElementById('val-r');
  const valL = document.getElementById('val-lambda');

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

  function drawValley() {
    if (!valleyCanvas) return;
    const r = Number(sliderR.value);
    const lam = Number(sliderL.value);
    valR.textContent = r.toFixed(2);
    valL.textContent = lam.toFixed(2);

    const vif = 1 / Math.max(0.015, 1 - r * r);
    const kappa = Math.sqrt((1 + r) / Math.max(0.015, 1 - r));
    const seInf = Math.sqrt(vif);

    const b1True = 0.50, b2True = 0.42;
    const e1 = 1 + r + lam;
    const e2 = Math.max(0.02, 1 - r + lam);
    const proj1 = (b1True + b2True) / Math.SQRT2;
    const proj2 = (b1True - b2True) / Math.SQRT2;
    const s1 = proj1 * ((1 + r) / e1);
    const s2 = proj2 * ((1 - r) / e2);
    const mu1 = (s1 + s2) / Math.SQRT2;
    const mu2 = (s1 - s2) / Math.SQRT2;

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
    flipEl.style.color = flipPct > 10 ? csVar('--brick') : csVar('--cobalt');

    const W = 760, H = 480;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    valleyCanvas.width = W * dpr;
    valleyCanvas.height = H * dpr;
    const ctx = valleyCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    // Always use seminar's dark graphite instrument stage (#101a20)
    const bg = '#101a20';
    const stageInk = '#ecf5f6';
    const stageDim = '#b5c6c9';
    const mint = '#a1e3cb';
    const gold = '#f1bc7d';
    const coral = '#eba387';

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const minB = -0.75, maxB = 1.35;
    const pad = 42;
    const plotSize = Math.min(W - pad * 2, H - pad * 2);
    const ox = (W - plotSize) / 2;
    const oy = (H - plotSize) / 2;
    const toX = v => ox + ((v - minB) / (maxB - minB)) * plotSize;
    const toY = v => oy + plotSize - ((v - minB) / (maxB - minB)) * plotSize;
    const scalePx = plotSize / (maxB - minB);

    const zx = toX(0), zy = toY(0);

    // Sign-flip zone
    ctx.fillStyle = 'rgba(235, 163, 135, 0.09)';
    ctx.fillRect(ox, oy, zx - ox, plotSize);
    ctx.fillRect(zx, zy, ox + plotSize - zx, oy + plotSize - zy);

    // Zero axes
    ctx.strokeStyle = 'rgba(181, 198, 201, 0.28)';
    ctx.lineWidth = 1;
    ctx.setLineDash([4, 4]);
    ctx.beginPath();
    ctx.moveTo(zx, oy); ctx.lineTo(zx, oy + plotSize);
    ctx.moveTo(ox, zy); ctx.lineTo(ox + plotSize, zy);
    ctx.stroke();
    ctx.setLineDash([]);

    // RSS Contours (matches seminar .ring teal-mint strokes)
    const cx = toX(b1True), cy = toY(b2True);
    const rxBase = 1 / Math.sqrt(1 + r);
    const ryBase = 1 / Math.sqrt(Math.max(0.025, 1 - r));
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-Math.PI / 4);
    for (const level of [0.16, 0.30, 0.46]) {
      ctx.beginPath();
      ctx.ellipse(0, 0, rxBase * level * scalePx, ryBase * level * scalePx, 0, 0, Math.PI * 2);
      ctx.strokeStyle = 'rgba(117, 173, 157, 0.50)';
      ctx.lineWidth = 1.25;
      ctx.stroke();
    }
    ctx.restore();

    // Ridge L2 constraint ball
    if (lam > 0) {
      const rNorm = Math.hypot(mu1, mu2);
      ctx.beginPath();
      ctx.arc(zx, zy, rNorm * scalePx, 0, Math.PI * 2);
      ctx.strokeStyle = gold;
      ctx.lineWidth = 1.8;
      ctx.setLineDash([6, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Bootstrap draws
    for (const p of draws) {
      const px = toX(p.x), py = toY(p.y);
      if (px < ox || px > ox + plotSize || py < oy || py > oy + plotSize) continue;
      ctx.beginPath();
      ctx.arc(px, py, 4, 0, Math.PI * 2);
      ctx.fillStyle = p.flipped ? coral : mint;
      ctx.globalAlpha = p.flipped ? 0.92 : 0.78;
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Mean point
    ctx.beginPath();
    ctx.arc(toX(mu1), toY(mu2), 6.5, 0, Math.PI * 2);
    ctx.fillStyle = gold;
    ctx.fill();
    ctx.strokeStyle = stageInk;
    ctx.lineWidth = 1.8;
    ctx.stroke();

    ctx.font = '500 11.5px "IBM Plex Mono", Menlo, monospace';
    ctx.fillStyle = stageDim;
    ctx.textAlign = 'right';
    ctx.fillText('β₁ (Correctness) →', ox + plotSize, zy - 9);
    ctx.textAlign = 'left';
    ctx.fillText('↑ β₂ (Clarity)', zx + 9, oy + 14);
    ctx.fillStyle = coral;
    ctx.fillText('Sign-flip zone (β < 0)', ox + 10, oy + plotSize - 10);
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
  // VIEW 2: GRPO Advantage & Winner Flip (Seminar 3-Card Score Sheet)
  // =========================================================================
  const sliderW1 = document.getElementById('slider-w1');
  const sliderW5 = document.getElementById('slider-w5');
  const valW1 = document.getElementById('val-w1');
  const valW5 = document.getElementById('val-w5');

  const CANDIDATES = [
    { label: 'Answer A', sub: 'Clear & accurate', snippet: 'Direct 3-step derivation with clean formatting and exact units.', x1: 3.4, x5: 3.8, trueBest: true },
    { label: 'Answer B', sub: 'Verbose & tangled', snippet: 'Long winding wall of text that repeats facts and buries the point.', x1: 3.6, x5: 1.4, trueBest: false },
    { label: 'Answer C', sub: 'Brief & partial', snippet: 'Short summary that skips two edge cases.', x1: 2.1, x5: 2.6, trueBest: false },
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
      ? `<span>${winner.label} (${winner.sub}) leads the group (A = +${adv[bestIdx].toFixed(2)})</span><span class="pill-tag pill-danger">Winner flipped</span>`
      : `<span>${winner.label} (${winner.sub}) leads the group (A = +${adv[bestIdx].toFixed(2)})</span><span class="pill-tag pill-good">Aligned order</span>`;

    document.getElementById('grpo-bars').innerHTML = CANDIDATES.map((c, i) => {
      const a = adv[i];
      const pct = Math.min(48, Math.abs(a) * 32);
      const left = a >= 0 ? 50 : 50 - pct;
      const isWin = i === bestIdx;
      const fillColor = i === 0 ? 'var(--cobalt)' : (i === 1 ? 'var(--brick)' : 'var(--neutral-lane)');
      return `
        <article class="grpo-sheet ${isWin ? 'is-winner' : ''}" data-lane="${i}">
          <div>
            <div class="grpo-sheet-name">${c.label}</div>
            <div class="grpo-sheet-sub">${c.sub}</div>
          </div>
          <p class="grpo-sheet-snippet">${c.snippet}</p>
          <div class="grpo-sheet-rubrics">X1 ${c.x1.toFixed(1)} · X5 ${c.x5.toFixed(1)}</div>
          <div class="grpo-sheet-score">
            <strong>${rewards[i].toFixed(2)}</strong>
            <span class="mono-num">A ${a >= 0 ? '+' : ''}${a.toFixed(2)}</span>
          </div>
          <div class="grpo-track">
            <div class="grpo-center"></div>
            <div class="grpo-fill" style="left:${left}%;width:${pct}%;background:${fillColor}"></div>
          </div>
          <div class="grpo-leader">${isWin ? 'Highest reward' : ''}</div>
        </article>
      `;
    }).join('');
  }

  sliderW1.addEventListener('input', updateGRPO);
  sliderW5.addEventListener('input', updateGRPO);
  document.getElementById('preset-healthy').addEventListener('click', () => { sliderW1.value = 0.57; sliderW5.value = 0.42; updateGRPO(); });
  document.getElementById('preset-ols').addEventListener('click', () => { sliderW1.value = 0.57; sliderW5.value = -0.44; updateGRPO(); });
  document.getElementById('preset-lasso').addEventListener('click', () => { sliderW1.value = 0.50; sliderW5.value = 0.00; updateGRPO(); });

  // =========================================================================
  // VIEW 3: Halo Effect & Domain Bias (RQ1 + RQ2)
  // =========================================================================
  const humanM = RES.matched[0];
  const clefM  = RES.matched[1];
  const sc9    = RES.scaling[0];
  const sc27   = RES.scaling[1];
  let activeCorModel = '9b';

  function renderHeatmap(containerId, rows, cols, matrix, readoutId) {
    const wrap = document.getElementById(containerId);
    const readout = document.getElementById(readoutId);
    const grid = document.createElement('div');
    grid.className = 'hm-grid';
    grid.style.gridTemplateColumns = `118px repeat(${cols.length}, minmax(38px, 1fr))`;

    grid.appendChild(document.createElement('div'));
    for (const c of cols) {
      const h = document.createElement('div');
      h.className = 'hm-col';
      h.textContent = c;
      grid.appendChild(h);
    }

    const isDark = theme === 'dark';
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
          cell.style.background = isDark
            ? `rgba(161, 227, 203, ${(0.08 + intensity * 0.68).toFixed(2)})`
            : `rgba(34, 73, 190, ${(0.07 + intensity * 0.78).toFixed(2)})`;
          cell.style.color = isDark
            ? (intensity > 0.55 ? '#0b1a1a' : '#f4f6f0')
            : (intensity > 0.50 ? '#ffffff' : '#202521');
        } else {
          cell.style.background = isDark
            ? `rgba(241, 188, 125, ${(0.12 + intensity * 0.68).toFixed(2)})`
            : `rgba(158, 65, 32, ${(0.12 + intensity * 0.72).toFixed(2)})`;
          cell.style.color = isDark
            ? (intensity > 0.50 ? '#0b1a1a' : '#f4f6f0')
            : (intensity > 0.45 ? '#ffffff' : '#202521');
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

  function refreshHeatmaps() {
    const short = LAB.meta.rubric_short.map((_, i) => `X${i + 1}`);
    const fullShort = LAB.meta.rubric_short.map((s, i) => `X${i + 1} ${s}`);
    renderHeatmap('cor-heatmap', fullShort, short, activeCorModel === '9b' ? LAB.cor_9b : LAB.cor_27b, 'cor-hover-readout');
    renderHeatmap('dv-heatmap', LAB.meta.human_labels, LAB.meta.matched_rubrics, RES.matrix, 'dv-hover-readout');
  }

  function renderHaloView() {
    document.getElementById('halo-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Human baseline (4 matched)</span>
        <span class="kpi-val">VIF ${humanM.Max_VIF.toFixed(2)}</span>
        <span class="kpi-sub">Mean |r| = ${humanM.Mean_Abs_r.toFixed(3)} · 0 sign flips</span>
      </div>
      <div class="kpi-card is-brick">
        <span class="kpi-label">Matched Clef-9B (4 rubrics)</span>
        <span class="kpi-val">VIF ${clefM.Max_VIF.toFixed(2)}</span>
        <span class="kpi-sub">${(clefM.Max_VIF / humanM.Max_VIF).toFixed(1)}× higher · Mean |r| = ${clefM.Mean_Abs_r.toFixed(3)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Task_Domain partial F-test</span>
        <span class="kpi-val">F = ${LAB.rq1.domain_f}</span>
        <span class="kpi-sub">p = ${LAB.rq1.domain_p}</span>
      </div>
    `;

    const btn9 = document.getElementById('cor-9b-btn');
    const btn27 = document.getElementById('cor-27b-btn');
    const selectCor = (which) => {
      activeCorModel = which;
      btn9.setAttribute('aria-pressed', String(which === '9b'));
      btn27.setAttribute('aria-pressed', String(which === '27b'));
      refreshHeatmaps();
    };
    btn9.addEventListener('click', () => selectCor('9b'));
    btn27.addEventListener('click', () => selectCor('27b'));
    selectCor('9b');

    document.getElementById('sign-audit-table').innerHTML = `
      <table>
        <thead><tr><th>Rubric</th><th class="num">r(X, Y)</th><th class="num">OLS β</th><th class="num">p-value</th><th>Status</th></tr></thead>
        <tbody>
          ${RES.sign_audit.map(row => `
            <tr>
              <td><code>${row.term}</code></td>
              <td class="num">+${row.Marginal_r_with_Y.toFixed(3)}</td>
              <td class="num" style="${row.Sign_Flip ? 'color:var(--brick);font-weight:700' : ''}">${row.estimate >= 0 ? '+' : ''}${row.estimate.toFixed(3)}</td>
              <td class="num">${row['p.value'] < 0.001 ? '&lt;0.001' : row['p.value'].toFixed(3)}</td>
              <td>${row.Sign_Flip ? '<span class="pill-tag pill-danger">Sign flip</span>' : '<span class="pill-tag">Aligned</span>'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;

    const maxAbs = Math.max(...LAB.rq1.dummy_coefs.map(c => Math.abs(c.estimate)), 0.3);
    document.getElementById('rq1-coef-bars').innerHTML = LAB.rq1.dummy_coefs.map(c => {
      const w = (Math.abs(c.estimate) / maxAbs) * 100;
      const col = c.estimate >= 0 ? 'var(--cobalt)' : 'var(--brick)';
      const clean = c.term.replace('Task_Domain', 'Domain: ').replace('Response_Length_Tier', 'Length: ');
      return `
        <div class="bar-item">
          <span class="bar-name" title="${c.term}">${clean}</span>
          <div class="bar-track"><div class="bar-fill" style="width:${w}%;background:${col}"></div></div>
          <span class="mono-num" style="text-align:right">${c.estimate >= 0 ? '+' : ''}${c.estimate.toFixed(3)}</span>
        </div>
      `;
    }).join('');

    document.getElementById('rq1-domain-table').innerHTML = `
      <table>
        <thead><tr><th>Task domain</th><th class="num">N</th><th class="num">Human Y</th><th class="num">Clef-9B</th><th class="num">Clef-27B</th></tr></thead>
        <tbody>
          ${LAB.rq1.domain_stats.map(d => `
            <tr>
              <td><strong>${d.domain}</strong></td>
              <td class="num">${d.n}</td>
              <td class="num">${d.mean_y.toFixed(2)}</td>
              <td class="num">${d.mean_9b.toFixed(2)}</td>
              <td class="num">${d.mean_27b.toFixed(2)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // VIEW 4: Bootstrap Weight Stability (RQ3)
  // =========================================================================
  const forestCanvas = document.getElementById('forest-canvas');
  const chkOLS = document.getElementById('chk-ols');
  const chkRidge = document.getElementById('chk-ridge');
  const chkLasso = document.getElementById('chk-lasso');

  function drawForest() {
    if (!forestCanvas) return;
    const W = 1080, H = 450;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    forestCanvas.width = W * dpr;
    forestCanvas.height = H * dpr;
    const ctx = forestCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = csVar('--paper');
    const textMain = csVar('--ink');
    const textMuted = csVar('--muted');
    const colOLS = csVar('--brick');
    const colRidge = csVar('--cobalt');
    const colLasso = csVar('--teal');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const padL = 215, padR = 40, padT = 38, padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const minX = -1.0, maxX = 1.15;
    const toX = v => padL + ((v - minX) / (maxX - minX)) * plotW;

    ctx.font = '500 11.5px "IBM Plex Mono", Menlo, monospace';
    ctx.textAlign = 'center';
    for (const tick of [-0.8, -0.4, 0, 0.4, 0.8]) {
      const tx = toX(tick);
      ctx.beginPath();
      ctx.moveTo(tx, padT); ctx.lineTo(tx, padT + plotH);
      ctx.strokeStyle = tick === 0
        ? (theme === 'dark' ? 'rgba(244,246,240,0.45)' : 'rgba(32,37,33,0.45)')
        : (theme === 'dark' ? 'rgba(181,198,201,0.12)' : 'rgba(175,166,142,0.42)');
      ctx.lineWidth = tick === 0 ? 1.5 : 1;
      if (tick === 0) ctx.setLineDash([5, 4]);
      ctx.stroke();
      ctx.setLineDash([]);
      ctx.fillStyle = textMuted;
      ctx.fillText(tick.toFixed(1), tx, padT + plotH + 22);
    }

    const active = [];
    if (chkOLS.checked) active.push({ name: 'OLS', color: colOLS, off: -9 });
    if (chkRidge.checked) active.push({ name: 'Ridge', color: colRidge, off: 0 });
    if (chkLasso.checked) active.push({ name: 'Lasso', color: colLasso, off: 9 });

    const rubrics = LAB.meta.rubrics;
    const rowH = plotH / rubrics.length;
    rubrics.forEach((rub, idx) => {
      const cy = padT + rowH * (idx + 0.5);
      ctx.font = '500 12px "IBM Plex Mono", Menlo, monospace';
      ctx.fillStyle = textMain;
      ctx.textAlign = 'right';
      ctx.fillText(rub, padL - 16, cy + 4);
      for (const m of active) {
        const rec = RES.intervals.find(x => x.Model === m.name && x.Predictor === rub);
        if (!rec) continue;
        const y = cy + m.off;
        ctx.strokeStyle = m.color;
        ctx.fillStyle = m.color;
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(toX(rec.CI_Low), y);
        ctx.lineTo(toX(rec.CI_High), y);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(toX(rec.Boot_Mean), y, 4.2, 0, Math.PI * 2);
        ctx.fill();
      }
    });

    let lx = padL;
    ctx.font = '600 12.5px "Avenir Next", system-ui, sans-serif';
    ctx.textAlign = 'left';
    for (const m of active) {
      ctx.fillStyle = m.color;
      ctx.beginPath(); ctx.arc(lx + 6, 18, 4.5, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = textMain;
      ctx.fillText(m.name, lx + 16, 22);
      lx += 86;
    }
  }

  [chkOLS, chkRidge, chkLasso].forEach(el => el.addEventListener('change', drawForest));

  function renderBootstrapView() {
    const bootOLS = RES.boot[0];
    const bootRidge = RES.boot[1];
    const bootLasso = RES.boot[2];
    const ciDrop = ((1 - bootRidge.Mean_CI_Width / bootOLS.Mean_CI_Width) * 100).toFixed(1);
    const flipDrop = ((1 - bootLasso.Mean_Sign_Flip_Pct / bootOLS.Mean_Sign_Flip_Pct) * 100).toFixed(1);

    document.getElementById('rq3-stats').innerHTML = `
      <div class="kpi-card is-brick">
        <span class="kpi-label">OLS mean 95% CI width</span>
        <span class="kpi-val">${bootOLS.Mean_CI_Width.toFixed(3)}</span>
        <span class="kpi-sub">Sign-flip rate: ${bootOLS.Mean_Sign_Flip_Pct.toFixed(1)}%</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Ridge mean 95% CI width</span>
        <span class="kpi-val">${bootRidge.Mean_CI_Width.toFixed(3)}</span>
        <span class="kpi-sub">−${ciDrop}% narrower (keeps all 10 rubrics)</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Lasso sign-flip rate</span>
        <span class="kpi-val">${bootLasso.Mean_Sign_Flip_Pct.toFixed(2)}%</span>
        <span class="kpi-sub">−${flipDrop}% vs OLS · prunes 5 of 10 rubrics</span>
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
  }

  // =========================================================================
  // VIEW 5: 9B vs 27B Scaling Paradox (RQ4)
  // =========================================================================
  const histCanvas = document.getElementById('hist-canvas');

  function drawHistogram() {
    if (!histCanvas) return;
    const W = 640, H = 360;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    histCanvas.width = W * dpr;
    histCanvas.height = H * dpr;
    const ctx = histCanvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const bg = csVar('--paper');
    const textMain = csVar('--ink');
    const textMuted = csVar('--muted');
    const col9 = csVar('--brick');
    const col27 = csVar('--cobalt');

    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, W, H);

    const h9 = RES.histogram[0];
    const h27 = RES.histogram[1];
    const maxV = Math.max(...h9, ...h27) * 1.12;
    const padL = 44, padR = 24, padT = 40, padB = 42;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;
    const step = plotW / h9.length;

    for (let i = 0; i < h9.length; i++) {
      const x = padL + i * step;
      const b9 = (h9[i] / maxV) * plotH;
      const b27 = (h27[i] / maxV) * plotH;
      ctx.fillStyle = col9; ctx.globalAlpha = 0.72;
      ctx.fillRect(x + 2, padT + plotH - b9, step * 0.44, b9);
      ctx.fillStyle = col27; ctx.globalAlpha = 0.85;
      ctx.fillRect(x + step * 0.48, padT + plotH - b27, step * 0.44, b27);
    }
    ctx.globalAlpha = 1;

    ctx.font = '600 12px "Avenir Next", system-ui, sans-serif';
    ctx.fillStyle = col9; ctx.fillRect(padL, 14, 10, 10);
    ctx.fillStyle = textMain; ctx.fillText('Clef-9B (clustered)', padL + 16, 23);
    ctx.fillStyle = col27; ctx.fillRect(padL + 170, 14, 10, 10);
    ctx.fillStyle = textMain; ctx.fillText('Clef-27B (1.54× wider spread)', padL + 186, 23);

    ctx.font = '500 11px "IBM Plex Mono", Menlo, monospace';
    ctx.fillStyle = textMuted;
    ctx.textAlign = 'center';
    ctx.fillText('Judge rubric score scale (low → high)', padL + plotW / 2, H - 14);
  }

  function renderScalingView() {
    const r2Lift = (((sc27.Ridge_Test_R2 / sc9.Ridge_Test_R2) - 1) * 100).toFixed(1);
    const dvLift = (((sc27.Diag_Validity_Gap / sc9.Diag_Validity_Gap) - 1) * 100).toFixed(1);
    const gvifLift = (((sc27.Max_GVIF_adj / sc9.Max_GVIF_adj) - 1) * 100).toFixed(1);

    document.getElementById('rq4-stats').innerHTML = `
      <div class="kpi-card">
        <span class="kpi-label">Ridge test R² lift</span>
        <span class="kpi-val">+${r2Lift}%</span>
        <span class="kpi-sub">${sc9.Ridge_Test_R2.toFixed(3)} → ${sc27.Ridge_Test_R2.toFixed(3)}</span>
      </div>
      <div class="kpi-card">
        <span class="kpi-label">Discriminant validity gap</span>
        <span class="kpi-val">+${dvLift}%</span>
        <span class="kpi-sub">+${sc9.Diag_Validity_Gap.toFixed(3)} → +${sc27.Diag_Validity_Gap.toFixed(3)}</span>
      </div>
      <div class="kpi-card is-brick">
        <span class="kpi-label">Max GVIF_adj (collinearity)</span>
        <span class="kpi-val">+${gvifLift}%</span>
        <span class="kpi-sub">${sc9.Max_GVIF_adj.toFixed(3)} → ${sc27.Max_GVIF_adj.toFixed(3)} (${sc27.OLS_Sign_Flips}/10 flips)</span>
      </div>
    `;

    document.getElementById('scaling-table').innerHTML = `
      <table>
        <thead><tr><th>Metric</th><th class="num">Clef-9B</th><th class="num">Clef-27B</th></tr></thead>
        <tbody>
          <tr><td>Mean pairwise |r|</td><td class="num">${sc9.Mean_Abs_r.toFixed(3)}</td><td class="num">${sc27.Mean_Abs_r.toFixed(3)}</td></tr>
          <tr><td>Max GVIF_adj</td><td class="num">${sc9.Max_GVIF_adj.toFixed(3)}</td><td class="num">${sc27.Max_GVIF_adj.toFixed(3)}</td></tr>
          <tr><td>Condition number κ</td><td class="num">${sc9.Condition_Number.toFixed(2)}</td><td class="num">${sc27.Condition_Number.toFixed(2)}</td></tr>
          <tr><td>OLS sign flips</td><td class="num">${sc9.OLS_Sign_Flips} / 10</td><td class="num">${sc27.OLS_Sign_Flips} / 10</td></tr>
          <tr><td>OLS 95% CI width</td><td class="num">${sc9.OLS_Mean_CI_Width.toFixed(3)}</td><td class="num">${sc27.OLS_Mean_CI_Width.toFixed(3)}</td></tr>
          <tr><td>Ridge 95% CI width</td><td class="num">${sc9.Ridge_Mean_CI_Width.toFixed(3)}</td><td class="num">${sc27.Ridge_Mean_CI_Width.toFixed(3)}</td></tr>
          <tr><td>Ridge test R²</td><td class="num">${sc9.Ridge_Test_R2.toFixed(3)}</td><td class="num"><strong>${sc27.Ridge_Test_R2.toFixed(3)}</strong></td></tr>
        </tbody>
      </table>
    `;
  }

  // =========================================================================
  // VIEW 6: Real HelpSteer2 Data Explorer
  // =========================================================================
  const domFilter = document.getElementById('data-domain-filter');
  const lenFilter = document.getElementById('data-length-filter');
  const yFilter   = document.getElementById('data-y-filter');
  const rowDrawer = document.getElementById('row-drawer');

  function openRowDrawer(rec) {
    document.getElementById('drawer-meta').textContent = `${rec.domain} · ${rec.length_tier} (${rec.words} words)`;
    document.getElementById('drawer-title').textContent = `Sample #${rec.id} · Y = ${rec.y}`;
    document.getElementById('drawer-human').innerHTML = `
      <div class="stat-tile"><span class="stat-label">Correctness</span><span class="stat-val">${rec.human.correctness} / 4</span></div>
      <div class="stat-tile"><span class="stat-label">Coherence</span><span class="stat-val">${rec.human.coherence} / 4</span></div>
      <div class="stat-tile"><span class="stat-label">Complexity</span><span class="stat-val">${rec.human.complexity} / 4</span></div>
      <div class="stat-tile"><span class="stat-label">Verbosity</span><span class="stat-val">${rec.human.verbosity} / 4</span></div>
    `;
    document.getElementById('drawer-rubrics').innerHTML = LAB.meta.rubric_short.map((name, i) => {
      const s9 = rec.clef9b[i];
      const s27 = rec.clef27b[i];
      return `
        <div style="display:flex;flex-direction:column;gap:4px;">
          <div style="display:flex;justify-content:space-between;font-size:12px;">
            <span><code>X${i + 1}</code> ${name}</span>
            <span class="mono-num" style="font-size:11px;">${s9.toFixed(2)} · ${s27.toFixed(2)}</span>
          </div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.min(100, (s9 / 5) * 100)}%;background:var(--brick)"></div></div>
          <div class="bar-track" style="height:6px;"><div class="bar-fill" style="width:${Math.min(100, (s27 / 5) * 100)}%;background:var(--cobalt)"></div></div>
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
          <tr><th>Sample</th><th>Domain</th><th>Length</th><th class="num">Words</th><th class="num">Human Y</th><th class="num">9B mean ± SD</th><th class="num">27B mean ± SD</th></tr>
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
  // Native Lightbox for Grounded Artifacts
  // =========================================================================
  const lightbox = document.getElementById('img-lightbox');
  const lightboxImg = document.getElementById('lightbox-img');
  const lightboxTitle = document.getElementById('lightbox-title');
  const lightboxCap = document.getElementById('lightbox-caption');
  if (lightbox) {
    for (const btn of document.querySelectorAll('[data-zoom-src]')) {
      btn.addEventListener('click', () => {
        lightboxImg.src = btn.dataset.zoomSrc;
        lightboxImg.alt = btn.dataset.zoomTitle || '';
        lightboxTitle.textContent = btn.dataset.zoomTitle || 'Artifact';
        lightboxCap.textContent = btn.dataset.zoomCaption || '';
        lightbox.showModal();
      });
    }
    document.getElementById('close-lightbox').addEventListener('click', () => lightbox.close());
    lightbox.addEventListener('click', (e) => { if (e.target === lightbox) lightbox.close(); });
  }

  // =========================================================================
  // Boot
  // =========================================================================
  renderHaloView();
  renderBootstrapView();
  renderScalingView();
  renderDataTable();
  applyTheme(theme);
  updateGRPO();
  renderMath();
})();
