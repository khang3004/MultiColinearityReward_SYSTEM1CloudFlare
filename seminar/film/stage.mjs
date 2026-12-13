import './colab-run.js';
import { makeWorld } from './world.mjs';
import { fps, videos } from './timeline.mjs';

const response = await fetch('./results.json');
if (!response.ok) throw new Error('Run export_data.R before rendering');
const data = await response.json();
if (data.source !== 'data/real_clef_reward.csv' || data.scaling?.length !== 2) {
  throw new Error('Both sets of real Clef scores are required');
}

const canvas = document.querySelector('#film');
const ctx = canvas.getContext('2d', { alpha: false });
const world = makeWorld();
const run = globalThis.seminarRun;
async function loadImage(file) {
  const asset = new Image();
  asset.src = './' + file;
  await asset.decode();
  return asset;
}
const [grpoFigure, infrastructure, a100, forest, scalingWidth] = await Promise.all(
  ['grpo-figure.png', 'datacenter-team.jpg', 'a100-sxm4.jpg', 'bootstrap.png', 'scaling.png'].map(loadImage));
const graphite = {
  bg: '#08090d', panel: '#08090d', ink: '#f6f8f7', muted: '#c0c9cf',
  quiet: '#a4b1bc', line: '#33454f', cyan: '#82e2eb', gold: '#ffc878', coral: '#f89683',
};
const paper = {
  bg: '#eee8d7', panel: '#eee8d7', ink: '#202521', muted: '#4d5146',
  quiet: '#575745', line: '#afa68e', cyan: '#2249be', gold: '#a14420', coral: '#a24135',
};
let C = graphite;
const Sans = '"Avenir Next","Helvetica Neue",sans-serif';
const Mono = '"IBM Plex Mono",Menlo,monospace';
const clamp = x => Math.min(1, Math.max(0, x));
const smooth = x => (x = clamp(x), x * x * (3 - 2 * x));
const mix = (a, b, t) => a + (b - a) * t;
const dec = (v, n = 2) => Number(v).toFixed(n).replace('-', '−');
const vifs = data.matched.map(row => row.Max_VIF);
const rmax = data.correlation.value;
const small = data.scaling[0];
const large = data.scaling[1];
const toyScores = [[3, 4], [4, 2], [2, 2]];
const toyReward = weights => toyScores.map(([a, b]) => a * weights[0] + b * weights[1]);
const ranking = toyReward([1, 1]);
const lastRanking = toyReward([3, -1]);
const rubrics = ['Correctness', 'Relevance', 'Coherence', 'Depth', 'Clarity', 'Instruction following',
  'Completeness', 'Conciseness', 'Formatting', 'Tone'];
const evidence = new Set(['matched', 'audit', 'intervals', 'stability', 'scale', 'spread', 'variance', 'teaserEvidence']);
const cinematic = new Set(['predictions', 'responses', 'branches', 'halo', 'valley', 'pca', 'judges', 'teaserRubrics']);

function text(label, x, y, size = 32, color = C.ink, { weight = 500, mono = false, align = 'left' } = {}) {
  ctx.font = `${weight} ${size}px ${mono ? Mono : Sans}`;
  ctx.fillStyle = color;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
}

function wrap(label, x, y, maxWidth, lineHeight, size, color = C.ink, options = {}) {
  const words = label.split(' ');
  let remaining = '';
  let row = 0;
  for (const word of words) {
    const trial = remaining ? remaining + ' ' + word : word;
    ctx.font = `${options.weight ?? 500} ${size}px ${options.mono ? Mono : Sans}`;
    if (remaining && ctx.measureText(trial).width > maxWidth) {
      text(remaining, x, y + row++ * lineHeight, size, color, options);
      remaining = word;
    } else remaining = trial;
  }
  if (remaining) text(remaining, x, y + row++ * lineHeight, size, color, options);
  return row;
}

function line(x1, y1, x2, y2, color = C.line, width = 1) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.lineTo(x2, y2);
  ctx.stroke();
}
function dot(x, y, radius = 7, color = C.cyan) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, Math.PI * 2);
  ctx.fill();
}
function border(x, y, w, h, color = C.line, width = 2) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.strokeRect(x, y, w, h);
}
function block(x, y, w, h, color) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}
function arrow(x, y, ex, ey, color = C.cyan, width = 4) {
  line(x, y, ex, ey, color, width);
  const angle = Math.atan2(ey - y, ex - x);
  for (const side of [-.52, .52]) {
    line(ex, ey, ex - 18 * Math.cos(angle + side), ey - 18 * Math.sin(angle + side), color, width);
  }
}
function poly(points, color, width = 3, close = false) {
  ctx.beginPath();
  points.forEach(([x, y], i) => i === 0 ? ctx.moveTo(x, y) : ctx.lineTo(x, y));
  if (close) ctx.closePath();
  ctx.lineWidth = width;
  ctx.strokeStyle = color;
  ctx.stroke();
}
function axis(x1, x2, y, lo, hi, ticks, formatter = v => String(v)) {
  line(x1, y, x2, y, C.quiet, 2);
  for (const tick of ticks) {
    const x = mix(x1, x2, (tick - lo) / (hi - lo));
    line(x, y - 5, x, y + 6, C.quiet, 2);
    text(formatter(tick), x, y + 26, 22, C.muted, { mono: true, align: 'center' });
  }
  return v => mix(x1, x2, (v - lo) / (hi - lo));
}
const graphTitle = label => text(label, 52, 54, 26, C.muted, { weight: 650 });

