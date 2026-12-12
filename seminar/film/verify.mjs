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
