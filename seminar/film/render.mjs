import { createServer } from 'node:http';
import { readFile, mkdir, writeFile, rename, rm } from 'node:fs/promises';
import { spawn, spawnSync } from 'node:child_process';
import { once } from 'node:events';
import { dirname, extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from 'playwright-core';
import { fps, videos } from './timeline.mjs';

const root = dirname(fileURLToPath(import.meta.url));
const seminar = resolve(root, '..');
const output = resolve(seminar, 'assets/videos');
const posters = resolve(seminar, 'assets/posters');
const type = { '.html': 'text/html', '.mjs': 'text/javascript', '.js': 'text/javascript', '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg' };
const renderAssets = new Map([
  ['/deepseek.png', 'assets/brands/deepseek.png'],
  ['/grpo-figure.png', 'assets/sources/grpo-figure.png'],
  ['/colab-run.js', 'assets/sources/colab-run.js'],
  ['/datacenter-team.jpg', 'assets/sources/datacenter-team.jpg'],
  ['/a100-sxm4.jpg', 'assets/sources/a100-sxm4.jpg'],
  ['/bootstrap.png', 'assets/charts/seminar_bootstrap.png'],
  ['/scaling.png', 'assets/charts/seminar_scaling_width.png'],
]);
const server = createServer(async (req, res) => {
  try {
    const url = new URL(req.url, 'http://localhost');
    const asset = renderAssets.get(url.pathname);
    const file = asset ? resolve(seminar, asset) : resolve(root, '.' + decodeURIComponent(url.pathname));
    if (!asset && !file.startsWith(root + sep)) throw new Error('Outside render directory');
    const body = await readFile(file);
    res.writeHead(200, { 'content-type': type[extname(file)] ?? 'application/octet-stream' });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end();
  }
});
const [flag, ...args] = process.argv.slice(2);
if (flag === '--help') {
  process.stdout.write('node render.mjs [--clip 01|02|03|04|05|teaser] [--sample directory | --poster-only]\n');
  process.exit(0);
}
const argv = [flag, ...args].filter(Boolean);
const option = key => argv[argv.indexOf(key) + 1];
const clipKey = argv.includes('--clip') ? option('--clip') : null;
const samplePath = argv.includes('--sample') ? option('--sample') : null;
const selected = clipKey ? videos.filter(clip => clip.vertical ? clipKey === 'teaser' : clip.id.startsWith(clipKey + '_')) : videos;
if (!selected.length || (argv.includes('--sample') && !samplePath)) throw new Error('Invalid clip selection or sample directory');

async function png(page, clip, frame, poster = false) {
  const data = await page.evaluate(({ id, at, poster }) => {
    window.renderFrame(id, at, { poster });
    return document.querySelector('canvas').toDataURL('image/png').split(',')[1];
  }, { id: clip.id, at: frame, poster });
  return Buffer.from(data, 'base64');
}

async function renderVideo(page, clip, reportedErrors) {
  const temporary = resolve(output, clip.id + '.part.mp4');
  const destination = resolve(output, clip.id + '.mp4');
  const h264 = process.env.SEMINAR_H264 ?? 'libx264';
  const videoEncoding = h264 === 'h264_videotoolbox' ?
    ['-c:v', h264, '-b:v', '5M'] : ['-c:v', h264, '-preset', 'veryfast', '-threads', '4', '-crf', '17'];
  const start = Date.now();
  const encoder = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-f', 'image2pipe', '-framerate', String(fps),
    '-vcodec', 'mjpeg', '-i', 'pipe:0', '-an', ...videoEncoding, '-vf', 'setsar=1', '-pix_fmt', 'yuv420p',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709',
    '-movflags', '+faststart', '-y', temporary], { stdio: ['pipe', 'inherit', 'inherit'] });
  const finished = once(encoder, 'close');
  encoder.stdin.on('error', error => { if (error.code !== 'EPIPE') reportedErrors.push(error.message); });
  try {
    for (let i = 0; i < clip.duration * fps; i += 10) {
      if (reportedErrors.length) throw new Error(reportedErrors.join('\n'));
      if (encoder.exitCode !== null || encoder.stdin.destroyed) throw new Error('FFmpeg exited before the final frame');
      const range = Array.from({ length: Math.min(10, clip.duration * fps - i) }, (_, j) => i + j);
      const frames = await page.evaluate(({ id, range }) => {
        const target = document.querySelector('canvas');
        return range.map(frame => {
          window.renderFrame(id, frame);
          return target.toDataURL('image/jpeg', .92).split(',')[1];
        });
      }, { id: clip.id, range });
      for (const jpeg of frames) {
        if (!encoder.stdin.write(Buffer.from(jpeg, 'base64'))) await once(encoder.stdin, 'drain');
      }
      if (i % 300 === 0) console.log(`${clip.id} ${i / fps}/${clip.duration} seconds`);
    }
    encoder.stdin.end();
    const [code] = await finished;
    if (code !== 0) throw new Error(`FFmpeg exited ${code}`);
    const check = spawnSync('ffprobe', ['-v', 'error', '-select_streams', 'v:0', '-show_entries',
      'stream=width,height,r_frame_rate,nb_frames', '-of', 'json', temporary], { encoding: 'utf8' });
    if (check.status !== 0) throw new Error(check.stderr || 'ffprobe failed');
    const [stream] = JSON.parse(check.stdout).streams;
    if (Number(stream.nb_frames) !== clip.duration * fps || stream.r_frame_rate !== `${fps}/1` ||
        stream.width !== (clip.vertical ? 1080 : 1920) || stream.height !== (clip.vertical ? 1920 : 1080)) {
      throw new Error(`Unexpected stream metadata: ${JSON.stringify(stream)}`);
    }
    await rename(temporary, destination);
    console.log(`Rendered ${clip.id} in ${((Date.now() - start) / 1000).toFixed(1)} s`);
  } catch (error) {
    encoder.stdin.destroy();
    encoder.kill();
    await finished.catch(() => {});
    await rm(temporary, { force: true });
    throw error;
  }
}

