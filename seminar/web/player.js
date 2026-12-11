(() => {
  'use strict';

  const byId = (id) => document.getElementById(id);
  const slides = window.seminarSlides;
  const theatre = byId('theatre');
  const stage = byId('slide');
  const recap = byId('recap');
  const recapVideo = byId('recap-video');
  const audio = byId('audio');
  const status = byId('build-status');
  const error = byId('error');
  const recapError = byId('recap-error');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  let page = 1;
  let step = 0;
  let buildCount = 0;
  let builds = [];
  let narration = false;
  let activeVideo = null;
  let mediaTrigger = null;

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

  const numberAnimations = new WeakMap();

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
    status.textContent = buildCount ? `Build ${step} / ${buildCount}` :
      slides[page - 1].clip ? 'Space · play / pause' : '';
    byId('previous').disabled = page === 1 && step === 0;
    byId('next').disabled = page === slides.length && step === buildCount;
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
    const poster = stage.querySelector('.poster-trigger');
    if (poster) poster.hidden = false;
    if (recap.open) recap.close();
    if (restoreFocus) trigger?.focus();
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

  function startMedia(action, trigger) {
    if (activeVideo) {
      if (activeVideo.paused) playMedia(activeVideo);
      else activeVideo.pause();
      return;
    }
    const isRecap = action === 'recap';
    const video = isRecap ? recapVideo : stage.querySelector('.slide-video');
    if (!video) return;
    const poster = stage.querySelector('.poster-trigger');
    mediaTrigger = trigger || poster || stage.querySelector('[data-action=recap]');
    activeVideo = video;
    video.src = isRecap ? recap.querySelector('a').getAttribute('href') : slides[page - 1].clip;
    video.muted = !narration;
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

  function render(number, revealAll = false) {
    stopMedia();
    page = Math.max(1, Math.min(slides.length, number));
    const slide = slides[page - 1];
    stage.className = `slide entering ${slide.theme || ''}`;
    stage.dataset.step = 0;
    stage.setAttribute('aria-label', `Slide ${page} of ${slides.length}`);
    const main = document.createElement('div');
    main.className = 'slide-content';
    const heading = document.createElement('h1');
    heading.className = 'slide-title';
    if (page === 1) heading.innerHTML = 'When AI<br>judges agree<br>too much';
    else heading.textContent = slide.title;
    main.innerHTML = slide.content;
    main.prepend(heading);
    stage.replaceChildren(main);

    builds = Array.from(main.querySelectorAll('[data-build]'));
    buildCount = Math.max(0, ...builds.map((node) => Number(node.dataset.build)));
    setStep(0);
    const firstStep = revealAll ? buildCount : Math.min(buildCount, slide.firstBuild ?? 1);
    if (firstStep) {
      // Commit the hidden layout before revealing the first beat.
      void main.offsetWidth;
      setStep(firstStep);
    }
    byId('position').value = `${page} / ${slides.length}`;
    const address = new URL(location.href);
    address.searchParams.delete('play');
    address.hash = `slide-${page}`;
    if (address.href !== location.href) history.replaceState(null, '', address);
  }

  function advance(direction) {
    if (direction > 0 && step < buildCount) setStep(step + 1);
    else if (direction < 0 && step > (slides[page - 1].firstBuild ?? 1)) setStep(step - 1);
    else if (page + direction >= 1 && page + direction <= slides.length) {
      render(page + direction, direction < 0);
    }
  }

  byId('previous').addEventListener('click', () => advance(-1));
  byId('next').addEventListener('click', () => advance(1));
  byId('close-recap').addEventListener('click', () => stopMedia(true));
  byId('fullscreen').addEventListener('click', async () => {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await theatre.requestFullscreen();
    } catch {
      message('Full screen is unavailable in this window.');
    }
  });
  document.addEventListener('fullscreenchange', () => {
    byId('fullscreen').textContent = document.fullscreenElement ? 'Exit full screen' : 'Full screen';
  });
  recap.addEventListener('cancel', (event) => {
    event.preventDefault();
    stopMedia(true);
  });
  audio.addEventListener('click', () => {
    narration = !narration;
    audio.setAttribute('aria-pressed', String(narration));
    audio.textContent = narration ? 'Narration on' : 'Narration off';
    if (activeVideo) activeVideo.muted = !narration;
  });
  stage.addEventListener('click', (event) => {
    const action = event.target.closest('[data-action]');
    if (!action) return;
    if (action.dataset.action === 'close') stopMedia(true);
    else startMedia(action.dataset.action, action);
  });
  for (const region of [stage, recap]) {
    region.addEventListener('error', (event) => {
      if (activeVideo && event.target === activeVideo) {
        message('Playback could not start. Use the Open MP4 link.');
      }
    }, true);
  }

  document.addEventListener('keydown', (event) => {
    if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return;
    if (event.key === 'Escape' && activeVideo) {
      event.preventDefault();
      stopMedia(true);
      return;
    }
    if (recap.open || event.target instanceof HTMLVideoElement) return;
    switch (event.key) {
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
    startMedia(linkedSlide.recap ? 'recap' : 'play');
  }
})();
