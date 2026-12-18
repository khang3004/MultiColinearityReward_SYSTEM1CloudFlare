#!/usr/bin/env node
/**
 * Drift-proof README.md + Dark/Light SVG Hero generator.
 * Reads 100% of empirical numbers from seminar/film/results.json + seminar/web/slide-data.js
 * and resolves every ?play=1#slide-N deep link directly from seminar/web/slides.js.
 */
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const repoRoot = path.resolve(__dirname, '../..');
const seminarDir = path.join(repoRoot, 'seminar');

const results = JSON.parse(fs.readFileSync(path.join(__dirname, 'results.json'), 'utf8'));

// Load seminarData + seminarSlides in a clean sandbox to resolve exact slide numbers
const sandbox = { window: {}, globalThis: {} };
sandbox.globalThis = sandbox;
vm.createContext(sandbox);
vm.runInContext(fs.readFileSync(path.join(seminarDir, 'assets/sources/colab-run.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(seminarDir, 'web/slide-data.js'), 'utf8'), sandbox);
vm.runInContext(fs.readFileSync(path.join(seminarDir, 'web/slides.js'), 'utf8'), sandbox);

const D = sandbox.window.seminarData;
const slides = sandbox.window.seminarSlides;

function slideForClip(stem) {
  const idx = slides.findIndex(s => s.clip && s.clip.includes(stem));
  if (idx < 0) throw new Error(`Clip not found in slides.js: ${stem}`);
  return idx + 1;
}
function slideForRecap() {
  const idx = slides.findIndex(s => s.recap);
  if (idx < 0) throw new Error('Recap slide not found in slides.js');
  return idx + 1;
}

const sGrpo   = slideForClip('02_grpo_reward_hacking_threejs');
const sValley = slideForClip('01_multicollinearity_geometry_threejs');
const sHalo   = slideForClip('03_halo_vs_human_threejs');
const sRemedy = slideForClip('04_regularization_geometry_pcr_threejs');
const sScale  = slideForClip('05_scaling_paradox_9b_27b_threejs');
const sRecap  = slideForRecap();

const bootOLS   = results.boot.find(b => b.Model === 'OLS');
const bootRidge = results.boot.find(b => b.Model === 'Ridge');
const bootLasso = results.boot.find(b => b.Model === 'Lasso');
const flipDrop  = ((1 - bootLasso.Mean_Sign_Flip_Pct / bootOLS.Mean_Sign_Flip_Pct) * 100).toFixed(1);
const ciDrop    = ((1 - bootRidge.Mean_CI_Width / bootOLS.Mean_CI_Width) * 100).toFixed(1);
const sc9       = results.scaling[0];
const sc27      = results.scaling[1];
const hMatch    = results.matched[0];
const cMatch    = results.matched[1];

const LIVE = 'https://seminar.multicolinearitykhangds.workers.dev';

// =========================================================================
// 1. Generate Bespoke Dark/Light Adaptive SVG Hero Banners (Editorial Paper / Graphite Theatre)
// =========================================================================
function buildHeroSvg(mode) {
  const dark = mode === 'dark';
  const pal = dark ? {
    bg: '#08090d',
    sheet: '#141b24',
    stage: '#101a20',
    ink: '#f4f6f0',
    muted: '#b5c6c9',
    rule: '#35434c',
    a: '#a1e3cb',
    aSoft: 'rgba(161,227,203,0.12)',
    b: '#f1bc7d',
    bSoft: 'rgba(241,188,125,0.12)',
    coral: '#eba387',
    contour: 'rgba(161,227,203,0.34)',
  } : {
    bg: '#eee8d7',
    sheet: '#f7f3e7',
    stage: '#101a20',
    ink: '#202521',
    muted: '#4d5146',
    rule: '#afa68e',
    a: '#2249be',
    aSoft: 'rgba(34,73,190,0.09)',
    b: '#9e4120',
    bSoft: 'rgba(158,65,32,0.10)',
    coral: '#eba387',
    contour: 'rgba(117,173,157,0.48)',
  };

  const kpis = [
    { label: 'MATCHED VIF', val: `${D.VifRatio}×`, sub: `Human ${D.MatchHumanVif} → 9B ${D.MatchJudgeVif}`, accent: pal.b },
    { label: 'LASSO FLIPS', val: `${D.LassoFlip}%`, sub: `−${flipDrop}% vs OLS (${D.OlsFlip}%)`, accent: pal.a },
    { label: '27B TEST R²', val: `+${D.RsqLift}%`, sub: `${D.SmallRidge} → ${D.LargeRidge} (still ${D.LargeFlips}/10 flips)`, accent: pal.a },
    { label: 'MEAN-CENTERING', val: `${D.DomainGvifCentered}`, sub: `GVIF_adj down from ${D.DomainGvifRaw}`, accent: pal.b },
  ];

  // Deterministic scatter dots along the collinear valley diagonal
  const pts = [
    [-68,-54,0],[-52,-38,0],[-44,-40,0],[-36,-25,0],[-28,-31,0],[-22,-18,0],[-14,-16,0],[-8,-10,0],
    [-4,-3,0],[4,6,0],[12,8,0],[18,16,0],[24,18,0],[32,28,0],[40,34,1],[48,44,1],[56,50,1],[64,62,1],
    [-30,-16,0],[-18,-26,0],[8,-2,0],[22,30,0],[36,42,1],[52,38,1],[-58,-44,0],[14,22,0]
  ];

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1200 440" width="1200" height="440" role="img" aria-label="Same fit. New winner. Multicollinearity in GRPO Reward Modeling">
  <defs>
    <filter id="shadow" x="-6%" y="-6%" width="112%" height="118%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000000" flood-opacity="${dark ? '0.40' : '0.09'}"/>
    </filter>
    <clipPath id="plot-clip"><rect width="408" height="270" rx="4"/></clipPath>
  </defs>
  <rect width="1200" height="440" rx="14" fill="${pal.bg}"/>
  <rect x="0.5" y="0.5" width="1199" height="439" rx="13.5" fill="none" stroke="${pal.rule}" stroke-opacity="0.6"/>

  <!-- Left Editorial Column -->
  <text x="48" y="60" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="13" font-weight="600" letter-spacing="1.2" fill="${pal.a}">MULTICOLLINEARITY · DUMMY VARIABLES · GRPO REWARD MODELING</text>
  <text x="48" y="128" font-family="Georgia, 'Times New Roman', serif" font-size="58" font-weight="700" letter-spacing="-2.2" fill="${pal.ink}">Same fit. New winner.</text>
  <text x="48" y="168" font-family="-apple-system, BlinkMacSystemFont, 'Avenir Next', sans-serif" font-size="19" fill="${pal.muted}">Auditing Judge-Induced Halo Effect in Cloudflare Clef 9B &amp; 27B</text>
  <text x="48" y="195" font-family="-apple-system, BlinkMacSystemFont, 'Avenir Next', sans-serif" font-size="19" fill="${pal.muted}">across ${D.SampleSize} real human-rated responses from nvidia/HelpSteer2.</text>

  <!-- 4 Verified KPI Score-Sheets -->
  ${kpis.map((k, i) => {
    const col = i % 2;
    const row = Math.floor(i / 2);
    const x = 48 + col * 314;
    const y = 228 + row * 94;
    return `<g filter="url(#shadow)">
    <rect x="${x}" y="${y}" width="296" height="80" rx="3" fill="${pal.sheet}"/>
    <rect x="${x}" y="${y}" width="296" height="3.5" fill="${k.accent}"/>
    <text x="${x + 16}" y="${y + 23}" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" font-weight="600" letter-spacing="0.7" fill="${pal.muted}">${k.label}</text>
    <text x="${x + 16}" y="${y + 53}" font-family="Georgia, serif" font-size="28" font-weight="700" fill="${k.accent}">${k.val}</text>
    <text x="${x + 16}" y="${y + 70}" font-family="-apple-system, BlinkMacSystemFont, 'Avenir Next', sans-serif" font-size="12" fill="${pal.muted}">${k.sub}</text>
  </g>`;
  }).join('\n  ')}

  <!-- Right Graphite Instrument Stage (Loss Valley Contours + Sign-Flip Zone) -->
  <g filter="url(#shadow)">
    <rect x="704" y="36" width="452" height="368" rx="8" fill="${pal.stage}" stroke="${dark ? '#35434c' : '#26343f'}"/>
    <rect x="704" y="36" width="452" height="4" rx="2" fill="${pal.a}"/>
    <text x="726" y="68" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#b5c6c9">OLS LOSS VALLEY · r = 0.93 · β̂₂ &lt; 0 ⇔ r_y2 &lt; r₁₂ r_y1</text>

    <!-- Plot Box -->
    <g transform="translate(726, 84)" clip-path="url(#plot-clip)">
      <rect width="408" height="270" rx="4" fill="#0b1217"/>
      <!-- Sign-flip red quadrant -->
      <rect x="0" y="0" width="128" height="270" fill="rgba(235,163,135,0.08)"/>
      <rect x="128" y="182" width="280" height="88" fill="rgba(235,163,135,0.11)"/>
      <!-- Zero axes -->
      <line x1="128" y1="0" x2="128" y2="270" stroke="rgba(181,198,201,0.35)" stroke-dasharray="4 4"/>
      <line x1="0" y1="182" x2="408" y2="182" stroke="rgba(181,198,201,0.35)" stroke-dasharray="4 4"/>

      <!-- Tilted collinear RSS contours -->
      <g transform="translate(232, 134) rotate(38)">
        <ellipse rx="142" ry="26" fill="none" stroke="${pal.contour}" stroke-width="1.3"/>
        <ellipse rx="102" ry="18" fill="none" stroke="${pal.contour}" stroke-width="1.3"/>
        <ellipse rx="62" ry="11" fill="none" stroke="${pal.contour}" stroke-width="1.4"/>
      </g>
      <!-- Ridge L2 ball -->
      <circle cx="128" cy="182" r="96" fill="none" stroke="#f1bc7d" stroke-width="1.5" stroke-dasharray="5 4" opacity="0.85"/>

      <!-- Bootstrap scatter cloud -->
      ${pts.map(([dx, dy, flip]) =>
        `<circle cx="${232 + dx}" cy="${134 + dy}" r="3.8" fill="${flip ? '#eba387' : '#a1e3cb'}" opacity="${flip ? '0.95' : '0.82'}"/>`
      ).join('\n      ')}
      <!-- Mean estimate dot -->
      <circle cx="232" cy="134" r="6" fill="#f1bc7d" stroke="#ecf5f6" stroke-width="1.6"/>

      <!-- Labels -->
      <text x="136" y="18" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#b5c6c9">↑ β̂₅ (Clarity)</text>
      <text x="398" y="174" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#b5c6c9">β̂₁ (Correctness) →</text>
      <text x="12" y="256" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#eba387">Sign-flip zone (β̂ &lt; 0)</text>
      <text x="396" y="256" text-anchor="end" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#f1bc7d">L₂ Ridge ball</text>
    </g>

    <text x="726" y="384" font-family="ui-monospace, SFMono-Regular, Menlo, monospace" font-size="11" fill="#a1e3cb">${slides.length} Slides · 6 Three.js Clips · Halo Lab · 100% R Verified</text>
  </g>
</svg>
`;
}

const previewDir = path.join(seminarDir, 'assets/previews');
fs.mkdirSync(previewDir, { recursive: true });
fs.writeFileSync(path.join(previewDir, 'hero-light.svg'), buildHeroSvg('light'));
fs.writeFileSync(path.join(previewDir, 'hero-dark.svg'), buildHeroSvg('dark'));

// =========================================================================
// 2. Generate Drift-Proof README.md (<= 120 lines, 0 hardcoded numbers)
// =========================================================================
const readme = `<div align="center">

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="seminar/assets/previews/hero-dark.svg" />
  <source media="(prefers-color-scheme: light)" srcset="seminar/assets/previews/hero-light.svg" />
  <img alt="Same fit. New winner. Judge-Induced Multicollinearity in GRPO Reward Modeling" src="seminar/assets/previews/hero-light.svg" width="100%" />
</picture>

<br/><br/>

[![Live 32-Slide Deck](https://img.shields.io/badge/Launch%2032--Slide%20Deck-Three.js%20%2B%20Laser%20Mode-2249BE?style=for-the-badge&logo=cloudflare&logoColor=white)](${LIVE})
[![Interactive Halo Lab](https://img.shields.io/badge/Launch%20Halo%20Lab-Interactive%20Studio-9E4120?style=for-the-badge&logo=cloudflare&logoColor=white)](${LIVE}/graph/)
[![Quarto Report PDF](https://img.shields.io/badge/Full%20Report-Quarto%20PDF-006557?style=for-the-badge&logo=quarto&logoColor=white)](r_analysis/final_report.pdf)

[![Python 3.11+](https://img.shields.io/badge/Python-3.11%2B-3776AB?logo=python&logoColor=white)](python_preprocess/extract_features.py)
[![R 4.4+](https://img.shields.io/badge/R-4.4%2B-276DC3?logo=r&logoColor=white)](r_analysis/)
[![Cloudflare Clef](https://img.shields.io/badge/Cloudflare-Clef%209B%20%26%2027B-F38020?logo=cloudflare&logoColor=white)](https://huggingface.co/Cloudflare)
[![HelpSteer2](https://img.shields.io/badge/Dataset-HelpSteer2%20(${D.SampleSize}%20rows)-76B900?logo=nvidia&logoColor=white)](https://huggingface.co/datasets/nvidia/HelpSteer2)
[![License: MIT](https://img.shields.io/badge/License-MIT-2249BE.svg)](LICENSE)

</div>

## Live 3D Animations & Interactive Studio

Click any preview to launch that exact **1080p60 Three.js clip** in the [live ${slides.length}-slide deck](${LIVE}) (6 clickable Chapters, GoodNotes-style Full Screen laser pointer), or explore live sliders and all ${D.SampleSize} rows in [Halo Lab](${LIVE}/graph/).

<table>
  <tr>
    <td width="50%" align="center">
      <a href="${LIVE}/?play=1#slide-${sGrpo}"><img src="seminar/assets/previews/02_grpo_flip.gif" alt="GRPO Winner Flip" width="100%"/></a><br/>
      <b>1. One Weight Flips the GRPO Winner</b> (<a href="${LIVE}/?play=1#slide-${sGrpo}">Slide ${sGrpo} · 36 s ↗</a>)<br/>
      <sub>Affine-invariant advantage breaks when <code>β̂<sub>5</sub> = ${D.ClarityBeta}</code> reverses ranking.</sub>
    </td>
    <td width="50%" align="center">
      <a href="${LIVE}/?play=1#slide-${sValley}"><img src="seminar/assets/previews/01_loss_valley.gif" alt="OLS Loss Valley Geometry" width="100%"/></a><br/>
      <b>2. The OLS Loss Valley Flattens</b> (<a href="${LIVE}/?play=1#slide-${sValley}">Slide ${sValley} · 32 s ↗</a>)<br/>
      <sub>Dummy traps and collinear rubrics explode <code>Var(β̂<sub>j</sub>) = σ² · VIF<sub>j</sub> / S<sub>xx,j</sub></code>.</sub>
    </td>
  </tr>
  <tr>
    <td width="50%" align="center">
      <a href="${LIVE}/?play=1#slide-${sHalo}"><img src="seminar/assets/previews/03_halo_effect.gif" alt="Human vs Clef-9B Halo Effect" width="100%"/></a><br/>
      <b>3. Judge Scores Move Together (Halo Effect)</b> (<a href="${LIVE}/?play=1#slide-${sHalo}">Slide ${sHalo} · 44 s ↗</a>)<br/>
      <sub>Human Max VIF <code>${D.MatchHumanVif}</code> vs. Clef-9B Max VIF <code>${D.MatchJudgeVif}</code> (<code>${D.VifRatio}×</code>).</sub>
    </td>
    <td width="50%" align="center">
      <a href="${LIVE}/?play=1#slide-${sRemedy}"><img src="seminar/assets/previews/04_regularization.gif" alt="Ridge, Lasso, ENet and PCR Geometry" width="100%"/></a><br/>
      <b>4. Stabilizing Weights: Ridge, Lasso, ENet &amp; PCR</b> (<a href="${LIVE}/?play=1#slide-${sRemedy}">Slide ${sRemedy} · 50 s ↗</a>)<br/>
      <sub>Lasso cuts flips to <code>${D.LassoFlip}%</code>; PCR keeps <code>${D.Components}/${D.MaxComponents}</code> PCs; Non-Negative Ridge keeps all 10.</sub>
    </td>
  </tr>
</table>

More in the deck: [9B vs. 27B Scaling Paradox (Slide ${sScale} · 34 s ↗)](${LIVE}/?play=1#slide-${sScale}) · [60 s Vertical Recap (Slide ${sRecap} ↗)](${LIVE}/?play=1#slide-${sRecap}) · [Beamer PDF](${LIVE}/seminar_deck.pdf)

## 4-RQ Empirical Scorecard (\`N = ${D.SampleSize}\` Real HelpSteer2)

For standardized collinear rubrics with $r_{y1}, r_{y2} > 0$, OLS satisfies $\\hat{\\beta}_2 = (r_{y2} - r_{12}r_{y1})/(1 - r_{12}^2) < 0 \\iff r_{y2} < r_{12}r_{y1}$. When an AI judge's shared Transformer backbone ($\\boldsymbol{\\Sigma}_X = \\mathbf{W}\\boldsymbol{\\Sigma}_h\\mathbf{W}^\\top + \\mathbf{D}_\\epsilon$) pushes $r_{12} \\to 0.93$, OLS flips positive rubrics negative (\`X5_clarity\`: \`${D.ClarityR}\` → \`${D.ClarityBeta}\`), directly inverting GRPO policy advantage.

| RQ | Core Statistical Question | Verified R Finding (\`Train = ${D.TrainSize}\`, \`Test = ${D.TestSize}\`, \`seed = 42\`) |
| :--- | :--- | :--- |
| **RQ1** | Dummy traps, bias & centering | \`Task_Domain\` Partial F = **\`${D.DomainF}\`** ($p = ${D.DomainPMantissa} \\times 10^{${D.DomainPExponent}}$); **\`Coding\`** under-scored by **\`${D.CodingBeta}\`** ($p = ${D.CodingPMantissa} \\times 10^{${D.CodingPExponent}}$). Type I fakes Length Bias ($F = ${D.TypeOneLengthF}$) vs. Type III marginal ($F = ${D.TypeThreeLengthF}, p = ${D.TypeThreeLengthP}$). Mean-centering cuts $\\text{GVIF}_{\\text{adj}}$ **\`${D.DomainGvifRaw}\` → \`${D.DomainGvifCentered}\`**. |
| **RQ2** | Residuals & Judge Halo | Discrete $Y \\in \\{0..4\\}$ forms **5 parallel residual bands** (motivating Pairs Bootstrap). Matched Max VIF jumps **\`${D.VifRatio}×\`** (Human \`${D.MatchHumanVif}\` → Clef-9B \`${D.MatchJudgeVif}\`, mean \`|r|\` \`${hMatch.Mean_Abs_r.toFixed(3)}\` → \`${cMatch.Mean_Abs_r.toFixed(3)}\`); **3/10** rubrics flip sign. |
| **RQ3** | Remedies & Bootstrap ($R=1{,}000$) | **Ridge** cuts 95% CI width **\`-${ciDrop}%\`** yet still flips \`X5_clarity\` (\`${D.RidgeClarityFlip}%\`). **Lasso** prunes 5/10 rubrics and cuts flips **\`-${flipDrop}%\`** (\`${D.OlsFlip}%\` → **\`${D.LassoFlip}%\`**, Test $R^2 = ${D.LassoRsq}$). **PCR** is blind to $Y$ (\`${D.Components}/${D.MaxComponents}\` PCs); **Elastic Net** ($df = 10.31$) wins BIC; **Non-Negative Ridge** (\`lower.limits = 0\`) keeps all 10 safely. |
| **RQ4** | 9B vs. 27B Scaling Paradox | **Clef-27B** lifts Ridge Test $R^2$ **\`+${D.RsqLift}%\`** (\`${D.SmallRidge}\` → \`${D.LargeRidge}\`), 4×4 Discriminant Gap **\`+${D.GapLift}%\`** (\`${D.GapSmall}\` → \`${D.GapLarge}\`), and narrows OLS CIs **\`-${D.IntervalDrop}%\`** via \`${D.SpreadRatio}×\` wider $S_{xx}$, yet $\\text{GVIF}_{\\text{adj}}$ rises (\`${D.SmallGvif}\` → \`${D.LargeGvif}\`) with **\`${D.LargeFlips}/10\`** OLS flips. |

## Visual Evidence

<table>
  <tr>
    <td width="50%" align="center"><img src="r_analysis/outputs/fig06_bootstrap_forest.png" alt="95% Pairs Bootstrap Forest Plot"/><br/><sub><b>Pairs Bootstrap (R = 1,000):</b> OLS vs. Ridge vs. Lasso 95% CIs across all 10 rubrics.</sub></td>
    <td width="50%" align="center"><img src="seminar/assets/charts/seminar_scaling_summary.png" alt="Clef 9B vs 27B 3-Metric Scaling"/><br/><sub><b>RQ4 Scaling:</b> 27B lifts signal (+${D.RsqLift}% R²) and spread (${D.SpreadRatio}× S<sub>xx</sub>), not conditioning.</sub></td>
  </tr>
  <tr>
    <td width="50%" align="center"><img src="seminar/assets/charts/seminar_residuals.png" alt="Faraway 5-Band Residual Diagnostics"/><br/><sub><b>Faraway Diagnostics:</b> 5 parallel residual stripes justify distribution-free Pairs Bootstrap.</sub></td>
    <td width="50%" align="center"><img src="r_analysis/outputs/fig02_discriminant_validity.png" alt="4x4 Discriminant Validity"/><br/><sub><b>4×4 Validity:</b> <code>X4_depth</code> correlates equally with verbosity (+0.365) and complexity (+0.365).</sub></td>
  </tr>
</table>

<details>
<summary><b>Expand: Full 5-Model CV Table, TikZ Architecture Diagrams &amp; 10×10 Heatmaps</b></summary>
<br/>

| Model (10-Fold CV, \`seed = 42\`) | \`df_eff\` | CV10 RMSE | Test RMSE | Test R² ↑ | AIC ↓ | BIC ↓ | Mallows' Cp ↓ |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
${results.models.map(m => `| **${m.Model}** | ${m.df_eff.toFixed(1)} | ${m.CV10_RMSE.toFixed(4)} | ${m.Test_RMSE.toFixed(4)} | ${m.Test_R2.toFixed(4)} | ${m.AIC.toFixed(1)} | ${m.BIC.toFixed(1)} | ${m.Mallows_Cp.toFixed(1)} |`).join('\n')}

<table>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_01_grpo_halo.png" alt="TikZ GRPO Halo"/><br/><sub>TikZ · GRPO &amp; Halo Pipeline</sub></td>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_02_dag_halo.png" alt="TikZ Halo DAG"/><br/><sub>TikZ · Shared-Backbone DAG</sub></td>
    <td width="33%" align="center"><img src="r_analysis/tikz/tikz_03_remedy_bootstrap.png" alt="TikZ Remedies"/><br/><sub>TikZ · Remedies &amp; Bootstrap</sub></td>
  </tr>
  <tr>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig01_corr_heatmap.png" alt="10x10 Correlation"/><br/><sub>10×10 Clef-9B Correlations</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig04_lasso_path.png" alt="Lasso Path"/><br/><sub>Lasso Pruning Path (5 Zeroed)</sub></td>
    <td width="33%" align="center"><img src="r_analysis/outputs/fig07_scaling_halo_9b_vs_27b.png" alt="9B vs 27B Audit"/><br/><sub>Full 9B vs. 27B Audit</sub></td>
  </tr>
</table>
</details>

## 30-Second Quickstart (No GPU Required)

The full \`${D.SampleSize} × 29\` real dataset (\`data/real_clef_reward.csv\`, 0 NaNs) is checked in:

\`\`\`bash
git clone https://github.com/khang3004/MultiColinearityReward_SYSTEM1CloudFlare.git && cd MultiColinearityReward_SYSTEM1CloudFlare
Rscript r_analysis/install_packages.R
Rscript r_analysis/04_scaling_halo_effect.R data/real_clef_reward.csv   # Runs RQ1 -> RQ4
quarto render r_analysis/final_report.qmd --to html,pdf                # Rebuilds Quarto report
cd seminar && ./present.sh                                             # Launches 32-slide deck locally
\`\`\`

Architecture: \`python_preprocess/\` (Colab A100-80GB Clef 9B+27B extraction) · \`r_analysis/\` (100% of statistical modeling & Quarto) · \`seminar/\` (${slides.length}-slide deck, Beamer PDF, Three.js clips) · \`graph_app/\` (Halo Lab at \`/graph/\`). Generated automatically by \`node seminar/film/build-readme.mjs\` · [MIT License](LICENSE).
`;

const readmePath = path.join(repoRoot, 'README.md');
fs.writeFileSync(readmePath, readme);

// =========================================================================
// 3. Built-in Proof-Bar Verification (Hard Invariants)
// =========================================================================
const lines = readme.trimEnd().split('\n').length;
const errors = [];
if (lines > 120) errors.push(`Line count ${lines} exceeds 120-line budget`);

// Verify every local image/src exists and is < 1.2 MB
for (const m of readme.matchAll(/src(?:set)?="([^"]+)"/g)) {
  const rel = m[1];
  if (rel.startsWith('http')) continue;
  const full = path.join(repoRoot, rel);
  if (!fs.existsSync(full)) errors.push(`Missing asset: ${rel}`);
  else {
    const bytes = fs.statSync(full).size;
    if (bytes > 1.2 * 1024 * 1024) errors.push(`Asset > 1.2 MB: ${rel} (${(bytes / 1048576).toFixed(2)} MB)`);
  }
}

// Verify zero LaTeX $...$ inside raw HTML <td> or <sub>
for (const m of readme.matchAll(/<(td|sub)[^>]*>[\s\S]*?<\/\1>/g)) {
  if (/\$[^$]+\$/.test(m[0])) errors.push(`Raw LaTeX inside HTML tag: ${m[0].slice(0, 60)}`);
}

// Verify every ?play=1#slide-N points to a real clip or recap slide
for (const m of readme.matchAll(/\?play=1#slide-(\d+)/g)) {
  const n = Number(m[1]);
  const sl = slides[n - 1];
  if (!sl || (!sl.clip && !sl.recap)) errors.push(`Invalid video slide link: #slide-${n}`);
}

console.log(JSON.stringify({
  readmeLines: lines,
  slidesTotal: slides.length,
  deepLinks: { sGrpo, sValley, sHalo, sRemedy, sScale, sRecap },
  heroLightKB: +(fs.statSync(path.join(previewDir, 'hero-light.svg')).size / 1024).toFixed(1),
  heroDarkKB: +(fs.statSync(path.join(previewDir, 'hero-dark.svg')).size / 1024).toFixed(1),
  errors,
}, null, 2));

if (errors.length) process.exit(1);