function equality(p) {
  graphTitle('Two standardized predictor vectors');
  const theta = mix(Math.PI / 2, Math.acos(rmax), smooth((p - .22) / .59));
  const x = 195, y = 438, length = 360;
  const ex = x + length * Math.cos(theta), ey = y - length * Math.sin(theta);
  line(x, y, 897, y, C.line, 2);
  line(x, 90, x, y, C.line, 2);
  arrow(x, y, x + length, y, C.cyan);
  if (p > .12) {
    const rise = smooth((p - .12) * 5);
    arrow(x, y, mix(x, ex, rise), mix(y, ey, rise), C.gold);
    text('x₂', ex + 24, Math.max(107, ey - 12), 28, C.gold, { weight: 700 });
    ctx.beginPath();
    ctx.arc(x, y, 107, -theta, 0);
    ctx.strokeStyle = C.quiet;
    ctx.lineWidth = 2;
    ctx.stroke();
  }
  text('x₁', x + length + 24, y + 24, 28, C.cyan, { weight: 700 });
  text(`θ = ${dec(theta * 180 / Math.PI, 1)}°`, 665, 279, 35, C.ink, { mono: true });
  text(`r = ${dec(Math.cos(theta), 3)}`, 665, 335, 32, C.cyan, { mono: true });
}
function contours(cx, cy, scale, r) {
  const angle = Math.SQRT1_2;
  for (let j = 1; j <= 6; j++) {
    const u = scale * j * .12 / Math.sqrt(1 + r);
    const v = scale * j * .12 / Math.sqrt(1 - r);
    const path = Array.from({ length: 91 }, (_, i) => {
      const t = i * 2 * Math.PI / 90;
      return [cx + angle * (u * Math.cos(t) + v * Math.sin(t)),
        cy - angle * (u * Math.cos(t) - v * Math.sin(t))];
    });
    poly(path, j < 3 ? '#78bfd1' : '#416476', 2, true);
  }
}
function coefficients(p, key) {
  const center = 480, zero = 319;
  const sign = key === 'sign';
  graphTitle(sign ? 'Coefficient space · shared RSS scale' :
    key === 'ridge' ? 'Ridge · circular constraint' : p < .64 ? 'Lasso · diamond-shaped constraint' : 'Elastic Net · combined penalties');
  line(104, zero, 896, zero, C.quiet, 2);
  line(center, 111, center, 507, C.quiet, 2);
  text('β₁', 910, zero, 27, C.muted);
  text('β₂', center + 15, 113, 27, C.muted);
  text('0', center - 13, zero + 24, 21, C.muted, { mono: true, align: 'right' });
  if (sign) {
    contours(center + 42, zero, 178, rmax);
    const drift = mix(-71, 79, smooth((p - .21) / .54));
    const x = center + 42 + drift, y = zero + drift;
    line(160, y, x, y, '#7594a6', 2);
    dot(x, y, 13, drift > 0 ? C.coral : C.gold);
    text(drift > 0 ? 'β₂ < 0' : 'β₂ > 0', 749, 166, 34, drift > 0 ? C.coral : C.gold, { mono: true });
    text('Shallow direction (1, −1)', 53, 545, 25, C.muted);
    return;
  }
  const goal = [654, 285];
  contours(...goal, 160, rmax);
  dot(...goal, 6, C.ink);
  text('OLS', goal[0] + 20, goal[1] - 18, 22, C.ink, { mono: true });
  const elastic = key === 'sparse' && p >= .64;
  const ridge = key === 'ridge';
  const radius = mix(25, 136, smooth(p * 3));
  const boundary = Array.from({ length: 121 }, (_, i) => {
    const t = i * 2 * Math.PI / 120, a = Math.cos(t), b = Math.sin(t);
    const l1 = Math.abs(a) + Math.abs(b);
    const r = ridge ? radius : elastic ? radius * (-l1 + Math.sqrt(l1 * l1 + 8)) / 2 : radius / l1;
    return [center + r * a, zero + r * b];
  });
  poly(boundary, ridge ? C.gold : C.cyan, 4, true);
  // Select the point on the constraint that minimizes the illustrated quadratic.
  const loss = ([x, y]) => {
    const a = x - goal[0], b = goal[1] - y;
    return a * a + 2 * rmax * a * b + b * b;
  };
  const point = boundary.reduce((best, vertex) => loss(vertex) < loss(best) ? vertex : best);
  dot(...point, 10, C.gold);
  text(ridge ? 'β₁² + β₂²' : elastic ? 'a·L₁ + b·L₂²' : '|β₁| + |β₂|', 67, 540, 30, C.muted, { mono: true });
}
function vif(p) {
  graphTitle('Two-predictor example');
  const acc = smooth(p / .41);
  const r = mix(0, rmax, acc);
  text('VIF = 1 / (1 − r²)', 52, 159, 57, C.ink, { weight: 650 });
  text(dec(1 / (1 - r * r)), 52, 325, 145, C.cyan, { mono: true, weight: 700 });
  const px = axis(75, 900, 467, 0, 1, [0, .25, .5, .75, 1], v => dec(v, v % 1 === 0 ? 0 : 2));
  dot(px(r), 467, 11, C.gold);
  text(`r = ${dec(r, 3)}`, Math.min(820, px(r)), 429, 25, C.gold, { mono: true, align: 'center' });
}

