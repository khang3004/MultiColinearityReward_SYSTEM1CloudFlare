(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const slides = window.seminarSlides;
  const chapters = window.seminarChapters || [];
  const theatre = byId('theatre');
  const stage = byId('slide');
  const chapterBar = byId('chapter-bar');
  const laserCanvas = byId('laser-canvas');
  const slideNumber = byId('slide-number');
  const fullscreen = byId('fullscreen');
  const exitFullscreenBtn = byId('exit-fullscreen');
  const figureDialog = byId('figure-dialog');
  const status = byId('build-status');
  const error = byId('error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page = 1;
  let step = 0;
  let buildCount = 0;
  let builds = [];
  let figureTrigger = null;
  let demo = null;
  let outgoing = null;
  let suppressPop = false;
  let pendingSideDir = 0;
  let ignoreHashChange = false;
  let lastSideNavAt = 0;

  function slideUrlFor(num) {
    const u = new URL(location.href);
    u.searchParams.delete('play');
    u.hash = `slide-${num}`;
    return u.href;
  }

  function initHistorySentinel(initialPage) {
    const url = slideUrlFor(initialPage);
    try {
      ignoreHashChange = true;
      history.replaceState({ deckSlot: 'prev' }, '', url);
      history.pushState({ deckSlot: 'current', slide: initialPage }, '', url);
      history.pushState({ deckSlot: 'next' }, '', url);
      suppressPop = true;
      history.back();
      setTimeout(() => { suppressPop = false; ignoreHashChange = false; }, 120);
    } catch { ignoreHashChange = false; }
  }

  function message(text = '') {
    error.textContent = text;
    error.hidden = !text;
  }

  if (!slides?.length) {
    message('Slide data is missing. Rebuild the deck.');
    return;
  }
  byId('slide-total').textContent = `/ ${slides.length}`;

  function activeChapterFor(slideNum) {
    let cur = chapters[0] || null;
    for (const ch of chapters) {
      if (slideNum >= ch.start) cur = ch;
    }
    return cur;
  }

  if (chapterBar && chapters.length) {
    chapterBar.innerHTML = chapters.map(ch =>
      `<button type="button" data-chapter-start="${ch.start}">${ch.label}</button>`
    ).join('');
    chapterBar.addEventListener('click', (event) => {
      const btn = event.target.closest('button[data-chapter-start]');
      if (!btn) return;
      render(Number(btn.dataset.chapterStart));
    });
  }

  const numberAnimations = new WeakMap();
  const projectionAnimations = new WeakMap();

  function drawProjection(canvas, rSquared) {
    const ctx = canvas.getContext('2d');
    const { width, height } = canvas;
    ctx.clearRect(0, 0, width, height);
    const x = 120, y = 390, length = 320;
    const px = x + length * Math.sqrt(rSquared);
    const py = y - length * Math.sqrt(1 - rSquared);
    function line(sx, sy, ex, ey, color, weight = 2, dash = []) {
      ctx.beginPath();
      ctx.strokeStyle = color;
      ctx.lineWidth = weight;
      ctx.setLineDash(dash);
      ctx.moveTo(sx, sy);
      ctx.lineTo(ex, ey);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    for (let i = 0; i <= 4; i++) {
      const offset = i * length / 4;
      line(x + offset, 52, x + offset, y, '#293a44');
      line(x, y - offset, 720, y - offset, '#293a44');
    }
    line(x, y, 720, y, '#617780', 2);
    line(x, y, px, py, '#ecf5f6', 6);
    line(x, y, px, y, '#8dbcb3', 8);
    line(px, y, px, py, '#ffc380', 6, [8, 8]);
    ctx.fillStyle = '#ffc380';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '24px "Avenir Next", system-ui, sans-serif';
    ctx.fillStyle = '#ecf5f6';
    ctx.fillText('xⱼ', px + 14, py - 10);
    ctx.fillStyle = '#adc5ca';
    ctx.fillText('Span of the other predictors', 210, y + 54);
  }

  function updateProjection(root, target, animate) {
    const canvas = root.querySelector('canvas');
    if (!canvas) return;
    const previous = projectionAnimations.get(canvas);
    cancelAnimationFrame(previous?.frame);
    const state = { value: target, frame: 0 };
    projectionAnimations.set(canvas, state);
    const explainedLabel = root.querySelector('output');
    const multiplier = root.querySelector('[data-vif-output]');
    const residual = root.querySelector('[data-residual-story]');
    function paint(rSquared) {
      drawProjection(canvas, rSquared);
      const explained = Math.round(rSquared * 100);
      const unique = Math.max(1, 100 - explained);
      const label = explained + '%';
      if (explainedLabel) explainedLabel.value = label;
      if (multiplier) multiplier.textContent = Number((100 / unique).toFixed(2)) + '×';
      if (residual) residual.textContent = `${unique}% unique variance remains after projecting onto the other rubrics.`;
    }
    if (!animate || reducedMotion.matches || !previous) {
      paint(target);
    } else {
      const start = performance.now();
      state.value = previous.value;
      function tick(now) {
        if (!canvas.isConnected || canvas.closest('.outgoing')) return;
        const t = Math.min(1, (now - start) / 600);
        state.value = previous.value + (target - previous.value) * (1 - (1 - t) ** 3);
        paint(state.value);
        if (t < 1) state.frame = requestAnimationFrame(tick);
      }
      state.frame = requestAnimationFrame(tick);
    }
    const explained = Math.round(target * 100);
    for (const button of root.querySelectorAll('[data-fit]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.fit) === explained));
    }
  }

  function animateNumber(element) {
    const { count, places = '0', suffix = '' } = element.dataset;
    const finalValue = Number(count);
    const start = performance.now();
    cancelAnimationFrame(numberAnimations.get(element));
    const renderVal = (value) => {
      element.textContent = value.toFixed(Number(places)) + suffix;
    };
    if (reducedMotion.matches) {
      renderVal(finalValue);
      return;
    }
    renderVal(0);
    function tick(now) {
      if (!element.isConnected) return;
      const progress = Math.min(1, (now - start) / 620);
      renderVal(finalValue * (1 - (1 - progress) ** 3));
      if (progress < 1) numberAnimations.set(element, requestAnimationFrame(tick));
    }
    numberAnimations.set(element, requestAnimationFrame(tick));
  }

  function updateDemo(root, mode = 0) {
    for (const control of root.querySelectorAll('[data-mode]')) {
      control.setAttribute('aria-pressed', String(Number(control.dataset.mode) === mode));
    }
    if (root.dataset.demo === 'contour') {
      root.dataset.contour = mode ? 'clef' : 'human';
      const label = root.querySelector('[data-contour-copy]');
      if (label) {
        label.textContent = mode
          ? 'Clef-9B (κ = 12.98): steep walls compress the optimum into a flat canyon; tiny noise in y slides β̂ across zero.'
          : 'Human Baseline (κ = 1.76): nearly circular RSS contours keep β̂ tightly anchored against sampling noise.';
      }
      return;
    }
    if (root.dataset.demo === 'reward') {
      // Exact G = 3 illustrative candidates using real Clef-9B OLS vs Lasso weights
      const presets = [
        { b1: 0.45, b5: 0.20, tag: 'Healthy weights (β₁ = +0.45, β₅ = +0.20)', cls: 'ok' },
        { b1: 0.57, b5: -0.44, tag: 'Real OLS sign flip (β₁ = +0.570, β₅ = −0.440) — Winner flipped!', cls: 'bad' },
        { b1: 0.517, b5: 0.0, tag: 'Real Lasso pruned (β₁ = +0.517, β₅ = 0.000) — Order restored!', cls: 'ok' },
      ];
      const p = presets[mode] || presets[0];
      const items = [
        { id: 'A', x1: 3.6, x5: 3.9 },
        { id: 'B', x1: 3.4, x5: 1.4 },
        { id: 'C', x1: 2.1, x5: 2.6 },
      ].map(c => ({ ...c, r: p.b1 * c.x1 + p.b5 * c.x5 }));
      const mean = items.reduce((s, c) => s + c.r, 0) / items.length;
      const sd = Math.sqrt(items.reduce((s, c) => s + (c.r - mean) ** 2, 0) / items.length) || 1;
      items.forEach(c => { c.a = (c.r - mean) / sd; });
      const win = items.reduce((best, c) => (c.r > best.r ? c : best), items[0]);
      root.querySelectorAll('[data-reward-card]').forEach((card, i) => {
        const item = items[i];
        card.classList.toggle('is-winner', item.id === win.id);
        card.classList.toggle('is-bad-win', item.id === win.id && p.cls === 'bad');
        card.querySelector('[data-r]').textContent = item.r.toFixed(2);
        card.querySelector('[data-a]').textContent = (item.a >= 0 ? '+' : '−') + Math.abs(item.a).toFixed(2);
        const bar = card.querySelector('[data-bar]');
        if (bar) bar.style.width = `${Math.max(8, Math.min(100, ((item.a + 1.6) / 3.2) * 100))}%`;
      });
      const banner = root.querySelector('[data-reward-banner]');
      if (banner) {
        banner.textContent = `Winner: Answer ${win.id} (A = ${(win.a >= 0 ? '+' : '−')}${Math.abs(win.a).toFixed(2)}) · ${p.tag}`;
        banner.dataset.state = p.cls;
      }
    }
  }

  function applyDemoStep() {
    if (!demo) return;
    if (demo.dataset.demo === 'vif') {
      const idx = Math.max(0, Math.min(2, step - 1));
      const val = [50, 90, 94][idx];
      const input = demo.querySelector('input');
      if (input) input.value = String(val);
      updateProjection(demo, val / 100, true);
      return;
    }
    if (demo.dataset.demo === 'contour') {
      updateDemo(demo, step >= 2 ? 1 : 0);
      return;
    }
    if (demo.dataset.demo === 'reward') {
      updateDemo(demo, Math.min(2, Math.max(0, step - 1)));
    }
  }

  function setStep(value) {
    step = value;
    stage.dataset.step = step;
    for (const build of builds) {
      const visible = Number(build.dataset.build) <= step;
      const wasVisible = build.classList.contains('revealed');
      build.classList.toggle('revealed', visible);
      build.inert = !visible;
      build.setAttribute('aria-hidden', String(!visible));
      if (visible && !wasVisible) build.querySelectorAll('[data-count]').forEach(animateNumber);
    }
    applyDemoStep();
    syncGlassGroups();
    status.textContent = buildCount > 1 ? `Step ${step} / ${buildCount}` : '';
    byId('previous').disabled = page === 1 && step <= firstStep();
    byId('next').disabled = page === slides.length && step === buildCount;
  }

  function syncGlassGroups() {
    const current = stage.querySelector('.slide-content:not(.outgoing)');
    if (!current) return;
    for (const group of current.querySelectorAll('.segmented, .vif-presets')) {
      if (!group.getClientRects().length) continue;
      group.classList.add('glass-group');
      const selected = group.querySelector('button[aria-pressed=true]');
      group.style.setProperty('--glass-opacity', selected ? '1' : '0');
      if (!selected) continue;
      group.style.setProperty('--glass-x', selected.offsetLeft + 'px');
      group.style.setProperty('--glass-y', selected.offsetTop + 'px');
      group.style.setProperty('--glass-width', selected.offsetWidth + 'px');
      group.style.setProperty('--glass-height', selected.offsetHeight + 'px');
    }
  }

  function pageFromHash() {
    const match = location.hash.match(/^#slide-(\d+)$/);
    return Math.max(1, Math.min(slides.length, Number(match?.[1]) || 1));
  }

  function firstStep() {
    return Math.min(buildCount, slides[page - 1].firstBuild ?? 1);
  }

  function transition(previous, current, direction, sameTheme) {
    outgoing?.remove();
    outgoing = null;
    if (!previous || !direction || reducedMotion.matches) {
      previous?.remove();
      return;
    }
    const timing = { duration: 560, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' };
    const dir = direction || 1;
    if (sameTheme) {
      outgoing = previous;
      previous.classList.add('outgoing');
      previous.inert = true;
      previous.setAttribute('aria-hidden', 'true');
      previous.animate([
        { transform: 'perspective(1600px) rotateY(0deg) translateX(0) scale(1)', opacity: 1 },
        { transform: `perspective(1600px) rotateY(${-9 * dir}deg) translateX(${-4 * dir}%) scale(.965)`, opacity: 0 },
      ], { ...timing, duration: 380 }).finished.then(() => {
        previous.remove();
        if (outgoing === previous) outgoing = null;
      }).catch(() => {});
    } else {
      previous.remove();
    }
    const incoming = current.animate([
      { transform: `perspective(1600px) rotateY(${9 * dir}deg) translateX(${4.5 * dir}%) scale(.965)`, opacity: sameTheme ? 0 : 0.35 },
      { transform: 'perspective(1600px) rotateY(0deg) translateX(0) scale(1)', opacity: 1 },
    ], timing);
    incoming.finished.then(() => incoming.cancel()).catch(() => {});
  }

  function render(number, revealAll = false) {
    const previous = stage.querySelector('.slide-content:not(.outgoing)');
    const oldPage = page;
    page = Math.max(1, Math.min(slides.length, number));
    const slide = slides[page - 1];
    const sameTheme = slide.theme === slides[oldPage - 1].theme;
    stage.className = `slide ${slide.theme || ''}`;
    stage.style.setProperty('--page-background', slide.theme?.includes('dark') ? 'var(--graphite)' : 'var(--paper)');
    stage.dataset.step = 0;
    stage.setAttribute('aria-label', `Slide ${page} of ${slides.length}`);
    const main = document.createElement('div');
    main.className = 'slide-content';
    main.classList.toggle('dark-page', Boolean(slide.theme?.includes('dark')));
    main.style.background = stage.style.getPropertyValue('--page-background');
    const heading = document.createElement('h1');
    heading.className = 'slide-title';
    heading.textContent = slide.title;
    main.innerHTML = slide.content;
    if (window.katex) {
      for (const el of main.querySelectorAll('[data-katex]')) {
        const tex = el.getAttribute('data-katex');
        if (!tex) continue;
        try {
          window.katex.render(tex, el, { throwOnError: false, displayMode: el.classList.contains('math-display') });
        } catch {}
      }
    }
    main.prepend(heading);
    if (page > 1) {
      const badge = document.createElement('span');
      badge.className = 'slide-num-badge';
      badge.textContent = `${String(page).padStart(2, '0')} / ${slides.length}`;
      main.append(badge);
    }
    const activeCh = activeChapterFor(page);
    if (activeCh) {
      const tag = document.createElement('span');
      tag.className = 'chapter-tag';
      tag.textContent = activeCh.label;
      main.prepend(tag);
      if (chapterBar) {
        for (const btn of chapterBar.querySelectorAll('button[data-chapter-start]')) {
          const isCur = Number(btn.dataset.chapterStart) === activeCh.start;
          if (isCur) btn.setAttribute('aria-current', 'true');
          else btn.removeAttribute('aria-current');
        }
      }
    }
    stage.append(main);
    transition(previous, main, Math.sign(page - oldPage), sameTheme);

    // Trigger animated counters that are visible immediately (not inside [data-build])
    main.querySelectorAll('[data-count]').forEach(el => {
      if (!el.closest('[data-build]')) animateNumber(el);
    });

    demo = main.querySelector('[data-demo]');
    builds = Array.from(main.querySelectorAll('[data-build]'));
    const demoBeats = { reward: 3, vif: 3, contour: 2 };
    buildCount = Math.max(demoBeats[demo?.dataset.demo] ?? 0, ...builds.map(node => Number(node.dataset.build)));
    setStep(revealAll ? buildCount : firstStep());
    slideNumber.setCustomValidity('');
    slideNumber.value = page;
    byId('position').value = `${page} / ${slides.length}`;
    const address = slideUrlFor(page);
    if (address !== location.href || history.state?.deckSlot !== 'current') {
      try {
        history.replaceState({ deckSlot: 'current', slide: page }, '', address);
      } catch {}
    }
  }

  function advance(direction) {
    if (direction > 0 && step < buildCount) setStep(step + 1);
    else if (direction < 0 && step > firstStep()) setStep(step - 1);
    else if (page + direction >= 1 && page + direction <= slides.length) {
      render(page + direction, direction < 0);
    }
  }

  byId('previous').addEventListener('click', () => advance(-1));
  byId('next').addEventListener('click', () => advance(1));
  slideNumber.addEventListener('focus', () => slideNumber.select());
  slideNumber.addEventListener('input', () => slideNumber.setCustomValidity(''));
  byId('slide-jump').addEventListener('submit', (event) => {
    event.preventDefault();
    const input = slideNumber.value.trim();
    const destination = Number(input);
    if (!/^\d+$/.test(input) || destination < 1 || destination > slides.length) {
      slideNumber.setCustomValidity(`Enter a slide number from 1 to ${slides.length}.`);
      slideNumber.reportValidity();
      return;
    }
    if (destination !== page) render(destination);
    else slideNumber.value = page;
    stage.focus({ preventScroll: true });
  });
  addEventListener('resize', syncGlassGroups);
  document.fonts.ready.then(syncGlassGroups);
  const dock = document.querySelector('.controls.glass-dock');
  if (dock) {
    dock.addEventListener('pointermove', event => {
      if (reducedMotion.matches || event.pointerType !== 'mouse') return;
      dock.style.setProperty('--glint-x', event.clientX - dock.getBoundingClientRect().left + 'px');
    });
    dock.addEventListener('pointerleave', () => dock.style.removeProperty('--glint-x'));
  }

  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await theatre.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      message('Full screen is unavailable in this window.');
    }
  }
  fullscreen.addEventListener('click', toggleFullscreen);
  exitFullscreenBtn?.addEventListener('click', (event) => {
    event.stopPropagation();
    if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  });

  let presenting = false;
  document.addEventListener('fullscreenchange', () => {
    const isPresenting = theatre.matches(':fullscreen');
    if (exitFullscreenBtn) exitFullscreenBtn.hidden = !isPresenting;
    if (isPresenting === presenting) return;
    presenting = isPresenting;
    if (presenting) stage.focus({ preventScroll: true });
    else if (!figureDialog.open) fullscreen.focus({ preventScroll: true });
  });

  function openFigure(trigger) {
    const entry = window.seminarCharts[trigger.dataset.chart];
    if (!entry) return;
    const [title, image, caption, original] = entry;
    figureTrigger = trigger;
    byId('figure-title').textContent = title;
    byId('figure-image').src = image;
    byId('figure-image').alt = title;
    byId('figure-caption').textContent = caption;
    const link = byId('figure-original');
    link.href = original || image;
    link.textContent = original ? 'Open source ↗' : 'Open full image ↗';
    figureDialog.showModal();
  }

  byId('close-figure').addEventListener('click', () => figureDialog.close());
  figureDialog.addEventListener('click', (event) => {
    if (event.target === figureDialog) figureDialog.close();
  });
  figureDialog.addEventListener('close', () => {
    figureTrigger?.focus();
    figureTrigger = null;
  });

  stage.addEventListener('input', (event) => {
    if (event.target.id === 'aux-fit') {
      updateProjection(event.target.closest('[data-demo]'), Number(event.target.value) / 100, false);
    }
  });

  stage.addEventListener('click', (event) => {
    const jump = event.target.closest('[data-jump]');
    if (jump && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      render(Number(jump.dataset.jump));
      stage.focus({ preventScroll: true });
      return;
    }
    const fit = event.target.closest('[data-fit]');
    if (fit && demo?.dataset.demo === 'vif') {
      setStep([50, 90, 94].indexOf(Number(fit.dataset.fit)) + 1);
      return;
    }
    const chart = event.target.closest('[data-chart]');
    if (chart) {
      openFigure(chart);
      return;
    }
    const modeBtn = event.target.closest('[data-mode]');
    if (modeBtn && demo) {
      const m = Number(modeBtn.dataset.mode);
      if (demo.dataset.demo === 'reward') setStep(m + 1);
      else if (demo.dataset.demo === 'contour') setStep(m + 1);
      else updateDemo(demo, m);
      return;
    }
    // Full Screen Mode: Left-click on non-interactive slide background advances
    if (document.fullscreenElement === theatre && event.button === 0 &&
        !figureDialog.open &&
        !event.target.closest('button, a, input, select, textarea, [popover], #exit-fullscreen')) {
      advance(1);
    }
  });

  // Full Screen Mode: Right-click rewinds
  theatre.addEventListener('contextmenu', (event) => {
    if (document.fullscreenElement !== theatre) return;
    if (figureDialog.open) return;
    event.preventDefault();
    advance(-1);
  });

  // Mouse Back (button 3) & Forward (button 4) side buttons + macOS Chrome History Sentinel
  function handleSideAdvance(dir) {
    const now = performance.now();
    if (now - lastSideNavAt < 180) return;
    lastSideNavAt = now;
    advance(dir);
  }
  function handleMouseSideButton(event) {
    if (figureDialog.open) return;
    if (event.button === 3 || event.button === 4) {
      event.preventDefault();
      event.stopPropagation();
      if (event.type === 'mousedown') {
        handleSideAdvance(event.button === 3 ? -1 : 1);
      }
    }
  }
  window.addEventListener('mousedown', handleMouseSideButton, { capture: true });
  window.addEventListener('auxclick', handleMouseSideButton, { capture: true });
  window.addEventListener('popstate', (event) => {
    if (suppressPop) {
      suppressPop = false;
      const dir = pendingSideDir;
      pendingSideDir = 0;
      if (dir !== 0) {
        ignoreHashChange = true;
        handleSideAdvance(dir);
        setTimeout(() => { ignoreHashChange = false; }, 40);
      } else {
        ignoreHashChange = false;
      }
      return;
    }
    const slot = event.state?.deckSlot;
    if (slot === 'prev' || slot === 'next') {
      pendingSideDir = figureDialog.open ? 0 : (slot === 'prev' ? -1 : 1);
      suppressPop = true;
      ignoreHashChange = true;
      try {
        if (slot === 'prev') history.forward();
        else history.back();
      } catch {
        suppressPop = false;
        pendingSideDir = 0;
        ignoreHashChange = false;
      }
      return;
    }
    // External hash jump or edge back: stay trapped cleanly inside the deck!
    if (!ignoreHashChange) {
      const target = pageFromHash();
      if (target !== page) render(target);
      initHistorySentinel(page);
    }
  });

  // Full Screen Mode: GoodNotes-style Laser Pointer ribbon (60fps canvas trail)
  const laserTrail = [];
  let laserRaf = 0;
  let laserPos = null;
  function resizeLaser() {
    if (!laserCanvas) return;
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    laserCanvas.width = Math.round(window.innerWidth * dpr);
    laserCanvas.height = Math.round(window.innerHeight * dpr);
    const ctx = laserCanvas.getContext('2d');
    if (ctx) ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  function drawLaser() {
    laserRaf = 0;
    if (!laserCanvas) return;
    const ctx = laserCanvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
    if (document.fullscreenElement !== theatre) {
      laserTrail.length = 0;
      laserPos = null;
      return;
    }
    const now = performance.now();
    const maxAge = 420;
    while (laserTrail.length && now - laserTrail[0].t > maxAge) laserTrail.shift();

    if (laserTrail.length > 1) {
      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';
      for (let i = 1; i < laserTrail.length; i++) {
        const p0 = laserTrail[i - 1];
        const p1 = laserTrail[i];
        const age = Math.max(0, 1 - (now - p1.t) / maxAge);
        if (age <= 0) continue;
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(255, 45, 85, ${(age * 0.38).toFixed(3)})`;
        ctx.lineWidth = 10 * age;
        ctx.stroke();
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(255, 92, 122, ${(age * 0.92).toFixed(3)})`;
        ctx.lineWidth = Math.max(1.5, 4.2 * age);
        ctx.stroke();
      }
    }
    if (laserPos) {
      ctx.beginPath();
      ctx.arc(laserPos.x, laserPos.y, 7, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(255, 45, 85, 0.35)';
      ctx.fill();
      ctx.beginPath();
      ctx.arc(laserPos.x, laserPos.y, 3.4, 0, Math.PI * 2);
      ctx.fillStyle = '#ffffff';
      ctx.fill();
    }
    if (laserTrail.length > 0 && document.fullscreenElement === theatre) {
      laserRaf = requestAnimationFrame(drawLaser);
    }
  }
  window.addEventListener('resize', resizeLaser);
  document.addEventListener('fullscreenchange', () => {
    resizeLaser();
    if (document.fullscreenElement !== theatre) {
      laserTrail.length = 0;
      laserPos = null;
      const ctx = laserCanvas?.getContext('2d');
      ctx?.clearRect(0, 0, window.innerWidth, window.innerHeight);
    }
  });
  theatre.addEventListener('pointermove', (event) => {
    if (document.fullscreenElement !== theatre) return;
    laserPos = { x: event.clientX, y: event.clientY };
    laserTrail.push({ x: event.clientX, y: event.clientY, t: performance.now() });
    if (laserTrail.length > 90) laserTrail.shift();
    if (!laserRaf) laserRaf = requestAnimationFrame(drawLaser);
  });
  theatre.addEventListener('pointerleave', () => { laserPos = null; });

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || figureDialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.target.closest?.('input, textarea, select')) return;
    switch (event.key) {
      case 'Escape':
        if (document.fullscreenElement !== theatre) return;
        toggleFullscreen();
        break;
      case 'f':
      case 'F':
        if (!event.repeat) toggleFullscreen();
        break;
      case 'ArrowLeft': advance(-1); break;
      case 'ArrowRight': advance(1); break;
      case 'PageUp': render(page - 1); break;
      case 'PageDown': render(page + 1); break;
      case 'Home': render(1); break;
      case 'End': render(slides.length); break;
      case ' ':
        if (event.target.closest('a, button')) return;
        advance(1);
        break;
      default: return;
    }
    event.preventDefault();
  });
  addEventListener('hashchange', () => {
    if (ignoreHashChange || suppressPop || pendingSideDir !== 0) return;
    const target = pageFromHash();
    if (target !== page) render(target);
  });
  const initial = pageFromHash();
  render(initial);
  initHistorySentinel(initial);
})();
