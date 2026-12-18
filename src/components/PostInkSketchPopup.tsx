import { useEffect, useId, useMemo } from 'react';
import type { BlogPost } from '../types/blog.ts';

export type SketchMotifKind =
  | 'skyscraper'
  | 'lizard'
  | 'book'
  | 'tin'
  | 'ocean'
  | 'heart'
  | 'cat'
  | 'pigeon'
  | 'snail'
  | 'bike'
  | 'cinema'
  | 'arch'
  | 'moths'
  | 'code'
  | 'tamil'
  | 'tree'
  | 'crown'
  | 'figure';

type LayoutArchetype = 'split-ledger' | 'diagonal-poster' | 'stamp-grid' | 'editorial-plate';
type MiniGlyph = 'eye' | 'star' | 'compass' | 'spiral' | 'key' | 'crescent' | 'lightning' | 'stamp';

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
  'like', 'when', 'time', 'they', 'them', 'into', 'from', 'that', 'this', 'what',
  'were', 'will', 'each', 'many', 'make', 'made', 'took', 'goes', 'went', 'came',
  'come', 'know', 'knew', 'felt', 'feel', 'much', 'very', 'once', 'then', 'than',
  'same', 'both', 'does', 'didn', 'wasn', 'aren', 'isn', 'can', 'cant', 'don', 'dont',
  'yeah', 'somehow', 'there', 'these', 'those', 'about', 'became', 'become',
]);