function trainingTie(p) {
  graphTitle('Training rows where both rubrics agree');
  const px = axis(155, 883, 473, 0, 4, [0, 1, 2, 3, 4]);
  const py = v => 473 - v * 41;
  for (const value of [0, 2, 4, 6, 8]) {
    line(155, py(value), 883, py(value), C.line, 1);
    text(String(value), 134, py(value), 25, C.muted, { align: 'right', mono: true });
  }
  const current = 4 * smooth((p - .05) / .52);
  line(px(0), py(0), px(current), py(2 * current), C.cyan, 7);
  if (p > .27) {
    const reveal = smooth((p - .27) / .42);
    ctx.save();
    ctx.globalAlpha = reveal;
    ctx.setLineDash([16, 18]);
    line(px(0), py(0), px(current), py(2 * current), C.gold, 3);
    ctx.setLineDash([]);
    text('(1, 1) and (3, −1) overlap', 530, 117, 30, C.ink, { weight: 650, align: 'center' });
    ctx.restore();
  }
  for (const v of [1, 2, 3, 4]) if (v <= current) dot(px(v), py(2 * v), 7, C.ink);
  text('Shared rubric score', 519, 552, 26, C.muted, { align: 'center' });
}

function groupAdvantage(p) {
  graphTitle('Same prompt · standardized within each group');
  const standardize = rewards => {
    const mean = rewards.reduce((sum, reward) => sum + reward, 0) / rewards.length;
    const sd = Math.sqrt(rewards.reduce((sum, value) => sum + (value - mean) ** 2, 0) / rewards.length);
    return rewards.map(value => (value - mean) / sd);
  };
  const oldValues = standardize(ranking);
  const newValues = standardize(lastRanking);
  const px = axis(148, 873, 488, -1.5, 1.5, [-1.5, 0, 1.5]);
  const q = smooth((p - .13) / .43);
  line(px(0), 171, px(0), 484, C.quiet, 2);
  oldValues.forEach((a, i) => {
    const y = 238 + i * 89;
    const current = mix(a, newValues[i], q);
    text(['A', 'B', 'C'][i], 113, y, 31, C.ink, { align: 'right', weight: 700 });
    line(px(0), y, px(current), y, i === 2 ? C.quiet : C.cyan, 6);
    if (q > .04) dot(px(a), y, 7, C.quiet);
    dot(px(current), y, 12, current < 0 ? C.coral : C.gold);
    text(dec(current, 2), px(current), y - 28, 26, C.ink, { mono: true, align: 'center' });
  });
  text('Negative advantage', 270, 553, 25, C.muted, { align: 'center' });
  text('Positive advantage', 755, 553, 25, C.muted, { align: 'center' });
}