await mkdir(output, { recursive: true });
await mkdir(posters, { recursive: true });
server.listen(0, '127.0.0.1');
let browser;
try {
  await once(server, 'listening');
  const args = ['--disable-background-networking', '--enable-unsafe-swiftshader'];
  if (process.env.SEMINAR_ANGLE) args.push('--use-gl=angle', '--use-angle=' + process.env.SEMINAR_ANGLE);
  browser = await chromium.launch({ channel: 'chrome', headless: true, args });
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  page.on('console', msg => { if (msg.type() === 'error') errors.push(msg.text()); });
  await page.goto(`http://127.0.0.1:${server.address().port}/stage.html`);
  await page.waitForFunction(() => Boolean(window.__SEMINAR_READY__));
  await page.evaluate(() => document.fonts.ready);
  if (!clipKey || clipKey === '02') {
    const coverOutput = samplePath || posters;
    await mkdir(coverOutput, { recursive: true });
    const cover = await page.evaluate(() => window.renderCover().split(',')[1]);
    await writeFile(resolve(coverOutput, 'seminar-cover.png'), Buffer.from(cover, 'base64'));
  }
  for (const clip of selected) {
    if (samplePath) {
      await mkdir(samplePath, { recursive: true });
      const at = new Set(clip.shots.flatMap(shot =>
        [0, .25, .5, .75, .95].map(fraction => Math.floor((shot.start + (shot.end - shot.start) * fraction) * fps))));
      for (const shot of clip.shots.slice(1)) {
        const edge = shot.start * fps;
        at.add(edge - 1);
        at.add(edge + 1);
      }
      const seekPoint = Math.floor(clip.shots[0].end * fps / 2);
      const first = await png(page, clip, seekPoint);
      for (const f of at) await writeFile(resolve(samplePath, `${clip.id}-${f}.png`), await png(page, clip, f));
      if (!(await png(page, clip, seekPoint)).equals(first)) throw new Error(`${clip.id} did not render deterministically after a seek`);
      await writeFile(resolve(samplePath, `${clip.id}-poster.png`), await png(page, clip, clip.poster * fps, true));
    } else {
      await writeFile(resolve(posters, clip.id + '.png'), await png(page, clip, clip.poster * fps, true));
      if (!argv.includes('--poster-only')) await renderVideo(page, clip, errors);
    }
  }
  if (errors.length) throw new Error(errors.join('\n'));
} finally {
  await browser?.close();
  server.close();
}
