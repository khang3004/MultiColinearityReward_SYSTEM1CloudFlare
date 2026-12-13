import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';

const seminar = new URL('../', import.meta.url);
const file = name => fileURLToPath(new URL(name, seminar));
const pdf = file('seminar_deck.pdf');
const pdfInfo = execFileSync('pdfinfo', [pdf], { encoding: 'utf8' });
const pdfLinks = execFileSync('pdfinfo', ['-url', pdf], { encoding: 'utf8' })
  .split('\n')
  .flatMap(line => {
    const match = /^\s*(\d+)\s+Annotation\s+(\S+)/.exec(line);
    return match ? [{ page: Number(match[1]), url: match[2] }] : [];
  });
const presenter = execFileSync('bash', [file('present.sh'), '--no-open'], {
  encoding: 'utf8',
  stdio: ['ignore', 'pipe', 'inherit'],
}).trim();
const origin = new URL(presenter).origin;

const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  context.setDefaultTimeout(8000);
  const page = await context.newPage();
  const browserErrors = [];
  page.on('pageerror', error => browserErrors.push(error.message));
  await page.goto(presenter);

  const slides = await page.evaluate(() => window.seminarSlides.map((slide, index) => {
    const template = document.createElement('template');
    template.innerHTML = slide.content;
    const evidence = Array.from(template.content.querySelectorAll('a[href$=".pdf"]'),
      link => new URL(link.getAttribute('href'), document.baseURI).href);
    return { page: index + 1, clip: slide.clip, recap: slide.recap, evidence };
  }));
  assert.equal(Number(/^Pages:\s+(\d+)/m.exec(pdfInfo)?.[1]), slides.length, 'Beamer and HTML slide counts');
  const media = slides.filter(slide => slide.clip || slide.recap);
  assert.ok(media.length > 0, 'No media slides found');
  const expected = media.flatMap(slide => {
    const url = `${presenter}?play=1#slide-${slide.page}`;
    const entry = { page: slide.page, url };
    // The clip poster and the text below it are both linked in Beamer.
    return slide.clip ? [entry, entry] : [entry];
  });
  assert.deepEqual(
    pdfLinks.filter(({ url }) => new URL(url).searchParams.get('play') === '1'),
    expected,
    'PDF media links must open the matching live slides',
  );

  function waitForPlayback(target, selector) {
    return target.waitForFunction(sel => {
      const video = document.querySelector(sel);
      return video?.currentTime > 0.25 && !video.paused && video.videoWidth > 0;
    }, selector);
  }

  for (const slide of media) {
    const selector = slide.recap ? '#recap-video' : '.slide-video';
    await page.goto(`${presenter}#slide-${slide.page}`);
    await page.waitForFunction(number => location.hash === `#slide-${number}` &&
      document.querySelector('#position').value.startsWith(`${number} /`), slide.page);
    await page.getByRole('button', { name: slide.recap ? /Play recap/ : /Play clip, .* seconds/ }).click();
    await waitForPlayback(page, selector);
    assert.equal(await page.locator(selector).evaluate(video => video.muted), false, 'Explicit playback has narration');

    const region = slide.recap ? page.getByRole('dialog') : page.locator('#slide');
    const [popup] = await Promise.all([
      page.waitForEvent('popup'),
      region.getByRole('link', { name: /Open MP4/ }).click(),
    ]);
    await popup.waitForFunction(() => document.querySelector('video')?.readyState >= 2);
    await popup.close();
    await page.keyboard.press('Escape');
    await page.locator(selector).waitFor({ state: 'hidden' });

    await page.goto(`${presenter}?play=1#slide-${slide.page}`);
    await waitForPlayback(page, selector);
    assert.equal(await page.locator(selector).evaluate(video => video.muted), true, 'Autoplay starts muted');
    console.log(`Slide ${slide.page}: inline, direct MP4, and PDF destination playback`);
  }

  for (const slide of slides) {
    for (const url of slide.evidence.filter(url => new URL(url).origin === origin)) {
      assert.ok(pdfLinks.some(link => link.page === slide.page && link.url === url),
        `Missing PDF evidence link on slide ${slide.page}: ${url}`);
      const response = await context.request.head(url);
      assert.equal(response.status(), 200, url);
      assert.equal(response.headers()['content-type'], 'application/pdf', url);
    }
  }

  async function gotoSlide(n) {
    await page.goto(presenter);
    await page.goto(`${presenter}#slide-${n}`);
    await page.waitForFunction(number => document.querySelector('#position').value.startsWith(`${number} /`), n);
  }

  // The page field is editable, and the actual fullscreen element keeps dialogs in scope.
  await gotoSlide(1);
  const slideNumber = page.getByRole('textbox', { name: 'Slide number' });
  await slideNumber.fill(String(slides.length + 1));
  await slideNumber.press('Enter');
  assert.match(page.url(), /#slide-1$/);
  assert.equal(await slideNumber.evaluate(input => input.validity.valid), false);
  await slideNumber.fill(String(slides.length));
  await page.getByRole('button', { name: 'Go to slide' }).click();
  await page.waitForURL(url => url.hash === `#slide-${slides.length}`);
  await slideNumber.fill('3');
  await slideNumber.press('Enter');
  await page.waitForURL(/#slide-3$/);

  const dock = page.getByRole('navigation', { name: 'Presentation controls' });
  await page.bringToFront();
  await page.waitForFunction(() => document.hasFocus());
  await page.getByRole('button', { name: 'Full screen' }).click();
  await page.waitForFunction(() => document.fullscreenElement?.id === 'theatre');
  assert.ok(await dock.isHidden());
  await page.waitForFunction(() => {
    const { width, height } = document.querySelector('#slide').getBoundingClientRect();
    const stage = document.fullscreenElement.getBoundingClientRect();
    return Math.abs(width / height - 16 / 9) < 0.01 &&
      (Math.abs(stage.width - width) < 1 || Math.abs(stage.height - height) < 1);
  });
  await page.getByRole('button', { name: 'Original algorithm figure' }).click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  await page.getByRole('dialog').waitFor({ state: 'hidden' });
  await page.keyboard.press('PageDown');
  await page.waitForURL(/#slide-4$/);
  await page.keyboard.press('PageDown');
  await page.waitForURL(/#slide-5$/);
  await page.getByRole('button', { name: 'Enlarge the original HelpSteer2 data' }).waitFor();
  await page.keyboard.press('ArrowRight');
  await page.waitForFunction(() => {
    const stage = document.querySelector('#slide').getBoundingClientRect();
    const credits = document.querySelector('.dataset-sources').getBoundingClientRect();
    return document.fullscreenElement?.id === 'theatre' && credits.bottom <= stage.bottom && credits.right <= stage.right;
  });
  await page.keyboard.press('f');
  await page.waitForFunction(() => !document.fullscreenElement);
  await dock.waitFor();
  assert.equal(await slideNumber.inputValue(), '5');
  console.log('Validated slide-number jumps and clean fullscreen with keyboard and figure dialog.');

  await gotoSlide(1);
  await page.getByRole('link', { name: 'Choose an answer' }).click();
  await page.waitForURL(/#slide-2$/);
  assert.match(page.url(), /#slide-2$/);
  assert.equal(await page.locator('.rank-lane .signal-value').first().textContent(), '?');
  await page.getByRole('button', { name: 'Choose B', exact: true }).click();
  assert.equal(await page.locator('.demo-result').evaluate(n => n.value), 'A wins the group');
  await page.getByRole('button', { name: '(3, −1)', exact: true }).click();
  assert.equal(await page.locator('.demo-result').evaluate(n => n.value), 'B wins the group');
  await page.keyboard.press('ArrowLeft');
  assert.equal(await page.locator('.demo-result').evaluate(n => n.value), 'A wins the group');

  await gotoSlide(3);
  await page.getByRole('button', { name: 'Compare', exact: true }).click();
  assert.deepEqual(await page.locator('.group-chart .signal-value').allTextContents(),
    ['+0.71', '−1.41', '+0.71']);
  const figureTrigger = page.getByRole('button', { name: 'Original algorithm figure' });
  await figureTrigger.click();
  await page.waitForFunction(() => document.querySelector('#figure-image').naturalWidth > 0);
  await page.keyboard.press('Escape');
  assert.ok(await figureTrigger.evaluate(element => element === document.activeElement));
  await page.getByRole('button', { name: 'How R1 was trained' }).click();
  await page.getByRole('button', { name: 'Keep good solutions' }).click();
  assert.ok(await page.getByText('Sample → filter → fine-tune V3-Base').isVisible());
  assert.ok(await page.getByRole('link', { name: /DeepSeek-R1 · DeepSeek-AI/ }).isVisible());

  await gotoSlide(5);
  const rawData = page.getByRole('button', { name: 'Enlarge the original HelpSteer2 data' });
  await rawData.locator('img').evaluate(image => image.decode());
  await rawData.click();
  await page.getByRole('dialog').waitFor();
  assert.match(await page.locator('#figure-original').getAttribute('href'), /row=68$/);
  await page.keyboard.press('Escape');
  await page.getByRole('button', { name: 'Ratings and credits' }).click();
  const attribution = await page.locator('.dataset-layout').evaluate(layout => {
    const stage = layout.closest('.slide').getBoundingClientRect();
    const foot = layout.parentElement.querySelector('.slide-foot').getBoundingClientRect();
    const example = layout.querySelector('.dataset-example').getBoundingClientRect();
    const chart = layout.querySelector('.dataset-distribution').getBoundingClientRect();
    const attribution = layout.querySelector('.dataset-sources').getBoundingClientRect();
    return {
      columns: getComputedStyle(layout).gridTemplateColumns.split(' ').length,
      belowEvidence: attribution.top >= Math.max(example.bottom, chart.bottom),
      fits: attribution.left >= stage.left && attribution.right <= stage.right && attribution.bottom <= foot.top,
    };
  });
  assert.deepEqual(attribution, { columns: 2, belowEvidence: true, fits: true });
  for (const name of ['Scale AI', 'Alexandr Wang']) {
    const image = page.getByRole('img', { name, exact: true });
    assert.ok(await image.isVisible());
    await image.evaluate(element => element.decode());
  }
  const datasetPaper = page.getByRole('button', { name: 'Enlarge HelpSteer2 title page' });
  await datasetPaper.click();
  await page.getByRole('dialog').waitFor();
  assert.equal(await page.locator('#figure-original').getAttribute('href'), 'https://arxiv.org/abs/2406.08673');
  await page.keyboard.press('Escape');
  assert.ok(await datasetPaper.evaluate(element => document.activeElement === element));
  assert.ok(pdfLinks.some(link => link.page === 5 && link.url === 'https://huggingface.co/datasets/nvidia/HelpSteer2'),
    'The dataset attribution must open the primary source');
  assert.ok(pdfLinks.some(link => link.page === 5 && link.url.startsWith('https://commons.wikimedia.org/wiki/File:Alexandr_Wang')),
    'The portrait must link to its source');
  await page.getByRole('button', { name: 'Original data' }).click();
  await rawData.waitFor();

  await gotoSlide(8);
  const csv = page.getByRole('button', { name: 'Enlarge the preprocessed CSV' });
  await csv.locator('img').evaluate(image => image.decode());
  assert.ok(await csv.evaluate(element => element.offsetWidth > .8 * element.closest('.slide').clientWidth),
    'The table should occupy the main slide area');
  await csv.click();
  await page.getByRole('dialog').waitFor();
  await page.keyboard.press('Escape');
  const codeExcerpt = page.getByRole('region', { name: 'Python source' });
  await codeExcerpt.waitFor({ state: 'hidden' });
  await page.getByRole('button', { name: 'Python excerpt', exact: false }).first().click();
  await codeExcerpt.waitFor();
  await page.keyboard.press('Escape');
  await codeExcerpt.waitFor({ state: 'hidden' });
  assert.ok(pdfLinks.some(link => link.page === 8 && link.url === `${presenter}#slide-8`));

  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await gotoSlide(6);
  await page.evaluate(() => {
    document.querySelector('#slide-number').value = '9';
    document.querySelector('#slide-jump').requestSubmit();
  });
  const proof = await page.locator('#slide').evaluate(stage => {
    function contrast(color, background) {
      const luminance = rgb => rgb.match(/\d+/g).slice(0, 3).reduce((sum, value, index) => {
        const channel = Number(value) / 255;
        const linear = channel <= .04045 ? channel / 12.92 : ((channel + .055) / 1.055) ** 2.4;
        return sum + linear * [.2126, .7152, .0722][index];
      }, 0);
      const [low, high] = [luminance(color), luminance(background)].sort((a, b) => a - b);
      return (high + .05) / (low + .05);
    }
    const code = stage.querySelector('.proof-source code');
    const output = stage.querySelector('.proof-record code');
    return {
      pageCount: stage.querySelectorAll('.slide-content').length,
      opacity: Number(getComputedStyle(code.closest('.slide-content')).opacity),
      codeContrast: contrast(getComputedStyle(code).color, getComputedStyle(code.closest('.proof-source')).backgroundColor),
      outputContrast: contrast(getComputedStyle(output).color, getComputedStyle(output.closest('.proof-record')).backgroundColor),
    };
  });
  assert.equal(proof.pageCount, 1, 'A light/dark transition must not restyle the outgoing slide');
  assert.equal(proof.opacity, 1, 'The incoming slide remains readable during the transition');
  assert.ok(proof.codeContrast >= 4.5 && proof.outputContrast >= 4.5, 'Code and output must be readable on their own panels');
  await page.emulateMedia({ reducedMotion: 'reduce' });

  await gotoSlide(10);
  const angle = page.getByRole('slider', { name: /Angle/ });
  await angle.focus();
  await page.keyboard.press('Home');
  assert.equal(await page.locator('[data-angle-vif]').textContent(), '∞');
  await page.keyboard.press('End');
  assert.equal(await page.locator('[data-angle-vif]').textContent(), '1.00');
  assert.match(page.url(), /#slide-10$/);

  await gotoSlide(14);
  await page.getByRole('button', { name: '90%', exact: true }).click();
  assert.equal(await page.locator('[data-vif-output]').textContent(), '10×');
  await page.getByRole('button', { name: '99%', exact: true }).click();
  assert.equal(await page.locator('[data-vif-output]').textContent(), '100×');
  await page.getByRole('slider', { name: /Predictor variation explained/ }).focus();
  await page.keyboard.press('Home');
  assert.equal(await page.locator('[data-vif-output]').textContent(), '1×');

  for (const n of [1, 2, 14]) {
    assert.ok(pdfLinks.some(link => link.page === n && link.url === `${presenter}#slide-${n}`),
      `PDF page ${n} must link to its live scene`);
  }

  await gotoSlide(19);
  await page.keyboard.press('ArrowRight');
  await page.getByRole('button', { name: 'Ten-rubric heatmap' }).click();
  await page.waitForFunction(() => document.querySelector('#figure-image').naturalWidth > 0);
  await page.getByRole('button', { name: 'Close', exact: true }).click();

  const images = await page.evaluate(() => {
    const paths = new Set(Object.values(window.seminarCharts).map(([, image]) => image));
    const preview = document.createElement('template');
    for (const slide of window.seminarSlides) {
      preview.innerHTML = slide.content;
      for (const img of preview.content.querySelectorAll('img[src]')) paths.add(img.getAttribute('src'));
    }
    return Array.from(paths, path => new URL(path, document.baseURI).href);
  });
  for (const url of images) {
    const response = await context.request.head(url);
    assert.equal(response.status(), 200, url);
    const imageType = /\.(?:jpg|jpeg)$/i.test(new URL(url).pathname) ? 'image/jpeg' : 'image/png';
    assert.equal(response.headers()['content-type'], imageType, url);
  }

  const first = media.find(slide => slide.clip);
  if (first) {
    const local = await context.newPage();
    const localUrl = new URL('web/present.html', seminar);
    localUrl.hash = `slide-${first.page}`;
    await local.goto(localUrl.href);
    await local.getByRole('button', { name: /Play clip, .* seconds/ }).click();
    await waitForPlayback(local, '.slide-video');
  }

  assert.deepEqual(browserErrors, [], 'Browser errors');
  console.log(`Verified ${slides.length} slides, PDF links, local evidence, and direct-file playback.`);
} finally {
  await browser.close();
}