// Carry the same three marks through the change in weights and the final ranking.
function pairedLabels(p) {
  graphTitle('Match the closest attributes');
  const humans = ['Correctness', 'Coherence', 'Complexity', 'Verbosity'];
  const proxies = ['Correctness', 'Coherence', 'Depth', 'Conciseness'];
  text('Human auxiliary labels', 67, 123, 29, C.ink, { weight: 650 });
  text('Clef proxies', 656, 123, 29, C.ink, { weight: 650 });
  humans.forEach((label, i) => {
    const q = smooth(p * 2.4 - .3 * i);
    if (q === 0) return;
    const y = 189 + i * 80;
    ctx.save();
    ctx.globalAlpha = q;
    text(label, 67, y, 31, C.gold);
    line(351, y, 348 + 254 * q, y, C.quiet, 2);
    dot(351, y, 4, C.gold);
    dot(602, y, 4, C.cyan);
    text(proxies[i], 656, y, 31, C.cyan);
    ctx.restore();
  });
  text('Target Y: human-rated helpfulness', 66, 535, 26, C.ink, { mono: true });
}
function matched(p) {
  const heat = p < .64;
  graphTitle(heat ? 'Cross-method correlations · human × Clef 9B' : 'Maximum VIF · four matched attributes');
  if (!heat) return matchedVif(smooth((p - .64) / .19));
  const names = ['Correctness', 'Coherence', 'Complexity', 'Verbosity'];
  const col = ['Correctness', 'Coherence', 'Depth', 'Conciseness'];
  const left = 265, top = 147, width = 154, height = 91;
  for (let i = 0; i < 4; i++) {
    text(col[i], left + width * (i + .5), 118, 24, C.cyan, { align: 'center' });
    text(names[i], 229, top + height * (i + .5), 28, C.gold, { align: 'right' });
    for (let j = 0; j < 4; j++) {
      const v = data.matrix[i][j], x = left + width * j, y = top + height * i;
      const q = smooth(p * 6 - (i + j) * .17);
      block(x + 2, y + 2, width - 4, height - 4, v >= 0 ?
        `rgba(100,215,235,${.08 + .61 * Math.abs(v) * q})` : `rgba(248,150,131,${.08 + .61 * Math.abs(v) * q})`);
      if (i === j) border(x + 2, y + 2, width - 4, height - 4, '#adc1ca', 2);
      if (q > .55) text(dec(v, 3), x + width / 2, y + height / 2, 28, C.ink, { align: 'center', mono: true });
    }
  }
  text('Rows: human ratings · columns: Clef proxies', 52, 552, 25, C.muted);
}
function matchedVif(q) {
  const x = axis(227, 914, 487, 0, 8, [0, 2, 4, 6, 8]);
  vifs.forEach((value, i) => {
    const y = 196 + i * 146;
    text(i === 0 ? 'Human' : 'Clef 9B', 53, y, 28, i === 0 ? C.gold : C.cyan, { weight: 650 });
    const end = x(value * q);
    line(x(0), y, end, y, i === 0 ? C.gold : C.cyan, 6);
    dot(end, y, 10, i === 0 ? C.gold : C.cyan);
    if (q > .6) text(dec(value), Math.min(end, 880), y - 43, 42, C.ink, { align: 'center', mono: true });
  });
}
function signAudit(p) {
  graphTitle('OLS coefficient signs vs. marginal correlations');
  text('Rubric', 78, 118, 24, C.muted, { mono: true });
  text('Marginal correlation', 607, 118, 24, C.muted, { align: 'center' });
  text('OLS coefficient', 833, 118, 24, C.muted, { align: 'center' });
  data.sign_audit.forEach((row, i) => {
    if (p * 17 < i) return;
    const y = 160 + 39 * i;
    const ink = row.Sign_Flip ? C.coral : C.ink;
    line(76, y + 19, 929, y + 19);
    text(rubrics[i], 78, y, 24, ink);
    text(row.Marginal_r_with_Y > 0 ? '+' : '−', 607, y, 26, C.muted, { align: 'center', mono: true });
    text(row.estimate > 0 ? '+' : '−', 833, y, 29, ink, { align: 'center', mono: true });
  });
}

function backProjection(p) {
  graphTitle('Regression in component space');
  text('γ_std = Aₗ · αₗ', 52, 154, 55, C.cyan, { weight: 650, mono: true });
  const steps = ['PC coordinates', 'PC weights', 'Rubric weights'];
  steps.forEach((label, i) => {
    const x = 62 + 303 * i, y = 328;
    const q = smooth(p * 3.3 - i * .6);
    ctx.save();
    ctx.globalAlpha = q;
    dot(x + 24, y - 60, 9, i === 2 ? C.gold : C.cyan);
    if (i < 2) arrow(x + 49, y - 60, x + 260, y - 60, C.quiet, 2);
    wrap(label, x, y, 240, 38, 27, C.ink);
    ctx.restore();
  });
  text(`Cross-validation selected ${data.pcs} components on train`, 55, 511, 31, C.ink);
}
function intervals(p) {
  graphTitle('Bootstrap intervals · selected rubrics');
  const terms = ['X4_depth', 'X5_clarity', 'X7_completeness'];
  const labels = ['Depth', 'Clarity', 'Completeness'];
  const mark = axis(256, 920, 518, -1.2, .65, [-1, -.5, 0, .5], v => dec(v, v ? 1 : 0));
  line(mark(0), 138, mark(0), 518, C.muted, 2);
  const keys = ['OLS', 'Ridge', 'Lasso'];
  const colors = [C.quiet, C.cyan, C.gold];
  keys.forEach((key, i) => {
    const x = 54 + i * 192;
    dot(x, 107, 6, colors[i]);
    text(key, x + 17, 106, 23, C.ink, { mono: true });
  });
  terms.forEach((term, i) => {
    const y = 201 + i * 118;
    text(labels[i], 54, y, 26, C.ink);
    keys.forEach((key, j) => {
      const row = data.intervals.find(v => v.Predictor === term && v.Model === key);
      const q = smooth(p * 1.9 - (i * 3 + j) * .09);
      const yy = y - 27 + 27 * j;
      const x0 = mark(row.Boot_Mean);
      const x1 = mix(x0, mark(row.CI_Low), q), x2 = mix(x0, mark(row.CI_High), q);
      if (q <= 0) return;
      line(x1, yy, x2, yy, colors[j], 4);
      line(x1, yy - 5, x1, yy + 5, colors[j], 2);
      line(x2, yy - 5, x2, yy + 5, colors[j], 2);
      dot(x0, yy, 5, colors[j]);
    });
  });
  text('95% percentile intervals · 1,000 resamples', 53, 575, 23, C.muted);
}

