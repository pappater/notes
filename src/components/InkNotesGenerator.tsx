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
  intensity: 0.94,
  density: 8,
  grit: 5,
  hatch: 7,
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
  'your', 'yours', 'myself', 'only', 'even', 'back', 'been', 'were', 'have', 'here',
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
  subHeadline: string;
  keywords: string[];
  crossedWords: string[];
  clauses: string[];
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
    .replace(/\s+/g, ' ')
    .trim();

  const lines = raw
    .replace(/^---[\s\S]*?---\s*/m, '')
    .split(/\r?\n/)
    .map((l) => l.replace(/^[#*\-\s>]+/, '').trim())
    .filter(Boolean);

  const rawTitle = (lines[0] || 'IN TRANSIT').toUpperCase();
  const headlineWords = rawTitle.split(/\s+/);
  const headline = headlineWords.slice(0, 3).join(' ').slice(0, 26);
  const subHeadline =
    headlineWords.slice(3, 7).join(' ').slice(0, 28) ||
    (lines[1] || 'MARGIN NOTES').toUpperCase().slice(0, 26);

  const tamilMatches = Array.from(new Set(cleaned.match(/[\u0B80-\u0BFF]+/g) || [])).slice(0, 6);
  const numberMatches = Array.from(
    new Set(
      (cleaned.match(/\b\d+(?:\/\d+)?(?:\s*(?:KMPH|MIN|%|RS|WDS))?\b/gi) || []).map((n) =>
        n.toUpperCase()
      )
    )
  ).slice(0, 6);

  const tokens = (cleaned.match(/[A-Za-z][A-Za-z'-]{2,}/g) || []).map((w) => w.toUpperCase());
  const freq = new Map<string, number>();
  for (const w of tokens) {
    if (STOPWORDS.has(w.toLowerCase())) continue;
    freq.set(w, (freq.get(w) || 0) + 1);
  }

  const ranked = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([w]) => w);

  const fallbackWords = [
    'TRANSIT', 'MEMORY', 'NOCTURNE', 'SILENCE', 'SHADOW', 'INK', 'SCREEN', 'RAIN',
    'WIRE', 'STREET', 'HALF-LIGHT', 'THOUGHT', 'PAPER', 'PULSE', 'ARCHIVE', 'DUSK',
  ];
  const keywords = [...ranked.slice(0, 16)];
  while (keywords.length < 16) {
    keywords.push(fallbackWords[keywords.length % fallbackWords.length]);
  }

  const crossedWords = ranked.slice(1, 6);
  while (crossedWords.length < 4) {
    crossedWords.push(['ERASURE', 'CUT OFF', 'NOISE', 'DRAFT'][crossedWords.length]);
  }

  // Pull real 3-6 word snippets straight out of the pasted sentences for dense margin storytelling
  const sentences = cleaned
    .split(/(?<=[.!?,;—])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 12);

  const clauses = sentences
    .slice(0, 8)
    .map((s) => s.split(/\s+/).slice(0, 5).join(' ').toUpperCase());
  while (clauses.length < 6) {
    clauses.push(
      [
        'NOTHING TRULY LOST',
        'STAYS IN TRANSIT',
        'WHITE LIGHT & RAIN',
        'HALF REMEMBERED REEL',
        'QUIET MARGIN SCRIBBLE',
        'INK BEFORE THOUGHT',
      ][clauses.length]
    );
  }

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

  const fallbackPool: DrawnMotif[] = ['figure', 'cinema', 'moths', 'skull', 'arch', 'cat', 'pigeon', 'snail'];
  for (const m of fallbackPool) {
    if (!matched.includes(m)) matched.push(m);
  }

  const fragment = (sentences[0] || cleaned || 'UNFILTERED INK NOTES').slice(0, 74);

  return {
    headline: headline || 'UNFILTERED INK',
    subHeadline,
    keywords,
    crossedWords,
    clauses,
    tamilTokens: tamilMatches,
    numbers: numberMatches.length ? numberMatches : ['66', '3/4', '1/4', '120'],
    fragment,
    primaryMotif: matched[0] || 'figure',
    secondaryMotifs: matched.slice(1, 6),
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
  const segs = Math.max(3, Math.floor(Math.hypot(x2 - x1, y2 - y1) / 26));
  const amp = grit * 0.65;
  ctx.beginPath();
  ctx.moveTo(x1 + (rand() - 0.5) * amp * 0.4, y1 + (rand() - 0.5) * amp * 0.4);
  for (let i = 1; i < segs; i++) {
    const t = i / segs;
    ctx.lineTo(
      x1 + (x2 - x1) * t + (rand() - 0.5) * amp,
      y1 + (y2 - y1) * t + (rand() - 0.5) * amp
    );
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

function drawWatchingEye(
  ctx: CanvasRenderingContext2D,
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
  ctx.fillStyle = paperColor;
  ctx.strokeStyle = inkColor;
  ctx.beginPath();
  ctx.moveTo(-48, 0);
  ctx.quadraticCurveTo(0, -32, 48, 0);
  ctx.quadraticCurveTo(0, 32, -48, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  inkCircle(ctx, 0, 0, 12, grit, rand);
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
  ctx.fill();
  for (let i = -2; i <= 2; i++) {
    inkLine(ctx, i * 16, -16, i * 19, -28, grit, rand);
    inkLine(ctx, i * 16, 16, i * 19, 28, grit, rand);
  }
  ctx.restore();
}

function drawRaisedHand(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  scale: number,
  grit: number,
  rand: () => number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.scale(scale, scale);
  const pts: [number, number][] = [
    [-34, 48], [-38, -26], [-22, -28], [-14, 14],
    [-4, -38], [10, -36], [12, 12],
    [24, -32], [38, -26], [30, 18],
    [52, -10], [62, -2], [38, 48], [-34, 48],
  ];
  for (let i = 0; i < pts.length - 1; i++) {
    inkLine(ctx, pts[i][0], pts[i][1], pts[i + 1][0], pts[i + 1][1], grit, rand);
  }
  ctx.restore();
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
  ctx.strokeStyle = inkColor;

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

  if (controls.grit > 0) {
    ctx.fillStyle = `rgba(11, 13, 8, ${(0.018 + controls.grit * 0.0045).toFixed(3)})`;
    const specks = Math.round(controls.grit * 150);
    for (let i = 0; i < specks; i++) {
      ctx.fillRect(rand() * W, rand() * H, 1.8, 1.8);
    }
  }

  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.lineWidth = controls.strokeWeight;

  // === DENSE 9-ZONE ARCHITECTURAL SKELETON (NO EMPTY VOIDS) ===
  inkLine(ctx, 18, 22, W - 20, 18, controls.grit, rand);
  inkLine(ctx, 118, 24, 114, 344, controls.grit, rand);
  inkLine(ctx, 366, 22, 370, 326, controls.grit, rand);
  inkLine(ctx, 814, 20, 810, 356, controls.grit, rand);
  inkLine(ctx, 122, 112, 362, 108, controls.grit, rand);

  // ZONE 1: Top-Left Cross, Angled Clause & Capped Margin Head
  ctx.lineWidth = controls.strokeWeight * 1.45;
  inkLine(ctx, 56, 46, 56, 126, controls.grit, rand);
  inkLine(ctx, 26, 78, 86, 78, controls.grit, rand);
  ctx.lineWidth = controls.strokeWeight;

  ctx.save();
  ctx.translate(22, 154);
  ctx.rotate(-0.18);
  ctx.font = 'bold 13px "Space Mono", monospace';
  ctx.fillText(analysis.clauses[0]?.slice(0, 18) || 'MARGIN NOTE', 0, 0);
  ctx.fillText(analysis.numbers[0] || '01', 0, 18);
  ctx.restore();

  // Capped head left profile
  inkCircle(ctx, 64, 234, 24, controls.grit, rand);
  inkLine(ctx, 40, 224, 102, 224, controls.grit, rand);
  inkCircle(ctx, 54, 232, 4, controls.grit, rand);
  inkCircle(ctx, 72, 232, 4, controls.grit, rand);
  ctx.save();
  ctx.translate(22, 316);
  ctx.rotate(-0.08);
  ctx.font = 'bold 15px "Space Mono", monospace';
  ctx.fillText(analysis.keywords[0] || 'TRANSIT', 0, 0);
  ctx.restore();

  // ZONE 2: Upper-Left Framed Card (Pulled Clauses + Secondary Motif + Heavy Scribble Bar)
  inkRect(ctx, 134, 124, 214, 118, controls.grit, rand);
  ctx.font = 'bold 14px "Space Mono", monospace';
  ctx.fillText((analysis.clauses[1] || 'STAYS IN TRANSIT').slice(0, 22), 144, 152);
  ctx.fillText((analysis.clauses[2] || 'MEMORY REEL').slice(0, 22), 144, 174);
  ctx.font = '900 28px "Archivo", sans-serif';
  ctx.fillText(analysis.keywords[1]?.slice(0, 10) || 'ARCHIVE', 148, 224);
  drawCrown(ctx, 242, 76, 0.72, controls.grit, rand);
  ctx.fillStyle = inkColor;
  ctx.fillRect(132, 256, 216, 22);
  drawHatchBlock(ctx, 136, 286, 208, 30, 5 + Math.floor(controls.hatch * 0.5), controls.grit, rand);

  // ZONE 3: Top-Center Giant Headline, Boxed Stat & Ladder Tracks
  inkRect(ctx, 386, 36, 54, 46, controls.grit, rand);
  ctx.font = 'bold 22px "Space Mono", monospace';
  ctx.fillText(String(analysis.wordCount || 66).slice(0, 3), 394, 68);

  ctx.save();
  ctx.translate(456, 74);
  ctx.rotate(((rand() - 0.5) * controls.chaos * 1.1 * Math.PI) / 180);
  ctx.font = '900 34px "Archivo", sans-serif';
  ctx.fillText(analysis.headline, 0, 0);
  inkLine(ctx, -4, 12, Math.min(340, analysis.headline.length * 22), 8, controls.grit, rand);
  ctx.restore();

  // Ladder bars & boxed pull phrase
  inkLine(ctx, 392, 136, 650, 126, controls.grit, rand);
  inkLine(ctx, 394, 178, 650, 168, controls.grit, rand);
  for (let b = 0; b < 5; b++) {
    inkLine(ctx, 420 + b * 48, 134, 418 + b * 48, 174, controls.grit, rand);
  }
  ctx.font = 'bold 16px "Space Mono", monospace';
  ctx.fillText(analysis.subHeadline.slice(0, 24), 406, 214);
  inkCircle(ctx, 514, 208, 28, controls.grit, rand);

  // Diagonal X box upper-left-mid
  inkRect(ctx, 146, 336, 86, 86, controls.grit, rand);
  inkLine(ctx, 150, 340, 228, 418, controls.grit, rand);
  inkLine(ctx, 228, 340, 150, 418, controls.grit, rand);
  inkLine(ctx, 244, 338, 318, 338, controls.grit, rand);
  inkLine(ctx, 318, 338, 280, 420, controls.grit, rand);
  inkLine(ctx, 280, 420, 244, 338, controls.grit, rand);

  // ZONE 4: Top-Right Wire, Raised Open Hand & Stats
  inkLine(ctx, 834, 72, 1178, 74, controls.grit, rand);
  for (let d = 0; d < 6; d++) {
    ctx.beginPath();
    ctx.arc(854 + d * 48, 72, 3.6, 0, Math.PI * 2);
    ctx.fill();
  }
  drawRaisedHand(ctx, 974, 152, 0.92, controls.grit, rand);
  ctx.font = 'bold 16px "Space Mono", monospace';
  analysis.numbers.slice(0, 3).forEach((num, idx) => {
    const nx = 1054;
    const ny = 52 + idx * 42;
    ctx.fillText(num, nx, ny);
    inkCircle(ctx, nx + 24, ny - 5, 21, controls.grit, rand);
  });
  ctx.font = '900 20px "Archivo", sans-serif';
  ctx.fillText(analysis.keywords[2]?.slice(0, 11) || 'NIGHT', 1044, 198);

  // ZONE 5: Mid-Left Skeletal Figure + Crown + Rib Hatching
  ctx.font = 'bold 16px "Space Mono", monospace';
  ctx.fillText((analysis.clauses[3] || 'NOCTURNE').slice(0, 14), 18, 378);
  ctx.fillText(analysis.keywords[3]?.slice(0, 12) || 'SILENCE', 18, 400);
  drawCrown(ctx, 134, 444, 0.95, controls.grit, rand);
  inkCircle(ctx, 134, 514, 32, controls.grit, rand);
  inkRect(ctx, 106, 548, 56, 76, controls.grit, rand);
  drawHatchBlock(ctx, 114, 558, 40, 56, 4, controls.grit, rand);
  inkLine(ctx, 116, 624, 102, 682, controls.grit, rand);
  inkLine(ctx, 152, 624, 168, 682, controls.grit, rand);

  // ZONE 6: Central Monumental Primary Motif + Halo + Crossed Strike-throughs
  drawCrown(ctx, 566, 266, 1.12, controls.grit, rand);
  for (let r = -2; r <= 2; r++) {
    inkLine(ctx, 566 + r * 28, 306, 566 + r * 34, 282, controls.grit, rand);
  }
  ctx.lineWidth = controls.strokeWeight * 1.15;
  drawMotif(
    ctx,
    analysis.primaryMotif,
    566,
    466,
    1.22,
    controls.paper,
    inkColor,
    controls.grit,
    rand
  );
  ctx.lineWidth = controls.strokeWeight;

  // Crossed-out central banner right above figure
  ctx.save();
  ctx.translate(488, 326);
  ctx.rotate(0.16);
  ctx.font = '900 22px "Archivo", sans-serif';
  ctx.fillText(analysis.crossedWords[0] || 'DRAFT', 0, 0);
  inkLine(ctx, -10, -8, 136, -12, controls.grit, rand);
  inkLine(ctx, -6, 0, 132, -4, controls.grit, rand);
  ctx.restore();

  // ZONE 7: Mid-Right Portrait Box + Skull/Animal Motif + Coiled Spring + Tamil
  drawMotif(
    ctx,
    analysis.secondaryMotifs[0] || 'skull',
    928,
    316,
    0.78,
    controls.paper,
    inkColor,
    controls.grit,
    rand
  );
  inkRect(ctx, 824, 434, 192, 186, controls.grit, rand);
  drawMotif(
    ctx,
    analysis.secondaryMotifs[1] || 'cinema',
    920,
    522,
    0.72,
    controls.paper,
    inkColor,
    controls.grit,
    rand
  );
  // Coiled spring right margin
  for (let s = 0; s < 5; s++) {
    inkCircle(ctx, 1044, 466 + s * 32, 16, controls.grit, rand);
  }

  // Tamil script block or dense stacked keywords on right margin
  if (analysis.tamilTokens.length > 0) {
    analysis.tamilTokens.slice(0, 3).forEach((tok, idx) => {
      ctx.font = '900 22px "Archivo", sans-serif';
      ctx.fillText(tok, 1044, 246 + idx * 32);
    });
  } else {
    ctx.font = '900 20px "Archivo", sans-serif';
    ctx.fillText(analysis.keywords[4]?.slice(0, 10) || 'MEMORY', 1054, 250);
    ctx.fillText(analysis.keywords[5]?.slice(0, 10) || 'ECHO', 1054, 280);
  }

  // ZONE 8: Bottom-Left Snail/Bike Motif + Arrow + Footer Margin Stamp
  drawMotif(
    ctx,
    analysis.secondaryMotifs[2] || 'snail',
    240,
    686,
    0.82,
    controls.paper,
    inkColor,
    controls.grit,
    rand
  );
  ctx.font = 'bold 14px "Space Mono", monospace';
  ctx.fillText((analysis.clauses[4] || 'IN TRANSIT').slice(0, 24), 28, 728);
  inkLine(ctx, 330, 696, 404, 678, controls.grit, rand);
  inkLine(ctx, 388, 670, 404, 678, controls.grit, rand);
  inkLine(ctx, 390, 690, 404, 678, controls.grit, rand);

  // ZONE 9: Bottom-Center Watching Eye + Crossed-Out Tag + Bottom-Right Black Profile
  drawWatchingEye(ctx, 704, 594, 0.92, controls.paper, inkColor, controls.grit, rand);

  ctx.font = '900 28px "Archivo", sans-serif';
  ctx.fillText(analysis.keywords[6]?.slice(0, 11) || 'MEMORY', 428, 646);
  inkLine(ctx, 422, 636, 616, 632, controls.grit, rand);

  ctx.font = 'bold 18px "Space Mono", monospace';
  ctx.fillText((analysis.clauses[5] || 'QUIET NOTES').slice(0, 20), 626, 528);

  // Bottom-Right Black Profile Head with teeth cutout + floating crown
  drawCrown(ctx, 926, 656, 0.85, controls.grit, rand);
  ctx.fillStyle = inkColor;
  ctx.beginPath();
  ctx.moveTo(956, 756);
  ctx.bezierCurveTo(956, 690, 1018, 652, 1084, 654);
  ctx.bezierCurveTo(1148, 656, 1184, 686, 1186, 722);
  ctx.lineTo(1134, 726);
  ctx.lineTo(1168, 756);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = controls.paper;
  ctx.beginPath();
  ctx.ellipse(1100, 688, 12, 5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillRect(1054, 720, 92, 14);
  ctx.strokeStyle = inkColor;
  for (let t = 0; t < 4; t++) {
    inkLine(ctx, 1072 + t * 18, 720, 1072 + t * 18, 734, controls.grit, rand);
  }

  // Extra Density-Controlled Scattered Extracted Words & Cross-Hatches
  const extraSpots: [number, number][] = [
    [664, 126], [388, 280], [662, 314], [250, 496],
    [762, 410], [428, 704], [644, 694], [818, 718],
    [24, 502], [1048, 368],
  ];
  const wordLimit = Math.min(extraSpots.length, controls.density);
  for (let i = 0; i < wordLimit; i++) {
    const word = analysis.keywords[(i + 7) % analysis.keywords.length];
    const [wx, wy] = extraSpots[i];
    const rot = ((rand() - 0.5) * controls.chaos * 3.8 * Math.PI) / 180;
    ctx.save();
    ctx.translate(wx, wy);
    ctx.rotate(rot);
    ctx.fillStyle = inkColor;
    ctx.font = i % 2 === 0 ? '900 20px "Archivo", sans-serif' : 'bold 14px "Space Mono", monospace';
    ctx.fillText(word, 0, 0);
    if (i < Math.ceil(controls.hatch * 0.5)) {
      const mW = ctx.measureText(word).width + 10;
      inkLine(ctx, -4, -6, mW, -8, controls.grit, rand);
    }
    ctx.restore();
  }

  // Additional Hatch Scratches across any mid-space gaps proportional to Cross-Hatch slider
  const hatchZones: [number, number, number, number][] = [
    [666, 250, 120, 26],
    [256, 560, 112, 24],
    [640, 718, 146, 22],
    [826, 396, 152, 22],
    [390, 562, 92, 26],
    [1048, 608, 122, 22],
  ];
  const hatchLimit = Math.min(hatchZones.length, Math.round(controls.hatch * 0.6));
  for (let i = 0; i < hatchLimit; i++) {
    const [hx, hy, hw, hh] = hatchZones[i];
    drawHatchBlock(ctx, hx, hy, hw, hh, 5, controls.grit, rand);
  }

  // Bottom Pulled Quote Ledger Bar
  ctx.lineWidth = controls.strokeWeight;
  inkLine(ctx, 22, 756, W - 24, 754, controls.grit, rand);
  ctx.fillStyle = inkColor;
  ctx.font = 'bold 14px "Space Mono", monospace';
  ctx.fillText(`"${analysis.fragment}"`, 26, 782);
  ctx.font = '900 18px "Space Mono", monospace';
  ctx.fillText('IN TRANSIT ©', W - 166, 782);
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
        <div className="flex flex-wrap items-center justify-between gap-3 font-mono-code text-[11px] text-[#0B0D08]/80 border-b border-[#0B0D08]/15 pb-2">
          <span>
            Motifs: <strong className="text-[#0B0D08] uppercase">{analysis.primaryMotif}</strong> ·{' '}
            {analysis.secondaryMotifs.slice(0, 3).join(' / ').toUpperCase()}
          </span>
          <span className="tabular-nums">
            {analysis.keywords.slice(0, 4).join(' · ')} · 1200×800 PNG
          </span>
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
