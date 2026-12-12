import { readFile, writeFile } from 'node:fs/promises';

const notebook = JSON.parse(await readFile(
  new URL('../../python_preprocess/colab_runner.ipynb', import.meta.url), 'utf8'));
const output = notebook.cells.flatMap(cell => (cell.outputs ?? []).flatMap(entry =>
  (Array.isArray(entry.text) ? entry.text.join('') : entry.text ?? '').split(/\r?\n/)));

function extract(pattern) {
  for (const line of output) {
    const match = line.match(pattern);
    if (match) return match.slice(1);
  }
  throw new Error('The saved Colab outputs are missing evidence for ' + pattern);
}

// Publish only the fields shown in the talk. Notebook output can contain machine-local paths.
const [gpu, memory] = extract(/^\[Stage 2: Clef Flagship \(27B\)\] GPU: (NVIDIA A100-SXM4-80GB) \(([\d.]+) GB VRAM\)/);
const [restored] = extract(/^\[Stage 1: Clef-flash \(9B\)\] All (\d+) rows loaded from checkpoint:/);
const [completed, duration, perRow] = extract(/^\[Stage 2: Clef Flagship \(27B\)\] Completed (\d+) rows in ([\d.]+)s \(([\d.]+)s\/row\)\.$/);
const [rows, columns, missing] = extract(/^\[Verified\] [^|]+\| shape=\((\d+), (\d+)\) \| NaNs=(\d+)$/);
if (rows !== restored || rows !== completed) throw new Error('Colab counts disagree');

const evidence = { gpu, memory, restored, completed, duration, perRow, rows, columns, missing };
const tex = Object.entries(evidence).map(([key, value]) =>
  `\\newcommand{\\Run${key[0].toUpperCase() + key.slice(1)}}{${value}}`).join('\n');
await writeFile(new URL('../assets/sources/colab-run.js', import.meta.url),
  `// Selected fields from the saved Colab outputs. Rebuild with film/export-run.mjs.\nglobalThis.seminarRun = ${JSON.stringify(evidence, null, 2)};\n`);
await writeFile(new URL('run-evidence.tex', import.meta.url), tex + '\n');