function stability(p) {
  graphTitle('Share of opposite-sign estimates');
  const mark = axis(250, 900, 477, 0, 40, [0, 10, 20, 30, 40], n => `${n}%`);
  data.boot.forEach((row, i) => {
    const y = 171 + 112 * i;
    const v = row.Mean_Sign_Flip_Pct;
    const q = smooth(p * 3 - i * .27);
    const color = [C.quiet, C.cyan, C.gold][i];
    const end = mark(v * q);
    text(row.Model, 64, y, 34, color, { weight: 650 });
    line(mark(0), y, end, y, color, 6);
    dot(end, y, 11, color);
    if (q > .6) text(`${dec(v, i === 2 ? 2 : 1)}%`, Math.min(862, end + 25), y - 36,
      33, color, { mono: true, align: 'center' });
  });
  text('Mean over ten rubrics · zeros tallied separately', 53, 559, 23, C.muted);
}
function compareScaling(p, teaser = false) {
  graphTitle(teaser ? 'Max VIF and interval width' : 'Conditioning and uncertainty');
  const rows = teaser ? [
    ['Max VIF · human → Clef 9B', vifs[0], vifs[1], 2],
    ['OLS CI width · 9B → 27B', small.OLS_Mean_CI_Width, large.OLS_Mean_CI_Width, 3],
  ] : [
    ['Condition number κ', small.Condition_Number, large.Condition_Number, 2],
    ['Mean OLS CI width', small.OLS_Mean_CI_Width, large.OLS_Mean_CI_Width, 3],
  ];
  if (!teaser) {
    dot(391, 120, 7, C.cyan); text('9B', 408, 120, 22, C.muted, { mono: true });
    dot(748, 120, 7, C.gold); text('27B', 765, 120, 22, C.muted, { mono: true });
  }
  rows.forEach(([label, a, b, digits], i) => {
    const y = 220 + i * 181;
    text(label, 64, y - 43, 29, C.ink, { weight: 650 });
    if (p > .13 * i) {
      text(dec(a, digits), 396, y + 28, 61, C.cyan, { mono: true, align: 'center' });
      arrow(523, y + 29, 615, y + 29, C.quiet, 3);
    }
    if (p > .13 * i + .12) text(dec(b, digits), 760, y + 28, 61, C.gold, { mono: true, align: 'center' });
    line(60, y + 88, 941, y + 88);
  });
}
function spread(p) {
  graphTitle('Train score distributions · shared bins');
  const bounds = axis(94, 926, 502, 0, 4, [0, 1, 2, 3, 4]);
  const peak = Math.max(...data.histogram.flat()) * 1.13;
  data.histogram.forEach((series, j) => {
    const color = j === 0 ? C.cyan : C.gold;
    const alpha = smooth(p * 2 - j * .35);
    const points = [[bounds(0), 502]];
    series.forEach((v, i) => {
      const y = 502 - (v / peak) * 315 * alpha;
      points.push([bounds(i / 4), y], [bounds((i + 1) / 4), y]);
    });
    points.push([bounds(4), 502]);
    poly(points, color, 4);
    dot(589 + j * 164, 118, 7, color);
    text(j === 0 ? 'Clef 9B' : 'Clef 27B', 607 + j * 164, 118, 23, color, { mono: true });
  });
  text('Mean relative frequency across ten rubrics', 53, 566, 24, C.muted);
}
function variance(p) {
  graphTitle('OLS coefficient variance');
  const headline = 'Var(β̂ⱼ) = σ² · VIFⱼ / Sₓₓ,ⱼ';
  text(headline, 55, 174, 49, C.ink, { mono: true });
  const y = 299;
  const left = 65;
  const summary = [
    ['Residual variance', `${dec(data.sigma2[0], 3)} → ${dec(data.sigma2[1], 3)}`, C.cyan],
    ['Mean Sₓₓ', `× ${dec(data.sxx_ratio, 2)}`, C.gold],
  ];
  summary.forEach(([label, val, color], i) => {
    const x = left + i * 500;
    ctx.save();
    ctx.globalAlpha = smooth(p * 2.6 - i * .55);
    line(x, y - 36, x + 388, y - 36, color, 3);
    text(label, x, y + 10, 27, C.muted);
    text(val, x, y + 83, 47, color, { mono: true });
    ctx.restore();
  });
  text('Same train split · summary across rubrics', 54, 543, 25, C.muted);
}
function questions(p) {
  graphTitle('Four checks before deployment');
  const rows = [
    ['RQ1', 'Check the dummy-variable design'],
    ['RQ2', 'Measure overlap among judge scores'],
    ['RQ3', 'Compare models and resample weights'],
    ['RQ4', 'Repeat the audit at both judge scales'],
  ];
  rows.forEach(([n, label], i) => {
    if (p < .15 * i) return;
    const y = 154 + i * 99;
    line(54, y - 36, 930, y - 36);
    text(n, 67, y, 24, i === 3 ? C.gold : C.cyan, { mono: true });
    text(label, 173, y, 31, C.ink);
    dot(911, y, 5, i === 3 ? C.gold : C.cyan);
  });
}

