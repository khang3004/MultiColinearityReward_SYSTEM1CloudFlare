import { execFileSync } from 'node:child_process';
import { mkdtemp, rename, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { videos } from './timeline.mjs';

const destination = fileURLToPath(new URL('../assets/videos/', import.meta.url));
const voice = process.env.SEMINAR_VOICE ?? 'Samantha';
const clips = process.argv.slice(2);
const selected = videos.filter(clip => !clips.length ||
  clips.includes(clip.vertical ? 'teaser' : clip.id.slice(0, 2)));
if (!selected.length) throw new Error('Select clip 01–05 or teaser');
const work = await mkdtemp(resolve(tmpdir(), 'seminar-voice-'));
const ffmpeg = args => execFileSync('ffmpeg', ['-hide_banner', '-nostdin', '-loglevel', 'error', '-y', ...args]);
const seconds = audio => Number(execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration',
  '-of', 'default=nokey=1:noprint_wrappers=1', audio], { encoding: 'utf8' }).trim());

try {
  for (const clip of selected) {
    const files = [];
    let worstTempo = 1;
    for (const [index, shot] of clip.shots.entries()) {
      const raw = resolve(work, `input-${index}.aiff`);
      const segment = resolve(work, `part-${index}.wav`);
      execFileSync('say', ['-v', voice, '-r', '194', '-o', raw, shot.voice], { stdio: 'inherit' });
      const span = shot.end - shot.start;
      const rawSeconds = seconds(raw);
      if (!Number.isFinite(rawSeconds) || rawSeconds < .4) throw new Error(`Missing speech for ${clip.id} at ${shot.start} s`);
      const fit = Math.max(1, rawSeconds / (span - .44));
      if (fit > 1.24) throw new Error(`Shorten the narration cue at ${shot.start} s in ${clip.id} (rate ${fit.toFixed(2)})`);
      worstTempo = Math.max(worstTempo, fit);
      ffmpeg(['-i', raw, '-af', `atempo=${fit},adelay=180,apad`, '-t', String(span),
        '-ar', '48000', '-ac', '1', '-c:a', 'pcm_s16le', segment]);
      files.push(`file '${segment}'`);
    }

    const list = resolve(work, 'segments.txt');
    await writeFile(list, files.join('\n') + '\n');
    const movie = resolve(destination, clip.id + '.mp4');
    const temp = resolve(destination, clip.id + '.voice.mp4');
    try {
      ffmpeg(['-i', movie, '-f', 'concat', '-safe', '0', '-i', list,
        '-map', '0:v:0', '-map', '1:a:0', '-af', 'loudnorm=I=-16:TP=-1.5:LRA=8',
        '-ar', '48000', '-ac', '1', '-b:a', '112k', '-c:a', 'aac', '-c:v', 'copy',
        '-metadata:s:a:0', 'language=eng', '-movflags', '+faststart', '-t', String(clip.duration), temp]);
      await rename(temp, movie);
    } finally {
      await rm(temp, { force: true });
    }
    console.log(`Narration: ${clip.id} · ${clip.duration}s · maximum tempo ${worstTempo.toFixed(2)}`);
  }
} finally {
  await rm(work, { recursive: true, force: true });
}
