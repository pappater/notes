import { Download, RotateCcw, Shuffle } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost } from '../types/blog.ts';

interface InkControls {
  intensity: number; // 0.35 - 1.0
  density: number; // 1 - 10
  grit: number; // 0 - 10
  hatch: number; // 0 - 10
  chaos: number; // 0 - 10
  strokeWeight: number; // 1 - 5
  paper: '#FFFFFF' | '#F7F3EB' | '#C4F800';
}

const DEFAULT_CONTROLS: InkControls = {
  intensity: 0.92,
  density: 7,
  grit: 5,
  hatch: 6,
  chaos: 5,
  strokeWeight: 2.6,
  paper: '#FFFFFF',
};

const SAMPLE_PASTE = `# Monsoon at Poondi Lake

30 rupees for Sambar Sadham at the small corner shop near Vel Talkies.
The cinema wall was painted loud yellow beneath an arch, while rain clouds drifted over Poondi like a half-remembered film reel.

We drove 120 KMPH along the highway with wet wind hitting our visors, stopping only when an orange moon hung low over the asphalt. Nothing is truly lost—everything stays in transit.`;

const STOPWORDS = new Set([
  'about', 'above', 'after', 'again', 'against', 'almost', 'alone', 'along', 'already',
  'also', 'although', 'always', 'among', 'another', 'around', 'because', 'before',
  'being', 'below', 'between', 'could', 'doing', 'during', 'every', 'first', 'found',
  'from', 'further', 'having', 'hence', 'herself', 'himself', 'however', 'inside',
  'into', 'itself', 'just', 'later', 'least', 'little', 'might', 'more', 'most',
  'never', 'nothing', 'other', 'others', 'outside', 'over', 'really', 'right',
  'should', 'since', 'some', 'someone', 'something', 'still', 'such', 'than', 'that',
  'their', 'them', 'then', 'there', 'these', 'they', 'thing', 'things', 'think',
  'this', 'those', 'though', 'through', 'today', 'under', 'until', 'very', 'water',
  'what', 'when', 'where', 'which', 'while', 'with', 'within', 'without', 'would',
  'your', 'yours', 'myself', 'itself', 'only', 'even', 'back', 'even', 'been',
]);

