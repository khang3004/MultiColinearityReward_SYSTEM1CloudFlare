import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdir, mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { videos } from './timeline.mjs';

const destination = fileURLToPath(new URL('../assets/videos/', import.meta.url));
const cache = fileURLToPath(new URL('../assets/voice/', import.meta.url));
const python = process.env.SEMINAR_TTS_PYTHON ?? 'python3';
const voice = 'Kim Thanh';
const delivery = { temperature: .6, use_ref_codes: false };
const args = process.argv.slice(2);
const prepareOnly = args.includes('--prepare');
const clips = args.filter(arg => arg !== '--prepare');
const selected = videos.filter(clip => !clips.length || clips.includes(clip.vertical ? 'teaser' : clip.id.slice(0, 2)));
if (!selected.length) throw new Error('Select clip 01–05 or teaser');

const ffmpeg = args => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...args]);
const duration = audio => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nokey=1:noprint_wrappers=1', audio], { encoding: 'utf8' }).trim());
const pathFor = text => resolve(cache, createHash('sha256')
  .update(JSON.stringify(['v3turbo', voice, delivery, text])).digest('hex') + '.wav');

await mkdir(cache, { recursive: true });
const missing = new Map();
for (const { shots } of selected) {
  for (const shot of shots) {
    const path = pathFor(shot.voice);
    try { await access(path); } catch { missing.set(path, { path, text: shot.voice }); }
  }
}
if (missing.size) {
  const synthesize = `
import json, os, sys
import numpy as np
from vieneu import Vieneu
job = json.load(sys.stdin)
tts = Vieneu(backend="onnx")
for cue in job["cues"]:
    temporary = cue["path"] + f".{os.getpid()}.part.wav"
    np.random.seed(42)
    tts.save(tts.infer(cue["text"], voice=job["voice"], **job["delivery"]), temporary)
    os.replace(temporary, cue["path"])
`;
  execFileSync(python, ['-c', synthesize], {
    input: JSON.stringify({ voice, delivery, cues: [...missing.values()] }), stdio: ['pipe', 'inherit', 'inherit'],
  });
}

const work = await mkdtemp(resolve(tmpdir(), 'seminar-voice-'));
try {
  for (const clip of selected) {
    const files = [];
    let worstTempo = 1;
    for (const [index, shot] of clip.shots.entries()) {
      const raw = pathFor(shot.voice);
      const trimmed = resolve(work, 'trimmed.wav');
      const segment = resolve(work, `part-${index}.wav`);
      ffmpeg(['-i', raw, '-af', 'silenceremove=start_periods=1:start_duration=0.02:start_threshold=-50dB:start_silence=0.035,areverse,silenceremove=start_periods=1:start_duration=0.07:start_threshold=-48dB:start_silence=0.08,areverse', trimmed]);
      const span = shot.end - shot.start;
      const rawSeconds = duration(trimmed);
      if (!Number.isFinite(rawSeconds) || rawSeconds < .4) throw new Error(`Missing speech for ${clip.id} at ${shot.start} s`);
      const fit = Math.max(1, rawSeconds / (span - .33));
      if (fit > 1.22) throw new Error(`Shorten the narration cue at ${shot.start} s in ${clip.id} (rate ${fit.toFixed(2)})`);
      worstTempo = Math.max(worstTempo, fit);
      ffmpeg(['-i', trimmed, '-af', `atempo=${fit},adelay=120,apad`, '-t', String(span),
        '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', segment]);
      files.push(`file '${segment}'`);
    }

    if (!prepareOnly) {
      const list = resolve(work, 'segments.txt');
      await writeFile(list, files.join('\n') + '\n');
      const movie = resolve(destination, clip.id + '.mp4');
      const temp = resolve(destination, clip.id + '.voice.mp4');
      try {
        ffmpeg(['-i', movie, '-f', 'concat', '-safe', '0', '-i', list,
          '-map', '0:v:0', '-map', '1:a:0', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=8',
          '-ar', '48000', '-ac', '1', '-b:a', '128k', '-c:a', 'aac', '-c:v', 'copy',
          '-metadata:s:a:0', 'language=vie', '-metadata:s:a:0', `title=Vietnamese — ${voice}`,
          '-movflags', '+faststart', '-t', String(clip.duration), temp]);
        await rename(temp, movie);
      } finally {
        await rm(temp, { force: true });
      }
    }
    console.log(`${prepareOnly ? 'Voice ready' : 'Narration'}: ${clip.id} · ${voice} · maximum tempo ${worstTempo.toFixed(2)}`);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