function photograph(img, rect, p, fullBleed) {
  const [x, y, w, h] = rect;
  const zoom = (fullBleed ? 1.06 : 1) + .07 * smooth(p);
  const scale = Math.max(w / img.width, h / img.height) * zoom;
  const drawnW = img.width * scale;
  const drawnH = img.height * scale;
  const horizontal = fullBleed ? .54 - .06 * smooth(p) : .5;
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  const vertical = fullBleed ? .12 : .48;
  ctx.drawImage(img, x - (drawnW - w) * horizontal, y - (drawnH - h) * vertical, drawnW, drawnH);
  ctx.restore();
}

function proofImage(img, rect, p) {
  const [x, y, w, h] = rect;
  const scale = Math.min((w - 40) / img.width, (h - 30) / img.height);
  const drawnW = img.width * scale, drawnH = img.height * scale;
  const lift = 27 * (1 - smooth(p * 5));
  ctx.drawImage(img, x + (w - drawnW) / 2, y + (h - drawnH) / 2 + lift, drawnW, drawnH);
}

function runProof(p) {
  graphTitle('colab_runner.ipynb · output excerpt');
  const lines = [
    ['9B CHECKPOINT', run.restored + ' rows restored'],
    ['27B INFERENCE', run.completed + ' rows · ' + run.perRow + ' s / row'],
    ['CSV VERIFIED', run.rows + ' × ' + run.columns + ' · ' + run.missing + ' NaNs'],
  ];
  lines.forEach(([label, result], i) => {
    const visibility = i === 0 ? 1 : smooth((p - .04 - i * .13) * 5);
    ctx.save();
    ctx.globalAlpha = visibility;
    const y = 180 + i * 143 + (1 - visibility) * 19;
    line(55, y - 37, 936, y - 37, C.line);
    text(label, 57, y, 24, C.quiet, { mono: true });
    text(result, 57, y + 59, 45, i === 2 ? C.gold : C.cyan, { weight: 660, mono: true });
    ctx.restore();
  });
}

function drawViz(kind, p, rect, vertical, wide) {
  const [x, y, width, height] = rect;
  if (kind === 'field') {
    photograph(infrastructure, [130, y + 12, 1660, height - 16], p, true);
  } else if (kind === 'module') {
    photograph(a100, [x, y + 66, width, height - 132], p, false);
    text('NVIDIA Ampere white paper · Fig. 3 (2020)', x + width / 2, y + height - 27, 24, C.muted,
      { mono: true, align: 'center' });
  } else if (kind === 'paperFigure') {
    proofImage(grpoFigure, rect, p);
    text('DeepSeekMath · Shao et al. (2024) · Fig. 4 (crop)', x + width / 2, y + height + 31, 24, C.muted,
      { mono: true, align: 'center' });
  } else if (cinematic.has(kind)) {
    const r = kind === 'valley' ? mix(.05, rmax, smooth((p - .08) / .37)) : rmax;
    ctx.drawImage(world.capture(kind, width, height, p, { vertical, r, wide }), x, y, width, height);
    const band = ctx.createLinearGradient(0, y + height - 155, 0, y + height);
    band.addColorStop(0, '#08090d00');
    band.addColorStop(1, '#08090df0');
    block(x, y + height - 155, width, 155, band);
    const note = kind === 'valley' ? `RSS surface · r = ${dec(r, 3)}` :
      kind === 'pca' ? (p >= .49 ? 'Illustrative projection onto PC1' : 'Cyan: PC1 · Gold: PC2 · Coral: PC3') :
      kind === 'judges' ? `Same ${(data.train + data.test).toLocaleString("en-US")} responses` :
      kind === 'halo' ? 'Illustration · four Clef scores move together' :
      kind === 'branches' ? 'One input · two rating sources' :
      kind === 'predictions' ? 'Illustrated predictions: 2.93 and 2.96' :
      kind === 'teaserRubrics' ? 'One response · multiple rubric scores' : 'A: (3, 4)     B: (4, 2)     C: (2, 2)';
    text(note, x + width / 2, y + height - 44, vertical ? 24 : 32, C.muted, { align: 'center' });
  } else {
    ctx.save();
    ctx.translate(x, y);
    ctx.scale(width / 1000, height / 600);
    ctx.beginPath(); ctx.rect(0, 0, 1000, 600); ctx.clip();
    block(0, 0, 1000, 600, C.panel);
    const graphs = {
      runProof: () => runProof(p), vectors: () => equality(p), sign: () => coefficients(p, kind), vif: () => vif(p),
      trainingTie: () => trainingTie(p), advantage: () => groupAdvantage(p),
      weight: () => crossover(p),
      labels: () => pairedLabels(p), matched: () => matched(p), audit: () => signAudit(p),
      ridge: () => coefficients(p, kind), sparse: () => coefficients(p, kind),
      back: () => backProjection(p), intervals: () => intervals(p), stability: () => stability(p),
      scale: () => compareScaling(p), teaserEvidence: () => compareScaling(p, true),
      spread: () => spread(p), variance: () => variance(p), questions: () => questions(p),
    };
    graphs[kind]();
    ctx.restore();
  }
  const realPlot = kind === 'intervals' ? forest : kind === 'scale' ? scalingWidth : null;
  if (realPlot && p > .18) {
    const reveal = smooth((p - .18) / .14);
    ctx.save();
    ctx.globalAlpha = reveal;
    block(x, y, width, height, C.bg);
    proofImage(realPlot, rect, reveal);
    ctx.restore();
  }
}