function hashText(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

type DrawnMotif =
  | 'figure'
  | 'cat'
  | 'pigeon'
  | 'snail'
  | 'cinema'
  | 'code'
  | 'moths'
  | 'arch'
  | 'bike'
  | 'skull';

interface AnalyzedNotes {
  headline: string;
  keywords: string[];
  crossedWords: string[];
  tamilTokens: string[];
  numbers: string[];
  fragment: string;
  primaryMotif: DrawnMotif;
  secondaryMotifs: DrawnMotif[];
  wordCount: number;
}

function analyzeBlogText(raw: string): AnalyzedNotes {
  const cleaned = raw
    .replace(/^---[\s\S]*?---\s*/m, '')
    .replace(/```[\s\S]*?```/g, ' CODE ')
    .replace(/\[([^\]]+)\]\([^)]+\)/g, '$1')
    .replace(/[*_`>#]/g, ' ')
    .trim();

  const lines = raw
    .replace(/^---[\s\S]*?---\s*/m, '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#*\-\s>]+/, '').trim())
    .filter(Boolean);

  const rawTitle = (lines[0] || 'IN TRANSIT').slice(0, 32).toUpperCase();
  const headline = rawTitle.length > 22 ? rawTitle.split(/\s+/).slice(0, 3).join(' ') : rawTitle;

  const tamilMatches = Array.from(new Set(cleaned.match(/[\u0B80-\u0BFF]+/g) || [])).slice(0, 4);
  const numberMatches = Array.from(
    new Set((cleaned.match(/\b\d+(?:\/\d+)?(?:\s*(?:KMPH|MIN|%|RS|WDS))?\b/gi) || []).map((n) => n.toUpperCase()))
  ).slice(0, 4);

  const tokens = (cleaned.match(/[A-Za-z][A-Za-z'-]{2,}/g) || []).map((w) => w.toUpperCase());
  const freq = new Map<string, number>();
  for (const w of tokens) {
    if (STOPWORDS.has(w.toLowerCase())) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }

  const ranked = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);

  const keywords = ranked.slice(0, 10);
  while (keywords.length < 6) {
    keywords.push(['TRANSIT', 'MEMORY', 'NOCTURNE', 'SILENCE', 'SHADOW', 'INK'][keywords.length]);
  }

  const crossedWords = ranked.slice(2, 6);
  if (crossedWords.length < 3) crossedWords.push('DRAFT', 'ERASURE', 'NOISE');

  const hay = cleaned.toLowerCase();
  const matched: DrawnMotif[] = [];
  if (/(cat|tooth|whisker|meow)/.test(hay)) matched.push('cat');
  if (/(pigeon|bird|wire|wing|feather|ant)/.test(hay)) matched.push('pigeon');
  if (/(snail|moon|slow|shell)/.test(hay)) matched.push('snail');
  if (/(film|cinema|projector|screen|talkies|camera|director|needle|frame)/.test(hay)) matched.push('cinema');
  if (/(git|code|commit|auth|server|terminal|script|hook|api|bug|app)/.test(hay)) matched.push('code');
  if (/(rain|monsoon|moth|lamp|bulb|night|storm|cloud)/.test(hay)) matched.push('moths');
  if (/(charminar|arch|street|alley|temple|town|city|lake)/.test(hay)) matched.push('arch');
  if (/(bike|road|kmph|highway|drive|ride|wheel|trip)/.test(hay)) matched.push('bike');
  if (/(ghost|death|bones|skull|pain|ache|fear)/.test(hay)) matched.push('skull');

  const fallbackPool: DrawnMotif[] = ['figure', 'cinema', 'moths', 'skull', 'arch', 'cat'];
  for (const m of fallbackPool) {
    if (!matched.includes(m)) matched.push(m);
  }

  const sentences = cleaned.split(/(?<=[.!?])\s+/).filter((s) => s.length > 18);
  const fragment = (sentences[0] || cleaned || 'UNFILTERED INK NOTES').slice(0, 68);

  return {
    headline: headline || 'UNFILTERED INK',
    keywords,
    crossedWords,
    tamilTokens: tamilMatches,
    numbers: numberMatches.length ? numberMatches : ['66', '3/4', '1/4'],
    fragment,
    primaryMotif: matched[0] || 'figure',
    secondaryMotifs: matched.slice(1, 5),
    wordCount: tokens.length,
  };
}

function inkLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  grit: number,
  rand: () => number
) {
  const segs = Math.max(3, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 28));
  const amp = grit * 0.68;
  ctx.beginPath();
  ctx.moveTo(x1 + (rand() - 0.5) * amp * 0.4, y1 + (rand() - 0.5) * amp * 0.4);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    const jx = (rand() - 0.5) * amp;
    const jy = (rand() - 0.5) * amp;
    ctx.lineTo(x1 + (x2 - x1) * t + jx, y1 + (y2 - y1) * t + jy);
  }
  ctx.lineTo(x2 + (rand() - 0.5) * amp * 0.4, y2 + (rand() - 0.5) * amp * 0.4);
  ctx.stroke();
}

function inkRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  grit: number,
  rand: () => number
) {
  inkLine(ctx, x, y, x + w, y, grit, rand);
  inkLine(ctx, x + w, y, x + w, y + h, grit, rand);
  inkLine(ctx, x + w, y + h, x, y + h, grit, rand);
  inkLine(ctx, x, y + h, x, y, grit, rand);
}

function inkCircle(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  r: number,
  grit: number,
  rand: () => number
) {
  const steps = 22;
  const amp = grit * 0.45;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const wob = (rand() - 0.5) * amp;
    const px = cx + Math.cos(a) * (r + wob);
    const py = cy + Math.sin(a) * (r + wob);
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.stroke();
}

function drawCrown(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  grit: number,
  rand: () => number
) {
  const pts: [number, number][] = [
    [-46, 18],
    [-38, -22],
    [-12, 0],
    [0, -28],
    [12, 0],
    [38, -22],
    [46, 18],
    [-46, 18],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    inkLine(
      ctx,
      cx + pts[i][0] * scale,
      cy + pts[i][1] * scale,
      cx + pts[i + 1][0] * scale,
      cy + pts[i + 1][1] * scale,
      grit,
      rand
    );
  }
}

function drawHatchBlock(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  lines: number,
  grit: number,
  rand: () => number
) {
  for (let i = 0; i < lines; i++) {
    const sy = y + (i / Math.max(1, lines - 1)) * h + (rand() - 0.5) * 4;
    inkLine(ctx, x, sy, x + w, sy + (rand() - 0.5) * 8, grit * 1.2, rand);
  }
}

function drawMotif(
  ctx: CanvasRenderingContext2D,
  motif: DrawnMotif,
  cx: number,
  cy: number,
  scale: number,
  paperColor: string,
  inkColor: string,
  grit: number,
  rand: () => number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);

  if (motif === 'figure') {
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.moveTo(-48, -54);
    ctx.bezierCurveTo(-58, -94, -18, -124, 24, -114);
    ctx.bezierCurveTo(64, -104, 72, -68, 56, -42);
    ctx.lineTo(138, -104);
    ctx.lineTo(156, -86);
    ctx.lineTo(74, -4);
    ctx.lineTo(76, 94);
    ctx.lineTo(-42, 96);
    ctx.lineTo(-40, 2);
    ctx.lineTo(-144, -76);
    ctx.lineTo(-132, -98);
    ctx.closePath();
    ctx.fill();

    // Negative cutouts (eyes + cross chest)
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.arc(-14, -78, 10, 0, Math.PI * 2);
    ctx.arc(24, -78, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(-12, -78, 4, 0, Math.PI * 2);
    ctx.arc(22, -78, 4, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = paperColor;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.moveTo(8, -28);
    ctx.lineTo(8, 76);
    ctx.moveTo(-34, 22);
    ctx.lineTo(54, 18);
    ctx.stroke();
  } else if (motif === 'cat') {
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.moveTo(-64, -22);
    ctx.lineTo(-54, -74);
    ctx.lineTo(-16, -42);
    ctx.lineTo(16, -42);
    ctx.lineTo(54, -74);
    ctx.lineTo(64, -22);
    ctx.bezierCurveTo(78, 22, 52, 64, 0, 66);
    ctx.bezierCurveTo(-52, 64, -78, 22, -64, -22);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    inkCircle(ctx, -26, -6, 12, grit, rand);
    inkCircle(ctx, 26, -6, 12, grit, rand);
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(-26, -6, 4.5, 0, Math.PI * 2);
    ctx.arc(26, -6, 4.5, 0, Math.PI * 2);
    ctx.fill();
    inkLine(ctx, -46, 10, -96, 2, grit, rand);
    inkLine(ctx, -48, 22, -98, 26, grit, rand);
    inkLine(ctx, 46, 10, 96, 2, grit, rand);
    inkLine(ctx, 48, 22, 98, 26, grit, rand);
    inkLine(ctx, -24, 34, 24, 34, grit, rand);
  } else if (motif === 'pigeon') {
    inkLine(ctx, -150, -14, 150, -18, grit, rand);
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.ellipse(0, -4, 42, 26, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.arc(16, -12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(17, -12, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = paperColor;
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(-4, -14);
    ctx.lineTo(-4, 48);
    ctx.moveTo(-22, 8);
    ctx.lineTo(22, 8);
    ctx.stroke();
  } else if (motif === 'cinema') {
    ctx.fillStyle = inkColor;
    ctx.fillRect(-90, -24, 88, 58);
    ctx.fillStyle = paperColor;
    inkCircle(ctx, -64, -44, 22, grit, rand);
    inkCircle(ctx, -18, -46, 18, grit, rand);
    ctx.strokeStyle = inkColor;
    inkLine(ctx, -2, 0, 118, -48, grit, rand);
    inkLine(ctx, -2, 14, 118, 62, grit, rand);
    inkCircle(ctx, 78, 8, 28, grit, rand);
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.arc(78, 8, 8, 0, Math.PI * 2);
    ctx.fill();
  } else if (motif === 'code') {
    ctx.fillStyle = paperColor;
    ctx.fillRect(-100, -54, 200, 108);
    inkRect(ctx, -100, -54, 200, 108, grit, rand);
    inkLine(ctx, -100, -28, 100, -28, grit, rand);
    inkLine(ctx, -68, -2, -32, 16, grit, rand);
    inkLine(ctx, -32, 16, -68, 34, grit, rand);
    inkLine(ctx, -12, 34, 44, 34, grit, rand);
    ctx.fillStyle = inkColor;
    ctx.fillRect(54, 6, 14, 30);
  } else if (motif === 'moths') {
    inkLine(ctx, 0, -82, 0, -34, grit, rand);
    inkCircle(ctx, 0, -12, 24, grit, rand);
    for (let i = 0; i < 6; i++) {
      const ang = (i / 6) * Math.PI * 2 + 0.3;
      const mx = Math.cos(ang) * 74;
      const my = Math.sin(ang) * 44;
      ctx.fillStyle = i % 2 === 0 ? inkColor : paperColor;
      ctx.beginPath();
      ctx.ellipse(mx, my, 16, 8, ang, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  } else if (motif === 'snail') {
    ctx.fillStyle = inkColor;
    ctx.beginPath();
    ctx.moveTo(-92, 40);
    ctx.bezierCurveTo(-40, 32, 38, 44, 92, 2);
    ctx.lineTo(84, -18);
    ctx.bezierCurveTo(44, 22, -48, 24, -92, 40);
    ctx.fill();
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.arc(-10, -4, 42, 0, Math.PI * 2);
    ctx.fill();
    inkCircle(ctx, -10, -4, 42, grit, rand);
    inkCircle(ctx, -10, -4, 24, grit, rand);
    inkCircle(ctx, -10, -4, 10, grit, rand);
    inkLine(ctx, 76, -12, 92, -36, grit, rand);
    inkLine(ctx, 66, -10, 74, -38, grit, rand);
  } else if (motif === 'arch') {
    ctx.fillStyle = inkColor;
    ctx.fillRect(-86, -48, 22, 104);
    ctx.fillRect(64, -48, 22, 104);
    ctx.beginPath();
    ctx.moveTo(-54, 56);
    ctx.lineTo(-54, -8);
    ctx.bezierCurveTo(-54, -56, 54, -56, 54, -8);
    ctx.lineTo(54, 56);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = paperColor;
    ctx.beginPath();
    ctx.moveTo(-28, 56);
    ctx.lineTo(-28, 12);
    ctx.bezierCurveTo(-28, -22, 28, -22, 28, 12);
    ctx.lineTo(28, 56);
    ctx.closePath();
    ctx.fill();
  } else if (motif === 'bike') {
    inkCircle(ctx, -64, 18, 30, grit, rand);
    inkCircle(ctx, 64, 18, 30, grit, rand);
    inkLine(ctx, -64, 18, -14, -26, grit, rand);
    inkLine(ctx, -14, -26, 40, -26, grit, rand);
    inkLine(ctx, 40, -26, 64, 18, grit, rand);
    inkLine(ctx, -64, 18, 4, 18, grit, rand);
    inkLine(ctx, 4, 18, -14, -26, grit, rand);
    inkLine(ctx, -120, 48, 124, 48, grit, rand);
  } else {
    // Skull / Mask fallback
    ctx.fillStyle = paperColor;
    ctx.fillRect(-74, -68, 148, 136);
    inkRect(ctx, -74, -68, 148, 136, grit, rand);
    inkCircle(ctx, 0, -14, 34, grit, rand);
    inkCircle(ctx, -13, -18, 8, grit, rand);
    inkCircle(ctx, 13, -18, 8, grit, rand);
    inkLine(ctx, -20, 12, 20, 12, grit, rand);
    inkLine(ctx, -10, 4, -10, 20, grit, rand);
    inkLine(ctx, 0, 4, 0, 20, grit, rand);
    inkLine(ctx, 10, 4, 10, 20, grit, rand);
  }

  ctx.restore();
}

function renderInkNotesCanvas(
  canvas: HTMLCanvasElement,
  analysis: AnalyzedNotes,
  controls: InkControls,
  seed: number
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  const W = 1200;
  const H = 800;
  if (canvas.width !== W) canvas.width = W;
  if (canvas.height !== H) canvas.height = H;

  const rand = mulberry32(seed ^ hashText(analysis.headline + analysis.fragment));
  const inkAlpha = Math.max(0.25, Math.min(1, controls.intensity));
  const inkColor = `rgba(11, 13, 8, ${inkAlpha.toFixed(3)})`;

  // Paper Ground
  ctx.fillStyle = controls.paper;
  ctx.fillRect(0, 0, W, H);

  // Subtle grain texture proportional to grit
  if (controls.grit > 0) {
    ctx.fillStyle = `rgba(11, 13, 8, ${(0.015 + controls.grit * 0.004).toFixed(3)})`;
    const specks = Math.round(controls.grit * 110);
    for (let i = 0; i < specks; i++) {
      ctx.fillRect(rand() * W, rand() * H, 1.5, 1.5);
    }
  }

  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = controls.strokeWeight;

  // Architectural framing & jagged divider bars
  inkLine(ctx, 24, 34, W - 28, 30, controls.grit, rand);
  inkLine(ctx, 114, 36, 112 + (rand() - 0.5) * 16, 360, controls.grit, rand);
  inkLine(ctx, 376, 36, 378 + (rand() - 0.5) * 16, 310, controls.grit, rand);
  inkLine(ctx, 830, 32, 826 + (rand() - 0.5) * 18, 330, controls.grit, rand);

  // Numbered stamp box top-center-left
  ctx.lineWidth = controls.strokeWeight * 0.85;
  inkRect(ctx, 396, 48, 54, 46, controls.grit, rand);
  ctx.font = 'bold 24px "JetBrains Mono", monospace';
  ctx.fillStyle = inkColor;
  ctx.fillText(String(analysis.wordCount || 66).slice(0, 3), 406, 80);

  // Headline scrawled bold top-center
  ctx.save();
  const hTilt = ((rand() - 0.5) * controls.chaos * 1.4 * Math.PI) / 180;
  ctx.translate(480, 82);
  ctx.rotate(hTilt);
  ctx.font = '900 34px "Archivo", "Plus Jakarta Sans", sans-serif';
  ctx.fillText(analysis.headline, 0, 0);
  inkLine(ctx, -6, 12, Math.min(440, analysis.headline.length * 22), 8, controls.grit, rand);
  ctx.restore();

  // Signature cross top-left
  ctx.lineWidth = controls.strokeWeight * 1.5;
  inkLine(ctx, 56, 56, 56, 134, controls.grit, rand);
  inkLine(ctx, 28, 86, 86, 86, controls.grit, rand);

  // Primary centerpiece motif
  ctx.lineWidth = controls.strokeWeight * 1.15;
  drawMotif(
    ctx,
    analysis.primaryMotif,
    572,
    436,
    1.18,
    controls.paper,
    inkColor,
    controls.grit,
    rand
  );

  // Crown floating above primary motif or corner
  ctx.lineWidth = controls.strokeWeight * 1.05;
  drawCrown(ctx, 572, 232, 1.05, controls.grit, rand);
  if (controls.density >= 4) {
    drawCrown(ctx, 224, 152, 0.9, controls.grit, rand);
  }
  if (controls.density >= 7) {
    drawCrown(ctx, 926, 650, 1.1, controls.grit, rand);
  }

  // Secondary motifs anchored around perimeter based on density
  const secondarySlots: [number, number, number][] = [
    [244, 240, 0.72],
    [988, 180, 0.74],
    [212, 654, 0.76],
    [966, 540, 0.74],
  ];
  const secondaryCount = Math.min(4, Math.max(1, Math.floor((controls.density + 1) / 2.5)));
  for (let i = 0; i < secondaryCount; i++) {
    const [sx, sy, sc] = secondarySlots[i];
    const motif = analysis.secondaryMotifs[i % analysis.secondaryMotifs.length] || 'skull';
    ctx.lineWidth = controls.strokeWeight;
    drawMotif(ctx, motif, sx, sy, sc, controls.paper, inkColor, controls.grit, rand);
  }

  // Cross-hatch blackout bars & scribbles
  const hatchCount = Math.round(controls.hatch * 0.9);
  const hatchZones: [number, number, number, number][] = [
    [136, 294, 204, 28],
    [400, 154, 210, 44],
    [852, 260, 168, 26],
    [420, 622, 190, 22],
    [660, 318, 130, 34],
    [44, 420, 110, 24],
    [1010, 412, 148, 28],
    [26, 560, 104, 30],
    [760, 690, 160, 26],
  ];
  for (let i = 0; i < Math.min(hatchCount, hatchZones.length); i++) {
    const [hx, hy, hw, hh] = hatchZones[i];
    ctx.lineWidth = controls.strokeWeight * 0.9;
    if (i % 3 === 0) {
      drawHatchBlock(ctx, hx, hy, hw, hh, 5 + Math.floor(controls.hatch * 0.6), controls.grit, rand);
    } else {
      for (let k = 0; k < 4; k++) {
        const vx = hx + (k / 3) * hw;
        inkLine(ctx, vx, hy, vx + (rand() - 0.5) * 6, hy + hh, controls.grit, rand);
      }
      inkLine(ctx, hx - 8, hy + hh * 0.5, hx + hw + 8, hy + hh * 0.5, controls.grit, rand);
    }
  }

  // Density-controlled extracted keywords & crossed-out marginalia
  const wordSpots: [number, number][] = [
    [34, 192],
    [146, 98],
    [144, 466],
    [682, 132],
    [872, 86],
    [1044, 346],
    [652, 558],
    [392, 682],
    [34, 734],
    [1018, 692],
  ];
  const wordLimit = Math.min(wordSpots.length, Math.max(3, controls.density));
  for (let i = 0; i < wordLimit; i++) {
    const word = analysis.keywords[i % analysis.keywords.length];
    const [wx, wy] = wordSpots[i];
    const rot = ((rand() - 0.5) * controls.chaos * 4.2 * Math.PI) / 180;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(rot);
    ctx.fillStyle = inkColor;
    ctx.font =
      i % 2 === 0
        ? '900 22px "Archivo", "Plus Jakarta Sans", sans-serif'
        : 'bold 16px "JetBrains Mono", monospace';
    ctx.fillText(word, 0, 0);

    // Strike out some words matching Basquiat erasure style
    if (i < Math.ceil(controls.hatch * 0.45)) {
      const mW = ctx.measureText(word).width + 14;
      ctx.lineWidth = controls.strokeWeight * 0.95;
      inkLine(ctx, -6, -6, mW, -9, controls.grit, rand);
      inkLine(ctx, -4, -2, mW - 4, -5, controls.grit, rand);
    }
    ctx.restore();
  }

  // Render extracted Tamil tokens prominently if pasted text has Tamil
  analysis.tamilTokens.forEach((tok, idx) => {
    ctx.save();
    ctx.translate(868 + (idx % 2) * 140, 396 + Math.floor(idx / 2) * 44);
    ctx.rotate(((rand() - 0.5) * controls.chaos * 2.5 * Math.PI) / 180);
    ctx.font = '900 24px "Plus Jakarta Sans", sans-serif';
    ctx.fillStyle = inkColor;
    ctx.fillText(tok, 0, 0);
    ctx.restore();
  });

  // Render numbers & pull-quote fragment at bottom strip
  ctx.save();
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 15px "JetBrains Mono", monospace';
  analysis.numbers.forEach((num, idx) => {
    const nx = 1040;
    const ny = 122 + idx * 34;
    ctx.fillText(num, nx, ny);
    inkCircle(ctx, nx + 18, ny - 5, 20, controls.grit, rand);
  });
  ctx.restore();

  // Bottom handwritten fragment line + © mark
  ctx.lineWidth = controls.strokeWeight;
  inkLine(ctx, 32, 756, W - 36, 752, controls.grit, rand);
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 14px "JetBrains Mono", monospace';
  ctx.fillText(`"${analysis.fragment}"`, 34, 780);
  ctx.font = '900 18px "JetBrains Mono", monospace';
  ctx.fillText('IN TRANSIT ©', W - 168, 780);
}

export function InkNotesGenerator({ posts }: { posts: BlogPost[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [text, setText] = useState(SAMPLE_PASTE);
  const [selectedSlug, setSelectedSlug] = useState('custom');
  const [controls, setControls] = useState<InkControls>(DEFAULT_CONTROLS);
  const [seed, setSeed] = useState(42);

  const analysis = useMemo(() => analyzeBlogText(text), [text]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    renderInkNotesCanvas(canvas, analysis, controls, seed);
  }, [analysis, controls, seed]);

  const handleLoadPost = (slug: string) => {
    setSelectedSlug(slug);
    if (slug === 'custom') {
      setText(SAMPLE_PASTE);
      return;
    }
    const found = posts.find((p) => p.id === slug);
    if (found) {
      setText(`# ${found.title}\n\n${found.content || found.excerpt}`);
    }
  };

  const handleDownload = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const link = document.createElement('a');
    const cleanName = analysis.headline.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'ink-notes';
    link.download = `unfiltered-ink-${cleanName}.png`;
    link.href = canvas.toDataURL('image/png');
    link.click();
  };

  return (
    <div className="bg-[#FFFFFF] border-2 border-[#0B0D08] grid grid-cols-1 lg:grid-cols-12">
      {/* Left: Paste Post & Sliders */}
      <div className="lg:col-span-5 p-5 sm:p-6 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0B0D08] space-y-5 bg-[#F7F3EB]">
        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="ink-post-preset"
              className="font-mono-code text-xs font-bold text-[#0B0D08]"
            >
              Load Archive Essay or Paste Below
            </label>
            <button
              type="button"
              onClick={() => {
                setSelectedSlug('custom');
                setText('');
              }}
              className="font-mono-code text-[11px] text-[#C93322] hover:underline cursor-pointer"
            >
              Clear Text
            </button>
          </div>

          <select
            id="ink-post-preset"
            value={selectedSlug}
            onChange={(e) => handleLoadPost(e.target.value)}
            className="w-full px-3 py-2 bg-[#FFFFFF] border-2 border-[#0B0D08] font-mono-code text-xs text-[#0B0D08] focus:outline-none"
          >
            <option value="custom">Sample Paste (Monsoon at Poondi Lake)</option>
            {posts.map((p) => (
              <option key={p.id} value={p.id}>
                {p.date} — {p.title}
              </option>
            ))}
          </select>
        </div>

        <div className="space-y-1.5">
          <label
            htmlFor="ink-paste-textarea"
            className="block font-mono-code text-xs font-bold text-[#0B0D08]"
          >
            Paste Blog Post / Markdown
          </label>
          <textarea
            id="ink-paste-textarea"
            rows={5}
            value={text}
            onChange={(e) => {
              setSelectedSlug('custom');
              setText(e.target.value);
            }}
            placeholder="Paste any essay, markdown post, poem, or note here..."
            className="w-full p-3 bg-[#FFFFFF] border-2 border-[#0B0D08] font-mono-code text-xs leading-relaxed text-[#0B0D08] placeholder:text-[#0B0D08]/40 focus:outline-none resize-y"
          />
        </div>

        {/* Factor Sliders */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-5 gap-y-3.5 pt-1 font-mono-code text-xs">
          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Ink Intensity</span>
              <span>{Math.round(controls.intensity * 100)}%</span>
            </div>
            <input
              type="range"
              min={0.35}
              max={1}
              step={0.05}
              value={controls.intensity}
              onChange={(e) => setControls((c) => ({ ...c, intensity: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Note Density</span>
              <span>{controls.density}/10</span>
            </div>
            <input
              type="range"
              min={1}
              max={10}
              step={1}
              value={controls.density}
              onChange={(e) => setControls((c) => ({ ...c, density: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Line Grit</span>
              <span>{controls.grit}/10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={controls.grit}
              onChange={(e) => setControls((c) => ({ ...c, grit: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Cross-Hatch</span>
              <span>{controls.hatch}/10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={controls.hatch}
              onChange={(e) => setControls((c) => ({ ...c, hatch: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Chaos &amp; Tilt</span>
              <span>{controls.chaos}/10</span>
            </div>
            <input
              type="range"
              min={0}
              max={10}
              step={1}
              value={controls.chaos}
              onChange={(e) => setControls((c) => ({ ...c, chaos: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>

          <label className="space-y-1 block">
            <div className="flex justify-between tabular-nums">
              <span className="font-bold">Pen Weight</span>
              <span>{controls.strokeWeight.toFixed(1)}px</span>
            </div>
            <input
              type="range"
              min={1.2}
              max={4.6}
              step={0.2}
              value={controls.strokeWeight}
              onChange={(e) => setControls((c) => ({ ...c, strokeWeight: Number(e.target.value) }))}
              className="w-full accent-[#0B0D08] cursor-pointer"
            />
          </label>
        </div>

        {/* Paper Stock Selector */}
        <div className="flex flex-wrap items-center justify-between gap-3 pt-1 border-t border-[#0B0D08]/15">
          <span className="font-mono-code text-xs font-bold text-[#0B0D08]">Paper Sheet</span>
          <div className="flex items-center gap-2 font-mono-code text-[11px]">
            {(
              [
                { id: '#FFFFFF', label: 'White' },
                { id: '#F7F3EB', label: 'Cream' },
                { id: '#C4F800', label: 'Lime' },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setControls((c) => ({ ...c, paper: opt.id }))}
                className={`px-2.5 py-1 border border-[#0B0D08] cursor-pointer transition-colors ${
                  controls.paper === opt.id
                    ? 'bg-[#0B0D08] text-[#FFFFFF] font-bold'
                    : 'bg-[#FFFFFF] text-[#0B0D08] hover:bg-[#EFECE3]'
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>
        </div>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2 font-mono-code text-xs">
          <button
            type="button"
            onClick={() => setSeed((s) => s + 1)}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 border-2 border-[#0B0D08] bg-[#FFFFFF] text-[#0B0D08] font-bold hover:bg-[#0B0D08] hover:text-[#FFFFFF] transition-colors cursor-pointer"
          >
            <Shuffle className="w-3.5 h-3.5" />
            <span>Remix Layout</span>
          </button>

          <button
            type="button"
            onClick={() => {
              setControls(DEFAULT_CONTROLS);
              setSeed(42);
            }}
            className="inline-flex items-center gap-1.5 px-3 py-2 border-2 border-[#0B0D08] bg-[#FFFFFF] text-[#0B0D08] hover:bg-[#EFECE3] transition-colors cursor-pointer"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>

          <button
            type="button"
            onClick={handleDownload}
            className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#C93322] border-2 border-[#0B0D08] text-[#FFFFFF] font-bold hover:bg-[#0B0D08] transition-colors cursor-pointer ml-auto"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Download PNG</span>
          </button>
        </div>
      </div>

      {/* Right: Live Generated Ink Notes Image Canvas */}
      <div className="lg:col-span-7 p-4 sm:p-6 bg-[#FFFFFF] flex flex-col justify-between gap-3">
        <div className="flex flex-wrap items-center justify-between gap-2 font-mono-code text-[11px] text-[#0B0D08]/75">
          <span>
            Detected motif: <strong className="text-[#0B0D08] uppercase">{analysis.primaryMotif}</strong>
          </span>
          <span className="tabular-nums">1200 × 800 PNG</span>
        </div>

        <canvas
          ref={canvasRef}
          width={1200}
          height={800}
          aria-label="Generated Unfiltered Ink Notes image from pasted blog post"
          className="w-full h-auto block border-2 border-[#0B0D08]"
        />
      </div>
    </div>
  );
}
