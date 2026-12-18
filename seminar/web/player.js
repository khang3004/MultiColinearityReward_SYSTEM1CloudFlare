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
  const recap = byId('recap');
  const recapVideo = byId('recap-video');
  const audio = byId('audio');
  const figureDialog = byId('figure-dialog');
  const status = byId('build-status');
  const error = byId('error');
  const recapError = byId('recap-error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page = 1;
  let step = 0;
  let buildCount = 0;
  let builds = [];
  let narration = true;
  let activeVideo = null;
  let mediaTrigger = null;
  let figureTrigger = null;
  let demo = null;
  let outgoing = null;

  function message(text = '') {
    error.textContent = recap.open ? '' : text;
    error.hidden = !error.textContent;
    recapError.textContent = recap.open ? text : '';
    recapError.hidden = !recapError.textContent;
  }

  if (!slides?.length) {
    message('Slide data is missing. Rebuild the deck with build_slides.sh.');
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
    const x = 135, y = 406, length = 338;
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
      line(x + offset, 61, x + offset, y, '#293a44');
      line(x, y - offset, 754, y - offset, '#293a44');
    }
    line(x, y, 754, y, '#617780', 2);
    line(x, y, px, py, '#ecf5f6', 6);
    line(x, y, px, y, '#8dbcb3', 8);
    line(px, y, px, py, '#ffc380', 6, [8, 8]);
    ctx.fillStyle = '#ffc380';
    ctx.beginPath();
    ctx.arc(px, py, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.font = '26px system-ui';
    ctx.fillStyle = '#ecf5f6';
    ctx.fillText('xⱼ', px + 14, py - 11);
    ctx.fillStyle = '#adc5ca';
    ctx.fillText('Span of the other predictors', 230, y + 62);
  }

  function updateProjection(root, target, animate) {
    const canvas = root.querySelector('canvas');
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
      const unique = 100 - explained;
      const label = explained + '%';
      if (explainedLabel.value === label) return;
      explainedLabel.value = label;
      multiplier.textContent = Number((100 / unique).toFixed(2)) + '×';
      residual.textContent = unique + '% of the predictor’s variation remains unique.';
    }
    if (!animate || reducedMotion.matches || !previous) {
      paint(target);
    } else {
      const start = performance.now();
      state.value = previous.value;
      function tick(now) {
        if (!canvas.isConnected || canvas.closest('.outgoing')) return;
        const t = Math.min(1, (now - start) / 640);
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
    const { count, places, suffix } = element.dataset;
    const finalValue = Number(count);
    const start = performance.now();
    cancelAnimationFrame(numberAnimations.get(element));
    const render = (value) => {
      element.textContent = value.toFixed(Number(places)) + suffix;
    };
    if (reducedMotion.matches) {
      render(finalValue);
      return;
    }
    render(0);
    function tick(now) {
      if (!element.isConnected || !element.closest('.revealed')) return;
      const progress = Math.min(1, (now - start) / 580);
      render(finalValue * (1 - (1 - progress) ** 3));
      if (progress < 1) numberAnimations.set(element, requestAnimationFrame(tick));
    }
    numberAnimations.set(element, requestAnimationFrame(tick));
  }

  function updateDemo(root, mode = 0, beat = 0) {
    for (const control of root.querySelectorAll('[data-mode]')) {
      control.setAttribute('aria-pressed', String(Number(control.dataset.mode) === mode));
    }
    if (root.dataset.demo === 'angle') {
      const input = root.querySelector('input');
      const angle = Number(input.value);
      const r = Math.cos(angle * Math.PI / 180);
      const vif = angle === 0 ? '∞' : (1 / (1 - r * r)).toFixed(2);
      root.style.setProperty('--angle', angle + 'deg');
      root.querySelector('output').value = angle + '°';
      root.querySelector('[data-angle-r]').textContent = r.toFixed(3);
      root.querySelector('[data-angle-vif]').textContent = vif;
      return;
    }

    if (root.dataset.demo === 'reward') {
      const values = mode ? [5, 10, 4] : [7, 6, 4];
      const winner = values.indexOf(Math.max(...values));
      const winnerLabel = ['A', 'B', 'C'][winner];
      root.dataset.rankBeat = String(beat);
      root.querySelector('[data-rank-story]').textContent = [
        'Two answers trade places on the rubrics. Which would you reinforce?',
        'Equal weights give each rubric the same say.',
        'Give more weight to rubric 1. Rubric 2 now subtracts from reward.',
      ][beat];
      root.querySelectorAll('[data-signal-row]').forEach((row, index) => {
        row.classList.toggle('winner', Boolean(beat) && index === winner);
        row.querySelector('.signal-value').textContent = beat ? values[index] : '?';
      });
      root.querySelector('output').value = beat ? winnerLabel + ' wins the group' : '';
      for (const button of root.querySelectorAll('[data-pick]')) {
        button.setAttribute('aria-pressed', String(root.dataset.prediction === button.dataset.pick));
      }
      for (const button of root.querySelectorAll('[data-mode]')) {
        button.setAttribute('aria-pressed', String(Boolean(beat) && Number(button.dataset.mode) === mode));
      }
      return;
    }

    for (const panel of root.querySelectorAll('[data-grpo-view]')) {
      panel.hidden = Number(panel.dataset.grpoView) !== mode;
    }
    const copy = root.querySelector('[data-grpo-copy]');
    if (mode === 1) {
      copy.textContent = 'R1-Zero tested what reinforcement learning alone could add after pretraining. R1 used examples and two rounds of reinforcement learning.';
      for (const button of root.querySelectorAll('[data-r1-step]')) {
        button.setAttribute('aria-pressed', String(Number(button.dataset.r1Step) === beat));
      }
      for (const item of root.querySelectorAll('[data-r1-detail]')) {
        item.hidden = Number(item.dataset.r1Detail) !== beat;
      }
      return;
    }

    const rewards = [1, 0, 1];
    const mean = rewards.reduce((sum, value) => sum + value, 0) / rewards.length;
    const sd = Math.sqrt(rewards.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rewards.length);
    const advantages = rewards.map(value => (value - mean) / sd);
    const answers = ['96', '84', '96'];
    copy.textContent = [
      'Ask the same question three times. The policy can generate different answers and solution paths.',
      'A rule gives each correct final answer 1 point and each incorrect answer 0.',
      'Subtract the group mean and divide by its standard deviation. The group acts as its own baseline.',
      'Positive advantages favor those sampled responses in the policy update. Negative advantages push the other way.',
    ][beat];
    for (const button of root.querySelectorAll('[data-grpo-step]')) {
      button.setAttribute('aria-pressed', String(Number(button.dataset.grpoStep) === beat));
    }
    root.querySelector('.group-chart').dataset.centered = String(beat >= 2);
    root.querySelectorAll('[data-signal-row]').forEach((row, index) => {
      const value = beat < 2 ? rewards[index] : advantages[index];
      row.style.setProperty('--signal', beat === 0 ? 0 : Math.abs(value) / (beat < 2 ? 1 : 1.5));
      row.classList.toggle('negative', value < 0);
      row.classList.toggle('winner', beat === 3 && value > 0);
      row.querySelector('.signal-value').textContent = beat === 0 ? '→ ' + answers[index] :
        beat === 1 ? answers[index] + ' · ' + value : (value >= 0 ? '+' : '−') + Math.abs(value).toFixed(2);
    });
    root.querySelector('.group-caption').textContent = [
      'Three candidate answers to one prompt.',
      'Toy reward · 1 for correct, 0 otherwise.',
      'Aᵢ = (Rᵢ − μ) / σ · toy example, ε = 0.',
      'The sign gives the direction of the reward signal.',
    ][beat];
  }

  function applyDemoStep() {
    if (!demo) return;
    if (demo.dataset.demo === 'vif') {
      const input = demo.querySelector('input');
      input.value = [50, 90, 99][step - 1];
      updateProjection(demo, Number(input.value) / 100, true);
      return;
    }
    if (demo.dataset.demo === 'angle') {
      demo.querySelector('input').value = step ? window.seminarData.StrongAngle : '55';
      demo.querySelector('.angle-beat').hidden = false;
    }
    const mode = demo.dataset.demo === 'grpo' ? Number(step > 4) : Number(step > 1);
    const beat = demo.dataset.demo === 'reward' ? step : Math.max(0, step - (mode ? 5 : 1));
    updateDemo(demo, mode, beat);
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
    status.textContent = buildCount ? `Build ${step} / ${buildCount}` :
      slides[page - 1].clip ? 'Space · play / pause' : '';
    byId('previous').disabled = page === 1 && step <= firstStep();
    byId('next').disabled = page === slides.length && step === buildCount;
  }

  function syncGlassGroups() {
    const current = stage.querySelector('.slide-content:not(.outgoing)');
    if (!current) return;
    for (const group of current.querySelectorAll('.segmented, .r1-stages, .rank-choices, .vif-presets')) {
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

  function stopMedia(restoreFocus = false) {
    const video = activeVideo;
    const trigger = mediaTrigger;
    activeVideo = null;
    mediaTrigger = null;
    if (video) {
      video.pause();
      video.removeAttribute('src');
      video.load();
      video.hidden = video !== recapVideo;
    }
    stage.classList.remove('playing');
    const poster = stage.querySelector('.slide-content:not(.outgoing) .poster-trigger');
    if (poster) poster.hidden = false;
    if (recap.open) recap.close();
    if (restoreFocus) trigger?.focus();
    updateAudioButton();
    message();
  }

  function playMedia(video) {
    video.play().catch((failure) => {
      if (activeVideo !== video || failure.name === 'AbortError') return;
      if (failure.name === 'NotAllowedError') {
        message('Press Play in the video controls to start.');
      } else {
        message('Playback could not start. Use the Open MP4 link.');
      }
    });
  }

  function startMedia(action, trigger, autoplay = false) {
    if (activeVideo) {
      if (activeVideo.paused) playMedia(activeVideo);
      else activeVideo.pause();
      return;
    }
    const isRecap = action === 'recap';
    const video = isRecap ? recapVideo : stage.querySelector('.slide-content:not(.outgoing) .slide-video');
    if (!video) return;
    const poster = stage.querySelector('.slide-content:not(.outgoing) .poster-trigger');
    mediaTrigger = trigger || poster || stage.querySelector('.slide-content:not(.outgoing) [data-action=recap]');
    activeVideo = video;
    video.src = isRecap ? recap.querySelector('a').getAttribute('href') : slides[page - 1].clip;
    video.muted = autoplay || !narration;
    updateAudioButton();
    video.hidden = false;
    if (isRecap) recap.showModal();
    else {
      stage.classList.add('playing');
      poster.hidden = true;
    }
    playMedia(video);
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
    const timing = { duration: 520, easing: 'cubic-bezier(.22, 1, .36, 1)', fill: 'both' };
    if (sameTheme) {
      outgoing = previous;
      previous.classList.add('outgoing');
      previous.inert = true;
      previous.setAttribute('aria-hidden', 'true');
      previous.animate([
        { transform: 'translateX(0) scale(1)', opacity: 1 },
        { transform: `translateX(${-2 * direction}%) scale(.986)`, opacity: 0 },
      ], { ...timing, duration: 350 }).finished.then(() => {
        previous.remove();
        if (outgoing === previous) outgoing = null;
      }).catch(() => {});
    } else {
      // The stage owns layout and color rules. Keep only the page that uses the new theme.
      previous.remove();
    }
    const incoming = current.animate([
      { transform: `translateX(${(sameTheme ? 2.5 : 1.25) * direction}%)`, opacity: sameTheme ? 0 : 1 },
      { transform: 'translateX(0)', opacity: 1 },
    ], timing);
    incoming.finished.then(() => incoming.cancel()).catch(() => {});
  }

  function render(number, revealAll = false) {
    const previous = stage.querySelector('.slide-content:not(.outgoing)');
    const oldPage = page;
    stopMedia();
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

    demo = main.querySelector('[data-demo]');

    builds = Array.from(main.querySelectorAll('[data-build]'));
    const demoBeats = { reward: 2, grpo: 9, vif: 3 };
    buildCount = Math.max(demoBeats[demo?.dataset.demo] ?? 0, ...builds.map(node => Number(node.dataset.build)));
    setStep(revealAll ? buildCount : firstStep());
    slideNumber.setCustomValidity('');
    slideNumber.value = page;
    byId('position').value = `${page} / ${slides.length}`;
    const address = new URL(location.href);
    address.searchParams.delete('play');
    address.hash = `slide-${page}`;
    if (address.href !== location.href) history.replaceState(null, '', address);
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
  const dock = document.querySelector('.glass-dock');
  dock.addEventListener('pointermove', event => {
    if (reducedMotion.matches || event.pointerType !== 'mouse') return;
    dock.style.setProperty('--glint-x', event.clientX - dock.getBoundingClientRect().left + 'px');
  });
  dock.addEventListener('pointerleave', () => dock.style.removeProperty('--glint-x'));
  byId('close-recap').addEventListener('click', () => stopMedia(true));
  async function toggleFullscreen() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await theatre.requestFullscreen({ navigationUI: 'hide' });
    } catch {
      message('Full screen is unavailable in this window.');
    }
  }
  fullscreen.addEventListener('click', toggleFullscreen);
  let presenting = false;
  document.addEventListener('fullscreenchange', () => {
    const isPresenting = theatre.matches(':fullscreen');
    if (isPresenting === presenting) return;
    presenting = isPresenting;
    if (presenting) stage.focus({ preventScroll: true });
    else if (!recap.open && !figureDialog.open) fullscreen.focus({ preventScroll: true });
  });
  recap.addEventListener('cancel', (event) => {
    event.preventDefault();
    stopMedia(true);
  });
  function updateAudioButton() {
    const enabled = activeVideo ? !activeVideo.muted : narration;
    audio.setAttribute('aria-pressed', String(enabled));
    audio.textContent = enabled ? 'Vietnamese audio on' : 'Vietnamese audio off';
  }
  audio.addEventListener('click', () => {
    narration = activeVideo ? activeVideo.muted : !narration;
    if (activeVideo) activeVideo.muted = !narration;
    updateAudioButton();
  });
  theatre.addEventListener('volumechange', event => {
    if (event.target === activeVideo) updateAudioButton();
  }, true);
  function openFigure(trigger) {
    const [title, image, caption, original] = window.seminarCharts[trigger.dataset.chart];
    figureTrigger = trigger;
    byId('figure-title').textContent = title;
    byId('figure-image').src = image;
    byId('figure-image').alt = title;
    byId('figure-caption').textContent = caption;
    byId('figure-original').href = original || image;
    byId('figure-original').textContent = original ? 'Open source ↗' : 'Open image ↗';
    figureDialog.showModal();
  }

  byId('close-figure').addEventListener('click', () => figureDialog.close());
  figureDialog.addEventListener('close', () => {
    figureTrigger?.focus();
    figureTrigger = null;
  });
  stage.addEventListener('input', (event) => {
    if (event.target.id === 'aux-fit') {
      updateProjection(event.target.closest('[data-demo]'), Number(event.target.value) / 100, false);
    }
    if (event.target.id === 'predictor-angle') {
      const root = event.target.closest('[data-demo]');
      const label = root.querySelector('.angle-beat');
      label.hidden = !label.classList.contains('revealed') ||
        Number(event.target.value) !== Number(window.seminarData.StrongAngle);
      updateDemo(root);
    }
  });
  stage.addEventListener('click', (event) => {
    const build = event.target.closest('button[data-slide-step]');
    if (build) {
      setStep(Number(build.dataset.slideStep));
      stage.focus({ preventScroll: true });
      return;
    }
    const jump = event.target.closest('[data-jump]');
    if (jump && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey) {
      event.preventDefault();
      render(Number(jump.dataset.jump));
      stage.querySelector('.slide-content:not(.outgoing) button')?.focus();
      return;
    }
    const pick = event.target.closest('button[data-pick]');
    if (pick && demo?.dataset.demo === 'reward') {
      demo.dataset.prediction = pick.dataset.pick;
      setStep(1);
      return;
    }
    const fit = event.target.closest('[data-fit]');
    if (fit && demo?.dataset.demo === 'vif') {
      setStep([50, 90, 99].indexOf(Number(fit.dataset.fit)) + 1);
      return;
    }
    const chart = event.target.closest('[data-chart]');
    if (chart) {
      openFigure(chart);
      return;
    }
    const controller = event.target.closest('[data-mode], [data-grpo-step], [data-r1-step]');
    if (controller && demo) {
      if (demo.dataset.demo === 'reward') setStep(Number(controller.dataset.mode) + 1);
      else if (controller.hasAttribute('data-mode')) setStep(Number(controller.dataset.mode) ? 5 : 1);
      else if (controller.hasAttribute('data-grpo-step')) setStep(Number(controller.dataset.grpoStep) + 1);
      else setStep(Number(controller.dataset.r1Step) + 5);
      if (document.activeElement === document.body) {
        demo.querySelector('[data-mode][aria-pressed=true]')?.focus();
      }
      return;
    }
    const action = event.target.closest('[data-action]');
    if (action) {
      if (action.dataset.action === 'close') stopMedia(true);
      else startMedia(action.dataset.action, action);
      return;
    }
    // Full Screen Mode: Left-click on non-interactive slide background advances
    if (document.fullscreenElement === theatre && event.button === 0 &&
        !figureDialog.open && !recap.open && !activeVideo &&
        !event.target.closest('button, a, input, select, textarea, video, [popover]')) {
      advance(1);
    }
  });

  // Full Screen Mode: Right-click rewinds
  theatre.addEventListener('contextmenu', (event) => {
    if (document.fullscreenElement !== theatre) return;
    if (figureDialog.open || recap.open || activeVideo) return;
    event.preventDefault();
    advance(-1);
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
        // Outer crimson glow
        ctx.beginPath();
        ctx.moveTo(p0.x, p0.y);
        ctx.lineTo(p1.x, p1.y);
        ctx.strokeStyle = `rgba(255, 45, 85, ${(age * 0.38).toFixed(3)})`;
        ctx.lineWidth = 10 * age;
        ctx.stroke();
        // Bright inner laser line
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
      if (laserCanvas) {
        const ctx = laserCanvas.getContext('2d');
        if (ctx) ctx.clearRect(0, 0, window.innerWidth, window.innerHeight);
      }
    }
  });
  theatre.addEventListener('pointermove', (event) => {
    if (document.fullscreenElement !== theatre) return;
    laserPos = { x: event.clientX, y: event.clientY };
    laserTrail.push({ x: event.clientX, y: event.clientY, t: performance.now() });
    if (laserTrail.length > 90) laserTrail.shift();
    if (!laserRaf) laserRaf = requestAnimationFrame(drawLaser);
  });
  theatre.addEventListener('pointerleave', () => {
    laserPos = null;
  });
  for (const region of [stage, recap]) {
    region.addEventListener('error', (event) => {
      if (activeVideo && event.target === activeVideo) {
        message('Playback could not start. Use the Open MP4 link.');
      }
    }, true);
  }

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || figureDialog.open || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && stage.querySelector(':popover-open')) return;
    if (event.key === 'Escape' && activeVideo) {
      event.preventDefault();
      stopMedia(true);
      return;
    }
    if (recap.open || event.target instanceof HTMLVideoElement ||
        event.target.closest?.('input, textarea, select')) return;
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
        if (slides[page - 1].clip) startMedia('play');
        else if (slides[page - 1].recap && step === buildCount) startMedia('recap');
        else advance(1);
        break;
      default: return;
    }
    event.preventDefault();
  });
  addEventListener('hashchange', () => render(pageFromHash()));
  const autoplay = new URLSearchParams(location.search).get('play') === '1';
  render(pageFromHash(), autoplay);
  const linkedSlide = slides[page - 1];
  if (autoplay && (linkedSlide.clip || linkedSlide.recap)) {
    startMedia(linkedSlide.recap ? 'recap' : 'play', null, true);
  }
})();