const cobalt = '#2249be';
const rust = '#a14420';
const answerInk = [cobalt, rust];
const Serif = '"Georgia", serif';

function editorialTitle(label, x, y, maxWidth, size) {
  ctx.font = `700 ${size}px ${Serif}`;
  const fitted = Math.min(size, size * maxWidth / ctx.measureText(label).width);
  ctx.font = `700 ${fitted}px ${Serif}`;
  ctx.fillStyle = C.ink;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y);
}

function caseDocuments(p, result, width, height, portrait) {
  const rows = portrait;
  const span = rows ? 812 : 666;
  const cardHeight = rows ? 370 : 530;
  const places = rows ? [[width / 2, 523], [width / 2, 960]] : [[565, 505], [1355, 540]];
  for (const [i, [x, y]] of places.entries()) {
    const q = smooth((p - .06 - i * .045) / .36);
    const accent = answerInk[i];
    ctx.save();
    ctx.translate(x, y + (1 - q) * 44);
    if (!rows) ctx.rotate((i === 0 ? -.065 : .054) * (.55 + .45 * q));
    const left = -span / 2;
    const top = -cardHeight / 2;
    ctx.save();
    ctx.shadowColor = '#16191737';
    ctx.shadowBlur = rows ? 30 : 44;
    ctx.shadowOffsetY = 18;
    block(left, top, span, cardHeight, '#f8f5e9');
    ctx.restore();
    block(left, top, span, 9, accent);
    text(`ANSWER ${['A', 'B'][i]}`, left + 45, top + 56, 26, accent, { mono: true, weight: 700 });
    text('RUBRIC 1', left + 46, top + 110, 21, C.quiet, { mono: true });
    text('RUBRIC 2', left + span * .53, top + 110, 21, C.quiet, { mono: true });
    text(toyScores[i][0], left + 46, top + 160, 58, C.ink, { weight: 700 });
    text(toyScores[i][1], left + span * .53, top + 160, 58, C.ink, { weight: 700 });
    line(left + 46, top + 207, left + span - 46, top + 207, '#b8ad96');
    if (result) {
      const revealed = smooth((p - .12 - i * .12) / .43);
      text('REWARD', left + 46, top + 247, 21, C.quiet, { mono: true });
      text(`${ranking[i]} → ${lastRanking[i]}`, left + 44, top + 308, rows ? 64 : 80, accent, { weight: 730 });
      if (i === 1) {
        ctx.globalAlpha = revealed;
        text('NEW LEADER', left + span - 43, top + cardHeight - 49, rows ? 24 : 28, rust,
          { mono: true, weight: 700, align: 'right' });
      }
    } else {
      const lead = i === 0 ? 'Higher on rubric 2' : 'Higher on rubric 1';
      text(lead, left + 46, top + 274, rows ? 28 : 36, accent, { weight: 650 });
    }
    ctx.restore();
  }
}

function crossover(p) {
  const x1 = 123, x2 = 823, y1 = 83, y2 = 486;
  const x = weight => mix(x1, x2, (weight - 1) / 2);
  const y = reward => mix(y2, y1, (reward - 4) / 6);
  const current = mix(1, 3, smooth((p - .09) / .66));
  const crossing = 4 / 3;
  text('REWARD', x1, 38, 21, C.quiet, { mono: true });
  for (const mark of [4, 6, 8, 10]) {
    line(x1, y(mark), x2, y(mark), '#cec5b2', 1.2);
    text(mark, x1 - 26, y(mark), 21, C.quiet, { align: 'right', mono: true });
  }
  const signals = [w => toyReward([w, 2 - w])[0], w => toyReward([w, 2 - w])[1]];
  const midY = y(signals[0](crossing));
  line(x(crossing), midY, x(crossing), y2, '#918671', 2);
  for (const [index, signal] of signals.entries()) {
    const ys = y(signal(1)), yt = y(signal(current)), ye = y(signal(3));
    ctx.save();
    ctx.globalAlpha = .19;
    line(x1, ys, x2, ye, answerInk[index], 5);
    ctx.restore();
    line(x1, ys, x(current), yt, answerInk[index], 6);
    dot(x(current), yt, 9, answerInk[index]);
    text(`${['A', 'B'][index]} · ${signal(current).toFixed(1)}`,
      x(current) + 21, yt + (index === 0 ? -25 : 24), 30, answerInk[index], { weight: 700 });
  }
  if (current >= crossing) {
    dot(x(crossing), midY, 7, C.ink);
    line(x(crossing), midY - 11, x(crossing), midY - 64, C.quiet, 1.5);
    text('Same reward', x(crossing), midY - 87, 23, C.ink, { weight: 650, align: 'center' });
  }
  text('1', x1, 517, 22, C.quiet, { mono: true, align: 'center' });
  text('3', x2, 517, 22, C.quiet, { mono: true, align: 'center' });
  text('WEIGHT ON RUBRIC 1', (x1 + x2) / 2, 555, 21, C.quiet, { mono: true, align: 'center' });
  text('β₁ + β₂ = 2', 930, 38, 26, C.ink, { mono: true, align: 'right' });
}