function hashString(str: string): number {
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

interface PostSketchAnalysis {
  seed: number;
  motif: SketchMotifKind;
  layout: LayoutArchetype;
  miniGlyph: MiniGlyph;
  primaryKeyword: string;
  crossedKeyword: string;
  tertiaryKeyword: string;
  microQuote: string;
  statBadge: string;
  tamilToken: string | null;
  motifCaption: string;
  accentColor: string;
  tiltDeg: number;
  motifScale: number;
  motifFlip: 1 | -1;
  motifOffsetX: number;
  motifOffsetY: number;
  bgLines: string[];
  hatchLines: string[];
  constellationDots: { cx: number; cy: number; r: number }[];
}

function cleanPostBody(post: BlogPost): string {
  return (post.content || post.excerpt || '')
    .replace(/```[\s\S]*?```/g, ' code ')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/<[^>]+>/g, ' ')
    .replace(/[#>*_`~|]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function pickPostSketchMotif(post: BlogPost): SketchMotifKind {
  const titleLower = post.title.toLowerCase();
  const bodySample = cleanPostBody(post).slice(0, 2600).toLowerCase();
  const cats = post.rawCategories.join(' ').toLowerCase();
  const hay = `${post.id} ${titleLower} ${cats} ${bodySample}`;

  const rules: { kind: SketchMotifKind; test: RegExp; weight: number }[] = [
    { kind: 'tin', test: /\b(blank man|biscuit tin|வெற்று மனிதன்|blue slip|sub-registrar|petition|pandal|kalyana|oppari)\b/, weight: 5 },
    { kind: 'lizard', test: /\b(lizard|gecko|snack|pillayar|prey|insect|lakhs|rupees|camry)\b/, weight: 5 },
    { kind: 'skyscraper', test: /\b(fountainhead|roark|keating|wynand|toohey|architect|architecture|skyscraper|quarry|dynamite|blueprint|cortlandt)\b/, weight: 5 },
    { kind: 'cat', test: /\b(cat|cats|kitten|whisker|meow)\b/, weight: 4 },
    { kind: 'pigeon', test: /\b(pigeon|pigeons|bird|birds|crow|feather|wing|wire)\b/, weight: 4 },
    { kind: 'snail', test: /\b(snail|snails|shell|millipede)\b/, weight: 4 },
    { kind: 'ocean', test: /\b(blind fish|fish|lighthouse|pulicat|lake|ocean|sea|river|pond|water|boat|waves)\b/, weight: 4 },
    { kind: 'code', test: /\b(git|github|commit|hooks|markdown|homebrew|auth|multifactor|webrtc|storesync|shopcast|cribwatch|ottraikal|mockpoet|scrape|deps|genai|alexa|sorting|algorithm)\b/, weight: 4 },
    { kind: 'cinema', test: /\b(film|cinema|movie|movies|projector|antonioni|l'eclisse|hiroshima|needle|great freedom|farce|television|screen)\b/, weight: 4 },
    { kind: 'bike', test: /\b(bike|bicycle|highway|kmph|jawadu|jawadhu|panruti|bangalore|nellore|trip|road|bus|travels|palakkad)\b/, weight: 4 },
    { kind: 'arch', test: /\b(charminar|muharram|thandarai|temple|arch|pillar|verandah|kalpakkam|tiger cave|illalur|pullalur)\b/, weight: 4 },
    { kind: 'moths', test: /\b(monsoon|rain|moth|moths|vapour|ice cream|ugly|fallen leaves|night|thunder|cloud)\b/, weight: 4 },
    { kind: 'book', test: /\b(book|books|novel|novels|steinbeck|the pearl|amma vanthal|summaries|summary|philosophy|chapter|pages)\b/, weight: 4 },
    { kind: 'tree', test: /\b(tree|tree house|forest|hills|banyan|jasmine|flowers|garden|leaf|leaves)\b/, weight: 3 },
    { kind: 'heart', test: /\b(family|wedding|marriage|mother|father|love|happy together|grudge|half-smile|smile|blood|tears)\b/, weight: 3 },
  ];

  let bestKind: SketchMotifKind | null = null;
  let bestScore = 0;

  for (const rule of rules) {
    const matches = hay.match(new RegExp(rule.test.source, 'g'));
    if (matches && matches.length > 0) {
      const titleBoost = rule.test.test(titleLower) ? 4 : 0;
      const score = matches.length * rule.weight + titleBoost;
      if (score > bestScore) {
        bestScore = score;
        bestKind = rule.kind;
      }
    }
  }

  if (bestKind) return bestKind;
  if (post.shelf === 'Code & Craft') return 'code';
  if (post.shelf === 'Tamil' || post.language === 'ta') return 'tamil';
  if (post.shelf === 'Travel & Places') return 'bike';

  const pool: SketchMotifKind[] = ['crown', 'figure', 'moths', 'book', 'tree', 'cinema', 'ocean'];
  return pool[hashString(`${post.id}:${post.title}:${bodySample.slice(0, 120)}`) % pool.length];
}

function analyzePostForSketch(post: BlogPost): PostSketchAnalysis {
  const cleaned = cleanPostBody(post);
  const seed = hashString(`${post.id}|${post.title}|${cleaned.slice(0, 600)}|${post.wordCount}`);
  const rand = mulberry32(seed);
  const motif = pickPostSketchMotif(post);

  const layouts: LayoutArchetype[] = ['split-ledger', 'diagonal-poster', 'stamp-grid', 'editorial-plate'];
  const layout = layouts[seed % layouts.length];

  const glyphs: MiniGlyph[] = ['eye', 'star', 'compass', 'spiral', 'key', 'crescent', 'lightning', 'stamp'];
  const miniGlyph = glyphs[(seed >>> 4) % glyphs.length];

  // Rank meaningful words from title + body (weighting title words higher)
  const freq = new Map<string, number>();
  const addTokens = (text: string, weight: number) => {
    const words = text.match(/[A-Za-z][A-Za-z'-]{2,15}/g) || [];
    for (const raw of words) {
      const w = raw.toUpperCase();
      if (STOPWORDS.has(w.toLowerCase())) continue;
      freq.set(w, (freq.get(w) || 0) + weight);
    }
  };
  addTokens(post.title, 4);
  addTokens(cleaned.slice(0, 2200), 1);

  const ranked = Array.from(freq.entries())
    .sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]))
    .map(([w]) => w);

  const primaryKeyword = (ranked[0] || post.shelf.split(' ')[0] || 'TRANSIT').slice(0, 13);
  const crossedKeyword = (ranked[1] || ranked[0] || 'DRAFT').slice(0, 13);
  const tertiaryKeyword = (ranked[2] || post.rawCategories[0] || 'MEMORY').toUpperCase().slice(0, 13);

  // Pull a real phrase from the post's own sentences
  const sentences = cleaned
    .split(/(?<=[.!?—])\s+/)
    .map((s) => s.trim())
    .filter((s) => s.length >= 16 && s.length <= 160);
  const chosenSentence =
    sentences.length > 0
      ? sentences[Math.floor(rand() * Math.min(sentences.length, 6))]
      : post.excerpt || post.title;
  const microQuote = chosenSentence
    .split(/\s+/)
    .slice(0, 5)
    .join(' ')
    .replace(/["'.,;:!?]+$/g, '')
    .toUpperCase()
    .slice(0, 34);

  // Extract a real number from the post if present, else fallback to wordCount / readingTime
  const numMatches = cleaned.match(/\b\d+(?:[.,]\d+)?\b/g) || [];
  const chosenNum =
    numMatches.length > 0
      ? numMatches[Math.floor(rand() * Math.min(numMatches.length, 5))]
      : String(post.wordCount);
  const statBadge = `#${String((seed % 89) + 10)} · ${chosenNum.slice(0, 6)}`;

  const tamilMatches = `${post.title} ${cleaned}`.match(/[\u0B80-\u0BFF]{2,14}/g) || [];
  const tamilToken = tamilMatches[0] || null;

  const motifCaption = `${primaryKeyword} · ${tertiaryKeyword}`.slice(0, 26);

  const accentColor = seed % 5 === 0 ? '#0B0D08' : '#F21B0D';
  const tiltDeg = Number((((rand() - 0.5) * 8)).toFixed(2));
  const motifScale = Number((0.8 + rand() * 0.16).toFixed(2));
  const motifFlip: 1 | -1 = motif === 'tamil' ? 1 : rand() > 0.55 ? -1 : 1;
  const motifOffsetX = Math.round((rand() - 0.5) * 16);
  const motifOffsetY = Math.round((rand() - 0.5) * 6);

  // Procedural ink background strokes unique per post
  const bgLines: string[] = [];
  if (layout === 'split-ledger') {
    const splitX = 62 + Math.round(rand() * 22);
    bgLines.push(`M ${splitX} 12 L ${splitX + (rand() - 0.5) * 4} 174`);
    bgLines.push(`M 14 44 L 306 ${42 + Math.round((rand() - 0.5) * 4)}`);
  } else if (layout === 'diagonal-poster') {
    const yA = 34 + Math.round(rand() * 14);
    const yB = 148 + Math.round(rand() * 16);
    bgLines.push(`M 14 ${yA} L 306 ${yA - 10}`);
    bgLines.push(`M 14 ${yB} L 306 ${yB + 8}`);
  } else if (layout === 'stamp-grid') {
    bgLines.push(`M 14 46 L 306 46`);
    bgLines.push(`M 224 12 L 224 46`);
    bgLines.push(`M 14 166 L 306 164`);
  } else {
    bgLines.push(`M 18 14 L 302 14 L 302 172 L 18 172 Z`);
    bgLines.push(`M 22 42 L 298 42`);
  }

  // Unique cross-hatch scratches
  const hatchLines: string[] = [];
  const hatchCount = 4 + Math.floor(rand() * 5);
  const hx0 = rand() > 0.5 ? 18 + rand() * 35 : 230 + rand() * 35;
  const hy0 = 56 + rand() * 88;
  for (let i = 0; i < hatchCount; i++) {
    const yOff = i * 5;
    hatchLines.push(
      `M ${Math.round(hx0)} ${Math.round(hy0 + yOff)} L ${Math.round(hx0 + 26 + rand() * 22)} ${Math.round(
        hy0 + yOff + (rand() - 0.5) * 6
      )}`
    );
  }

  // Unique constellation / splatter dots
  const dotCount = 3 + Math.floor(rand() * 5);
  const constellationDots: { cx: number; cy: number; r: number }[] = [];
  for (let i = 0; i < dotCount; i++) {
    const side = i % 2 === 0 ? 22 + rand() * 58 : 240 + rand() * 58;
    constellationsPush(constellationDots, Math.round(side), Math.round(52 + rand() * 102), Number((1.4 + rand() * 1.8).toFixed(1)));
  }

  return {
    seed,
    motif,
    layout,
    miniGlyph,
    primaryKeyword,
    crossedKeyword,
    tertiaryKeyword,
    microQuote,
    statBadge,
    tamilToken,
    motifCaption,
    accentColor,
    tiltDeg,
    motifScale,
    motifFlip,
    motifOffsetX,
    motifOffsetY,
    bgLines,
    hatchLines,
    constellationDots,
  };
}

function constellationsPush(
  arr: { cx: number; cy: number; r: number }[],
  cx: number,
  cy: number,
  r: number
) {
  arr.push({ cx, cy, r });
}

function getScribbleFragment(post: BlogPost): string {
  const clean = post.excerpt.replace(/\s+/g, ' ').trim();
  if (clean.length <= 76) return clean;
  return clean.slice(0, 73).trimEnd() + '...';
}

function renderMiniGlyph(glyph: MiniGlyph, x: number, y: number, accentColor: string) {
  return (
    <g transform={`translate(${x}, ${y})`}>
      {glyph === 'eye' && (
        <>
          <path d="M -16 0 Q 0 -11, 16 0 Q 0 11, -16 0 Z" strokeWidth="1.9" fill="#F7F3EB" />
          <circle cx="0" cy="0" r="4" strokeWidth="1.7" />
          <circle cx="0" cy="0" r="1.6" fill={accentColor} stroke="none" />
        </>
      )}
      {glyph === 'star' && (
        <path
          d="M 0 -13 L 3 -3 L 13 0 L 3 3 L 0 13 L -3 3 L -13 0 L -3 -3 Z"
          strokeWidth="1.8"
          fill={accentColor}
        />
      )}
      {glyph === 'compass' && (
        <>
          <circle cx="0" cy="0" r="12" strokeWidth="1.8" fill="#F7F3EB" />
          <path d="M 0 -12 L 0 12 M -12 0 L 12 0" strokeWidth="1.3" />
          <polygon points="0,-8 3,0 0,8 -3,0" fill={accentColor} stroke="none" />
        </>
      )}
      {glyph === 'spiral' && (
        <path
          d="M 0 0 C 4 -4, 8 2, 2 6 C -6 10, -12 -2, -2 -10 C 10 -14, 16 4, 6 12"
          strokeWidth="2"
          fill="none"
        />
      )}
      {glyph === 'key' && (
        <>
          <circle cx="-6" cy="0" r="5" strokeWidth="2" fill="#F7F3EB" />
          <path d="M -1 0 L 14 0 M 9 0 L 9 5 M 13 0 L 13 4" strokeWidth="2" />
        </>
      )}
      {glyph === 'crescent' && (
        <path
          d="M 4 -11 C -5 -10, -10 -3, -8 5 C -6 11, 2 14, 9 10 C 2 10, -3 5, -2 -2 C -1 -7, 2 -10, 4 -11 Z"
          strokeWidth="1.8"
          fill={accentColor}
        />
      )}
      {glyph === 'lightning' && (
        <path d="M 3 -13 L -7 1 L 0 1 L -4 13 L 8 -2 L 1 -2 Z" strokeWidth="1.7" fill={accentColor} />
      )}
      {glyph === 'stamp' && (
        <>
          <rect x="-12" y="-9" width="24" height="18" strokeWidth="1.8" fill="#F7F3EB" />
          <path d="M -8 -3 L 8 -3 M -8 3 L 4 3" strokeWidth="1.8" stroke={accentColor} />
        </>
      )}
    </g>
  );
}

export function PostInkSketchArtwork({
  post,
  className = '',
}: {
  post: BlogPost;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const analysis = useMemo(() => analyzePostForSketch(post), [post]);
  const {
    motif,
    miniGlyph,
    primaryKeyword,
    crossedKeyword,
    microQuote,
    statBadge,
    tamilToken,
    motifCaption,
    accentColor,
    tiltDeg,
    motifScale,
    motifFlip,
    motifOffsetX,
    motifOffsetY,
    bgLines,
    hatchLines,
    constellationDots,
    seed,
  } = analysis;

  return (
    <svg
      viewBox="0 0 320 210"
      fill="none"
      aria-hidden="true"
      className={`w-full h-auto block ${className}`}
    >
      <defs>
        <filter id={`pop-ink-${uid}`} x="-6%" y="-6%" width="112%" height="112%">
          <feTurbulence type="fractalNoise" baseFrequency="0.055" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.7" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      <g filter={`url(#pop-ink-${uid})`} stroke="#0B0D08" strokeLinecap="round" strokeLinejoin="round">
        {/* Unique structural background lines per layout */}
        {bgLines.map((d, idx) => (
          <path key={`bg-${idx}`} d={d} strokeWidth="1.5" strokeOpacity="0.65" />
        ))}

        {/* Unique cross-hatch block */}
        {hatchLines.map((d, idx) => (
          <path key={`h-${idx}`} d={d} strokeWidth="1.4" strokeOpacity="0.45" />
        ))}

        {/* Unique constellation splatter */}
        {constellationDots.map((dot, idx) => (
          <circle
            key={`dot-${idx}`}
            cx={dot.cx}
            cy={dot.cy}
            r={dot.r}
            fill={idx === 0 ? accentColor : '#0B0D08'}
            stroke="none"
          />
        ))}

        {/* Top-left dynamic stat stamp */}
        <rect x="12" y="10" width="76" height="22" strokeWidth="1.8" fill="#F7F3EB" />
        <text x="17" y="25" fill="#0B0D08" stroke="none" className="font-mono-code text-[10px] font-bold tabular-nums">
          {statBadge}
        </text>

        {/* Crossed-out real keyword pulled from post content */}
        <g transform={`rotate(${tiltDeg} 156 22)`}>
          <text
            x="96"
            y="26"
            fill="#0B0D08"
            stroke="none"
            className="font-mono-code text-[12px] font-bold tracking-wider"
          >
            {crossedKeyword}
          </text>
          <path
            d={`M 92 22 L ${Math.min(234, 100 + crossedKeyword.length * 8.5)} 19 M 96 27 L ${Math.min(230, 98 + crossedKeyword.length * 8)} 24`}
            stroke={accentColor}
            strokeWidth="1.9"
          />
        </g>

        {/* Top-right signature crown or mini glyph */}
        {seed % 3 === 0 ? (
          renderMiniGlyph(miniGlyph, 286, 24, accentColor)
        ) : (
          <path
            d="M 250 34 L 255 13 L 269 25 L 280 9 L 291 25 L 305 13 L 309 34 Z"
            strokeWidth="2.2"
            transform={`rotate(${motifFlip * 5} 280 22)`}
          />
        )}

        {/* Secondary opposite corner mini glyph */}
        {renderMiniGlyph(miniGlyph, seed % 2 === 0 ? 34 : 284, 146, accentColor)}

        {/* Pulled Tamil token or side keyword margin callout */}
        <text
          x={seed % 2 === 0 ? 298 : 20}
          y={72}
          textAnchor={seed % 2 === 0 ? 'end' : 'start'}
          fill={accentColor}
          stroke="none"
          className="font-mono-code text-[10px] font-bold"
        >
          {tamilToken ? tamilToken : primaryKeyword}
        </text>

        {/* MOTIF CENTERPIECE WITH DYNAMIC POSITION, SCALE & FLIP */}
        <g transform={`translate(${160 + motifOffsetX}, ${102 + motifOffsetY}) scale(${motifFlip * motifScale}, ${motifScale})`}>
          {motif === 'skyscraper' && (
            <g>
              {/* Brutalist tower & drafting grid */}
              <path d="M -86 48 L 86 48" strokeWidth="2.4" />
              <path d="M -34 48 L -34 -32 L -18 -32 L -18 -54 L 0 -70 L 18 -54 L 18 -32 L 34 -32 L 34 48 Z" strokeWidth="2.8" fill="#F7F3EB" />
              <path d="M 0 -70 L 0 -84" strokeWidth="2.4" />
              <circle cx="0" cy="-86" r="3" fill={accentColor} stroke="none" />
              {/* Vertical skyscraper mullions */}
              <path d="M -18 -32 L -18 48 M 0 -54 L 0 48 M 18 -32 L 18 48" strokeWidth="1.6" />
              <path d="M -34 -10 L 34 -10 M -34 14 L 34 14" strokeWidth="1.5" />
              {/* Fracture / dynamite lightning bolt */}
              <path d="M 42 -36 L 26 -14 L 38 -12 L 20 12" stroke={accentColor} strokeWidth="2.4" />
              {/* Drafting compass triangle */}
              <path d="M -72 48 L -52 -18 L -38 48" strokeWidth="2.1" />
            </g>
          )}

          {motif === 'lizard' && (
            <g>
              {/* Diagonal wall & perched gecko + prey insect */}
              <path d="M -92 42 L 96 -28" strokeWidth="2.6" />
              <g className="ink-twitch" style={{ transformOrigin: '-6px 8px' }}>
                <path
                  d="M -52 24 C -36 16, -24 6, -8 -2 C 6 -8, 18 -14, 30 -14 C 38 -14, 42 -8, 34 -2 C 24 4, 10 6, -4 10 C -18 16, -34 28, -56 32 Z"
                  fill="#0B0D08"
                  stroke="none"
                />
                {/* Lizard legs */}
                <path d="M 14 -6 L 22 -20 L 28 -18 M 20 2 L 32 10 M -16 8 L -24 -4 M -10 14 L -4 26" strokeWidth="2.2" />
                <circle cx="32" cy="-10" r="2.2" fill="#F7F3EB" stroke="none" />
              </g>
              {/* Prey insect & temple bell */}
              <circle cx="62" cy="-36" r="5" fill={accentColor} stroke="none" />
              <path d="M 54 -42 L 62 -36 L 70 -42 M 56 -30 L 62 -36 L 68 -30" strokeWidth="1.6" />
              <path d="M -74 -34 L -50 -34 L -54 -14 L -70 -14 Z" strokeWidth="2" fill="#F7F3EB" />
              <path d="M -62 -46 L -62 -34" strokeWidth="2" />
            </g>
          )}

          {motif === 'book' && (
            <g>
              {/* Open book spread with radiating ideas */}
              <path d="M -68 -24 C -40 -34, -14 -30, 0 -18 C 14 -30, 40 -34, 68 -24 L 74 34 C 46 24, 16 28, 0 40 C -16 28, -46 24, -74 34 Z" strokeWidth="2.8" fill="#F7F3EB" />
              <path d="M 0 -18 L 0 40" strokeWidth="2.2" />
              <path d="M -54 -10 L -14 -12 M -54 2 L -14 0 M -54 14 L -18 12" strokeWidth="1.8" />
              <path d="M 14 -12 L 54 -10 M 14 0 L 54 2 M 18 12 L 54 14" strokeWidth="1.8" />
              {/* Bookmark ribbon */}
              <path d="M 24 -26 L 24 46 L 30 40 L 36 46 L 36 -28" fill={accentColor} stroke="none" />
              {/* Floating halo rays */}
              <path d="M -22 -44 L -28 -58 M 0 -46 L 0 -64 M 22 -44 L 28 -58" strokeWidth="2" />
            </g>
          )}

          {motif === 'tin' && (
            <g>
              {/* Rusted biscuit tin + folded slips */}
              <rect x="-52" y="-12" width="104" height="58" strokeWidth="2.8" fill="#F7F3EB" />
              <rect x="-58" y="-22" width="116" height="14" strokeWidth="2.6" fill="#0B0D08" />
              {/* Slips sticking out */}
              <path d="M -34 -22 L -44 -52 L -14 -56 L -8 -22" strokeWidth="2" fill="#F7F3EB" />
              <path d="M 8 -22 L 16 -58 L 46 -50 L 38 -22" strokeWidth="2" fill="#F7F3EB" />
              <path d="M -34 -40 L -18 -42 M 20 -40 L 38 -36" strokeWidth="1.6" stroke={accentColor} />
              <circle cx="0" cy="18" r="14" strokeWidth="2" stroke={accentColor} />
              <path d="M -8 18 L 8 18 M 0 10 L 0 26" strokeWidth="1.8" stroke={accentColor} />
            </g>
          )}

          {motif === 'ocean' && (
            <g>
              {/* Lighthouse & layered waves */}
              <path d="M -16 24 L -10 -46 L 10 -46 L 16 24 Z" strokeWidth="2.6" fill="#F7F3EB" />
              <rect x="-12" y="-58" width="24" height="12" strokeWidth="2.2" fill="#0B0D08" />
              <path d="M 14 -52 L 86 -72 M 14 -50 L 86 -30" stroke={accentColor} strokeWidth="1.9" strokeDasharray="5 4" />
              <path d="M -88 30 Q -66 18, -44 30 T 0 30 T 44 30 T 88 30" strokeWidth="2.6" />
              <path d="M -78 44 Q -56 34, -34 44 T 10 44 T 54 44 T 82 44" strokeWidth="2.1" />
            </g>
          )}

          {motif === 'heart' && (
            <g>
              {/* Twin profiles + stitched emblem */}
              <circle cx="-34" cy="-6" r="24" strokeWidth="2.6" fill="#F7F3EB" />
              <circle cx="34" cy="-6" r="24" strokeWidth="2.6" fill="#0B0D08" />
              <path d="M -10 -6 L 10 -6" stroke={accentColor} strokeWidth="2.8" />
              <path d="M -42 28 L -18 28 L 0 46 L 18 28 L 42 28" strokeWidth="2.4" />
              <circle cx="-34" cy="-8" r="4" fill="#0B0D08" stroke="none" />
              <circle cx="34" cy="-8" r="4" fill="#F7F3EB" stroke="none" />
            </g>
          )}

          {motif === 'cat' && (
            <g>
              <path d="M -48 -14 L -40 -52 L -14 -28 C -4 -32, 6 -32, 16 -28 L 42 -52 L 50 -14 C 60 16, 40 48, 0 50 C -40 48, -60 16, -48 -14 Z" strokeWidth="3" fill="#F7F3EB" />
              <circle cx="-20" cy="-4" r="9" strokeWidth="2.4" />
              <circle cx="-20" cy="-4" r="3" fill="#0B0D08" />
              <circle cx="20" cy="-4" r="9" strokeWidth="2.4" />
              <circle cx="20" cy="-4" r="3" fill="#0B0D08" />
              <path d="M -6 10 L 6 10 L 0 19 Z" fill={accentColor} stroke="none" />
              <path d="M -16 28 L 16 28 M -8 24 L -8 32 M 0 24 L 0 32 M 8 24 L 8 32" strokeWidth="2" />
              <g className="ink-twitch">
                <path d="M -36 8 L -74 2 M -38 16 L -76 18 M 36 8 L 74 2 M 38 16 L 76 18" strokeWidth="2" />
              </g>
            </g>
          )}

          {motif === 'pigeon' && (
            <g>
              <path d="M -116 -18 Q 0 -6, 116 -20" strokeWidth="2.2" />
              <g className="ink-sway" style={{ transformOrigin: '0px -14px' }}>
                <path d="M -26 -16 C -18 -42, 24 -40, 32 -12 C 42 -4, 48 12, 30 24 L -20 22 C -36 12, -36 -4, -26 -16 Z" fill="#0B0D08" stroke="none" />
                <circle cx="15" cy="-20" r="5.5" fill="#F7F3EB" stroke="none" />
                <circle cx="15" cy="-20" r="2" fill="#0B0D08" stroke="none" />
                <path d="M 30 -18 L 45 -12 L 32 -7 Z" strokeWidth="1.8" fill={accentColor} />
                <path d="M -4 -16 L -4 36 M -16 2 L 16 2" stroke="#F7F3EB" strokeWidth="3.2" />
              </g>
              <g className="ink-crawl">
                <circle cx="-64" cy="-16" r="2.4" fill="#0B0D08" />
                <circle cx="-48" cy="-15" r="2.4" fill="#0B0D08" />
                <circle cx="62" cy="-17" r="2.4" fill="#0B0D08" />
              </g>
            </g>
          )}

          {motif === 'snail' && (
            <g>
              <circle cx="66" cy="-42" r="18" strokeWidth="2.2" stroke={accentColor} />
              <path d="M 52 -42 L 80 -42 M 66 -56 L 66 -28" strokeWidth="1.5" />
              <path d="M -72 30 C -46 26, -24 32, 18 32 C 50 32, 66 16, 72 -2 C 68 -10, 56 -6, 52 8 C 40 20, -44 22, -72 30 Z" strokeWidth="2.6" fill="#0B0D08" />
              <path d="M 64 -6 L 74 -24 M 56 -4 L 62 -26" strokeWidth="2" />
              <circle cx="75" cy="-26" r="2.6" fill="#0B0D08" />
              <circle cx="62" cy="-28" r="2.6" fill="#0B0D08" />
              <g className="ink-twitch" style={{ transformOrigin: '-8px -4px' }}>
                <circle cx="-8" cy="-4" r="30" strokeWidth="2.8" fill="#F7F3EB" />
                <path d="M -8 -4 C 5 -4, 9 9, -4 12 C -20 16, -24 -10, -8 -18 C 14 -26, 22 4, 12 18" strokeWidth="2.2" />
              </g>
            </g>
          )}

          {motif === 'bike' && (
            <g>
              <path d="M -104 34 L 106 32" strokeWidth="2.2" />
              <g className="ink-spin" style={{ transformOrigin: '-50px 14px' }}>
                <circle cx="-50" cy="14" r="22" strokeWidth="3" fill="#F7F3EB" />
                <path d="M -70 14 L -30 14 M -50 -6 L -50 34" strokeWidth="1.6" />
              </g>
              <g className="ink-spin" style={{ transformOrigin: '50px 14px' }}>
                <circle cx="50" cy="14" r="22" strokeWidth="3" fill="#F7F3EB" />
                <path d="M 30 14 L 70 14 M 50 -6 L 50 34" strokeWidth="1.6" />
              </g>
              <path d="M -50 14 L -10 -20 L 30 -20 L 50 14 M -10 -20 L 6 14 L -50 14 M 22 -32 L 40 -32" strokeWidth="3" />
              <path d="M -20 -22 L 16 -22 L 6 -6 Z" fill={accentColor} stroke="none" />
            </g>
          )}

          {motif === 'cinema' && (
            <g>
              <rect x="-72" y="-18" width="70" height="46" strokeWidth="2.8" fill="#0B0D08" />
              <g className="ink-spin" style={{ transformOrigin: '-52px -30px' }}>
                <circle cx="-52" cy="-30" r="16" strokeWidth="2.4" fill="#F7F3EB" />
                <path d="M -64 -30 L -40 -30 M -52 -42 L -52 -18" strokeWidth="1.8" />
              </g>
              <g className="ink-spin" style={{ transformOrigin: '-16px -32px' }}>
                <circle cx="-16" cy="-32" r="12" strokeWidth="2.4" fill="#F7F3EB" />
                <path d="M -24 -32 L -8 -32 M -16 -40 L -16 -24" strokeWidth="1.6" />
              </g>
              <path d="M -2 4 L 90 -34 M -2 12 L 90 48" stroke={accentColor} strokeWidth="2" strokeDasharray="5 4" />
              <g className="ink-blink" style={{ transformOrigin: '60px 6px' }}>
                <path d="M 28 6 Q 60 -20, 92 6 Q 60 32, 28 6 Z" strokeWidth="2.6" fill="#F7F3EB" />
                <circle cx="60" cy="6" r="8" strokeWidth="2.2" />
                <circle cx="60" cy="6" r="3" fill="#0B0D08" />
              </g>
            </g>
          )}

          {motif === 'arch' && (
            <g>
              <path d="M -66 40 L -66 -38 L -52 -38 L -50 40 M 50 40 L 52 -38 L 66 -38 L 66 40" strokeWidth="2.6" fill="#F7F3EB" />
              <path d="M -68 -38 Q -59 -60, -50 -38 M 50 -38 Q 59 -60, 68 -38" strokeWidth="2.4" fill="#0B0D08" />
              <path d="M -40 40 L -40 -6 C -40 -38, 40 -38, 40 -6 L 40 40 Z" strokeWidth="3" fill="#0B0D08" />
              <path d="M -22 40 L -22 8 C -22 -14, 22 -14, 22 8 L 22 40 Z" fill="#F7F3EB" stroke="none" />
              <g className="ink-sway" style={{ transformOrigin: '0px -6px' }}>
                <path d="M 0 -6 L 0 16" strokeWidth="2" />
                <ellipse cx="0" cy="22" rx="7" ry="9" strokeWidth="2.2" fill={accentColor} />
              </g>
              <path d="M -96 40 L 96 40" strokeWidth="2.6" />
            </g>
          )}

          {motif === 'moths' && (
            <g>
              <path d="M 0 -58 L 0 -26" strokeWidth="2.4" />
              <ellipse cx="0" cy="-8" rx="16" ry="20" strokeWidth="2.8" fill="#F7F3EB" />
              <path d="M -7 -14 C -2 -2, 2 -2, 7 -14" strokeWidth="2" stroke={accentColor} />
              <path d="M -38 -24 L -50 -36 M 38 -24 L 50 -36 M -44 4 L -62 6 M 44 4 L 62 6" strokeWidth="1.8" />
              <g className="ink-twitch" style={{ transformOrigin: '0px -8px' }}>
                <path d="M -62 -14 Q -52 -28, -42 -12 Q -52 -4, -62 -14 Z" fill="#0B0D08" />
                <path d="M 48 -22 Q 58 -36, 68 -20 Q 58 -12, 48 -22 Z" fill="#0B0D08" />
                <path d="M -44 26 Q -34 12, -24 28 Q -34 36, -44 26 Z" strokeWidth="2" fill="#F7F3EB" />
                <path d="M 34 28 Q 44 14, 54 30 Q 44 38, 34 28 Z" fill={accentColor} stroke="none" />
              </g>
            </g>
          )}

          {motif === 'code' && (
            <g>
              <rect x="-80" y="-40" width="160" height="84" strokeWidth="2.8" fill="#F7F3EB" />
              <path d="M -80 -20 L 80 -20" strokeWidth="2" />
              <circle cx="-64" cy="-30" r="3" fill={accentColor} stroke="none" />
              <circle cx="-52" cy="-30" r="3" fill="#0B0D08" />
              <path d="M -56 6 L -28 16 L -56 26 M -10 26 L 30 26" strokeWidth="2.8" />
              <g className="ink-blink" style={{ transformOrigin: '42px 16px' }}>
                <rect x="38" y="8" width="10" height="20" fill={accentColor} stroke="none" />
              </g>
              <path d="M -58 -6 L 56 -6 M 10 6 L 58 6" strokeWidth="1.6" strokeDasharray="6 4" />
            </g>
          )}

          {motif === 'tamil' && (
            <g>
              <rect x="-78" y="-32" width="156" height="76" strokeWidth="2.6" fill="#F7F3EB" />
              <g className="ink-sway" style={{ transformOrigin: '0px -44px' }}>
                <path d="M -28 -32 L -22 -56 L -5 -42 L 5 -60 L 15 -42 L 32 -56 L 38 -32 Z" strokeWidth="2.4" fill="#0B0D08" />
              </g>
              <text x="0" y="14" textAnchor="middle" fill="#0B0D08" stroke="none" className="font-sans-ui text-[26px] font-black">
                {tamilToken || 'தமிழ்'}
              </text>
              <text x="0" y="34" textAnchor="middle" fill={accentColor} stroke="none" className="font-mono-code text-[10px] font-bold">
                {primaryKeyword}
              </text>
            </g>
          )}

          {motif === 'tree' && (
            <g>
              <path d="M -12 44 L -8 -10 L -42 -40 M 12 44 L 8 -10 L 42 -40 M 0 -8 L 0 -50" strokeWidth="3.2" />
              <rect x="-28" y="-34" width="56" height="36" strokeWidth="2.4" fill="#F7F3EB" />
              <path d="M -34 -34 L 0 -58 L 34 -34 Z" fill="#0B0D08" />
              <g className="ink-sway" style={{ transformOrigin: '-42px -12px' }}>
                <path d="M -42 -12 L -42 22" strokeWidth="2" />
                <circle cx="-42" cy="26" r="5.5" fill={accentColor} stroke="none" />
              </g>
            </g>
          )}

          {motif === 'crown' && (
            <g>
              <g className="ink-sway" style={{ transformOrigin: '0px 10px' }}>
                <path
                  d="M -22 -10 C -26 -32, 26 -32, 22 -10 C 38 -14, 56 -28, 74 -46 L 82 -32 L 54 6 L 24 14 L 26 50 L -26 50 L -24 14 L -54 6 L -82 -32 L -74 -46 C -56 -28, -38 -14, -22 -10 Z"
                  fill="#0B0D08"
                  stroke="none"
                />
                <circle cx="-8" cy="-18" r="4.5" fill="#F7F3EB" stroke="none" />
                <circle cx="8" cy="-18" r="4.5" fill="#F7F3EB" stroke="none" />
                <path d="M 0 2 L 0 42 M -16 20 L 16 20" stroke="#F7F3EB" strokeWidth="3.6" />
              </g>
              <path d="M -36 -42 L -26 -62 L -8 -48 L 0 -66 L 8 -48 L 26 -62 L 36 -42" stroke={accentColor} strokeWidth="2.2" />
            </g>
          )}

          {motif === 'figure' && (
            <g>
              {/* Solitary walking silhouette + long afternoon ink shadow */}
              <path d="M -88 42 L 88 42" strokeWidth="2.4" />
              <path d="M -14 42 L -78 48 L -58 34 L -6 36 Z" fill={accentColor} stroke="none" opacity="0.85" />
              <g className="ink-sway" style={{ transformOrigin: '0px 40px' }}>
                <circle cx="0" cy="-36" r="12" fill="#0B0D08" stroke="none" />
                <path d="M -16 -18 C -16 -24, 16 -24, 16 -18 L 20 14 L -18 14 Z" fill="#0B0D08" stroke="none" />
                <path d="M -8 14 L -18 42 M 8 14 L 22 42" strokeWidth="4.2" />
                <path d="M 16 -10 L 34 -4 L 34 26" strokeWidth="2.2" />
                <rect x="26" y="10" width="16" height="18" strokeWidth="2" fill="#F7F3EB" />
              </g>
              <circle cx="-48" cy="-38" r="10" strokeWidth="2" stroke={accentColor} />
            </g>
          )}
        </g>

        {/* Dynamic motif keyword stamp + pulled real micro-quote */}
        <text x="160" y="164" textAnchor="middle" fill="#0B0D08" stroke="none" className="font-mono-code text-[10px] font-bold tracking-wider">
          {motifCaption}
        </text>
        <text x="160" y="177" textAnchor="middle" fill={accentColor} stroke="none" className="font-mono-code text-[9px] font-bold">
          “{microQuote}”
        </text>

        {/* Bottom baseline & post telemetry */}
        <path d="M 16 193 L 302 191" strokeWidth="2" />
        <text x="16" y="187" fill="#0B0D08" stroke="none" className="font-mono-code text-[9px] font-bold">
          {post.date} · {post.readingTimeMinutes}M
        </text>
        <text x="302" y="187" textAnchor="end" fill="#0B0D08" stroke="none" className="font-mono-code text-[9px] font-bold">
          {post.wordCount} WDS
        </text>
      </g>
    </svg>
  );
}

export function PostInkSketchPopup({
  post,
  cursor,
}: {
  post: BlogPost | null;
  cursor: { x: number; y: number } | null;
}) {
  const pos = useMemo(() => {
    if (!cursor || typeof window === 'undefined') return { left: 24, top: 24 };
    const cardW = 320;
    const cardH = 310;
    const vw = window.innerWidth;
    const vh = window.innerHeight;

    let left = cursor.x + 24;
    if (left + cardW > vw - 16) {
      left = Math.max(16, cursor.x - cardW - 24);
    }

    let top = cursor.y - 120;
    if (top + cardH > vh - 16) {
      top = Math.max(16, vh - cardH - 16);
    }
    if (top < 72) top = 72;

    return { left, top };
  }, [cursor]);

  useEffect(() => {
    // Keep pure CSS keyframes active cleanly via index.css
  }, []);

  if (!post || !cursor) return null;

  return (
    <div
      role="status"
      aria-live="off"
      style={{ left: `${pos.left}px`, top: `${pos.top}px` }}
      className="pointer-events-none fixed z-50 hidden md:block w-[320px] bg-[#F7F3EB] border-2 border-[#0B0D08] shadow-[6px_6px_0px_#0B0D08] text-[#0B0D08] transition-[left,top] duration-75 ease-out"
    >
      <div className="border-b-2 border-[#0B0D08] px-3 py-1.5 flex items-center justify-between font-mono-code text-[10px] font-bold bg-[#0B0D08] text-[#FFFFFF]">
        <span className="truncate pr-2">INK NOTE · {post.shelf.toUpperCase()}</span>
        <span className="shrink-0 tabular-nums">{post.year}</span>
      </div>

      <div className="p-2 bg-[#F7F3EB]">
        <PostInkSketchArtwork post={post} />
      </div>

      <div className="border-t-2 border-[#0B0D08] px-3 py-2 space-y-1 bg-[#F7F3EB]">
        <p className="font-sans-ui font-black text-sm leading-tight line-clamp-1">
          {post.title}
        </p>
        <p className="font-mono-code text-[11px] leading-snug text-[#0B0D08]/80 line-clamp-2">
          {getScribbleFragment(post)}
        </p>
      </div>
    </div>
  );
}