function layoutFooter(caption, label, w, h, portrait, poster) {
  const pad = portrait ? 84 : 112;
  const top = portrait ? 1490 : 905;
  line(pad, top, w - pad, top, C.line, 2);
  if (!poster) wrap(caption, pad, top + (portrait ? 64 : 48), w - pad * 2, portrait ? 51 : 37,
    portrait ? 39 : 32, C.ink);
  text(label, pad, h - (portrait ? 103 : 48), portrait ? 23 : 19, C.quiet, { mono: true });
}

function renderFrame(clipId, requestedFrame, { poster = false, width, height } = {}) {
  const clip = videos.find(item => item.id === clipId);
  if (!clip) throw new RangeError('Unknown clip');
  const frame = Math.min(Math.max(Math.floor(requestedFrame), 0), clip.duration * fps - 1);
  const time = frame / fps;
  const shotIndex = clip.shots.findIndex(item => time >= item.start && time < item.end);
  const shot = clip.shots[shotIndex];
  const t = time - shot.start;
  const p = t / (shot.end - shot.start);
  const portrait = clip.vertical;
  const logicalW = portrait ? 1080 : 1920, logicalH = portrait ? 1920 : 1080;
  width ??= logicalW;
  height ??= logicalH;
  if (width * logicalH !== height * logicalW) throw new RangeError('Wrong aspect ratio');
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  ctx.setTransform(width / logicalW, 0, 0, height / logicalH, 0, 0);
  const caseScene = shot.scene === 'caseOpen' || shot.scene === 'rank';
  const dark = cinematic.has(shot.scene) || shot.scene === 'field' || shot.scene === 'module';
  C = dark ? graphite : paper;
  block(0, 0, logicalW, logicalH, C.bg);
  const margin = portrait ? 84 : 112;
  const credits = {
    field: 'Google Data Centers photo gallery · Infrastructure context',
    runProof: 'Project notebook · Colab logs',
    labels: 'HelpSteer2 · Published by NVIDIA · Human annotation via Scale AI',
    module: 'Recorded environment',
    paperFigure: 'Primary source · DeepSeekMath',
  };
  const source = credits[shot.scene] || (evidence.has(shot.scene) ? 'HelpSteer2 · Results from R' :
    shot.scene === 'judges' ? 'Study design' : 'Illustrative example');
  const heading = poster ? clip.title :
    shot.scene === 'sparse' && p >= .64 ? 'Elastic Net blends the penalties' : shot.heading;

  if (caseScene) {
    for (let v = portrait ? 334 : 202; v < (portrait ? 1400 : 871); v += 34) {
      line(margin, v, logicalW - margin, v, '#dcd2bb');
    }
    caseDocuments(p, shot.scene === 'rank', logicalW, logicalH, portrait);
    if (shot.scene === 'rank') {
      text('WEIGHTS (1, 1) → (3, −1)', logicalW - margin, portrait ? 1309 : 855, portrait ? 27 : 24,
        C.muted, { mono: true, align: 'right' });
    }
  } else {
    const stage = portrait
      ? [margin, 448, 912, cinematic.has(shot.scene) ? 762 : 630]
      : shot.scene === 'field' || shot.scene === 'paperFigure' || cinematic.has(shot.scene)
        ? [0, 158, 1920, shot.scene === 'paperFigure' ? 638 : 732]
        : shot.scene === 'module' ? [305, 145, 1310, 723] : [390, 157, 1140, 685];
    drawViz(shot.scene, p, stage, portrait, !portrait && cinematic.has(shot.scene));
  }

  if (!poster) text(clip.title, margin, portrait ? 121 : 55, portrait ? 25 : 24, C.quiet, { mono: true });
  editorialTitle(heading, margin, portrait ? 232 : 119, logicalW - margin * 2, portrait ? 79 : 75);
  layoutFooter(shot.caption, source, logicalW, logicalH, portrait, poster);
  return { width, height, shot: shot.scene };
}

window.renderCover = () => {
  canvas.width = 1280;
  canvas.height = 720;
  ctx.setTransform(1280 / 1920, 0, 0, 720 / 1080, 0, 0);
  C = paper;
  block(0, 0, 1920, 1080, C.bg);
  ctx.translate(-78, -128);
  ctx.scale(1.08, 1.26);
  caseDocuments(1, false, 1920, 1080, false);
  return canvas.toDataURL('image/png');
};
window.renderFrame = renderFrame;
window.__SEMINAR_READY__ = true;
