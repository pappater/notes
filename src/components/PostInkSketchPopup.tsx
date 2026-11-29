import { useEffect, useId, useMemo } from 'react';
import type { BlogPost } from '../types/blog.ts';

export type SketchMotifKind =
  | 'cat'
  | 'pigeon'
  | 'snail'
  | 'bike'
  | 'cinema'
  | 'arch'
  | 'moths'
  | 'code'
  | 'tamil'
  | 'crown'
  | 'tree'
  | 'figure';

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

export function pickPostSketchMotif(post: BlogPost): SketchMotifKind {
  const hay = `${post.id} ${post.title} ${post.excerpt}`.toLowerCase();
  if (hay.includes('cat head') || hay.includes('cat-head')) return 'cat';
  if (hay.includes('pigeon') || hay.includes('wire')) return 'pigeon';
  if (hay.includes('snail') || hay.includes('millipede')) return 'snail';
  if (hay.includes('bike') || hay.includes('sambar') || hay.includes('panruti') || hay.includes('jawadu') || hay.includes('pulicat')) return 'bike';
  if (hay.includes('needle') || hay.includes('freedom') || hay.includes('television') || hay.includes('farce')) return 'cinema';
  if (hay.includes('charminar') || hay.includes('muharram') || hay.includes('thandarai')) return 'arch';
  if (hay.includes('ugly') || hay.includes('monsoon') || hay.includes('vapour') || hay.includes('ice')) return 'moths';
  if (hay.includes('tree')) return 'tree';
  if (post.shelf === 'Code & Craft' || hay.includes('git') || hay.includes('auth') || hay.includes('shopcast') || hay.includes('storesync') || hay.includes('cribwatch')) return 'code';
  if (post.shelf === 'Tamil' || post.language === 'ta') return 'tamil';

  const pool: SketchMotifKind[] = ['crown', 'figure', 'cinema', 'moths', 'tree', 'bike'];
  return pool[hashString(post.id) % pool.length];
}

function getCrossedTag(post: BlogPost, hash: number): string {
  const tags = [
    'IN TRANSIT',
    'DRAFT #0' + ((hash % 9) + 1),
    post.shelf.split(' ')[0].toUpperCase(),
    'MEMORY',
    'RAW INK',
    String(post.year),
  ];
  return tags[hash % tags.length];
}

function getScribbleFragment(post: BlogPost): string {
  const clean = post.excerpt.replace(/\s+/g, ' ').trim();
  if (clean.length <= 76) return clean;
  return clean.slice(0, 73).trimEnd() + '...';
}

export function PostInkSketchArtwork({
  post,
  className = '',
}: {
  post: BlogPost;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const hash = useMemo(() => hashString(post.id), [post.id]);
  const motif = useMemo(() => pickPostSketchMotif(post), [post]);
  const crossedTag = useMemo(() => getCrossedTag(post, hash), [post, hash]);
  const crownFlip = hash % 2 === 0 ? 1 : -1;
  const tiltDeg = ((hash % 9) - 4) * 1.2;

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
          <feDisplacementMap in="SourceGraphic" in2="noise" scale="1.9" xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      <g filter={`url(#pop-ink-${uid})`} stroke="#0B0D08" strokeLinecap="round" strokeLinejoin="round">
        {/* Corner marginalia scrawls & numbered box */}
        <rect x="12" y="10" width="32" height="26" strokeWidth="1.9" />
        <text x="17" y="28" fill="#0B0D08" stroke="none" className="font-mono-code text-[12px] font-bold">
          {String(hash % 99).padStart(2, '0')}
        </text>

        {/* Signature 3-point crown */}
        <path
          d="M 244 38 L 250 14 L 266 28 L 278 10 L 290 28 L 306 14 L 310 38 Z"
          strokeWidth="2.4"
          transform={`rotate(${crownFlip * 6} 278 24)`}
        />

        {/* Crossed-out Neo-Expressionist word */}
        <text
          x="56"
          y="28"
          fill="#0B0D08"
          stroke="none"
          className="font-mono-code text-[13px] font-bold tracking-wider"
          transform={`rotate(${tiltDeg} 95 24)`}
        >
          {crossedTag}
        </text>
        <path d="M 52 24 L 154 21 M 58 29 L 146 25" strokeWidth="1.8" />

        {/* MOTIF CENTERPIECE */}
        {motif === 'cat' && (
          <g transform="translate(160, 110)">
            <path d="M -52 -16 L -44 -58 L -14 -32 C -4 -36, 6 -36, 16 -32 L 46 -58 L 54 -16 C 64 16, 42 52, 0 54 C -42 52, -64 16, -52 -16 Z" strokeWidth="3.2" fill="#F7F3EB" />
            <circle cx="-22" cy="-4" r="10" strokeWidth="2.6" />
            <circle cx="-22" cy="-4" r="3" fill="#0B0D08" />
            <circle cx="22" cy="-4" r="10" strokeWidth="2.6" />
            <circle cx="22" cy="-4" r="3" fill="#0B0D08" />
            <path d="M -7 12 L 7 12 L 0 22 Z" fill="#0B0D08" />
            <path d="M -18 30 L 18 30 M -10 26 L -10 35 M 0 26 L 0 35 M 10 26 L 10 35" strokeWidth="2.2" />
            <g className="ink-twitch">
              <path d="M -38 8 L -78 2 M -40 18 L -80 20 M 38 8 L 78 2 M 40 18 L 80 20" strokeWidth="2.1" />
            </g>
            <text x="-48" y="72" fill="#0B0D08" stroke="none" className="font-mono-code text-[11px] font-bold">
              3/4 ACHE · 1/4 ART
            </text>
          </g>
        )}

        {motif === 'pigeon' && (
          <g transform="translate(160, 108)">
            <path d="M -130 -24 Q 0 -10, 130 -26" strokeWidth="2.4" />
            <g className="ink-sway" style={{ transformOrigin: '0px -18px' }}>
              <path d="M -28 -18 C -20 -46, 26 -44, 34 -14 C 46 -4, 52 14, 34 26 L -22 24 C -40 14, -40 -6, -28 -18 Z" fill="#0B0D08" stroke="none" />
              <circle cx="16" cy="-22" r="6" fill="#F7F3EB" stroke="none" />
              <circle cx="16" cy="-22" r="2.2" fill="#0B0D08" stroke="none" />
              <path d="M 32 -20 L 48 -14 L 34 -8 Z" strokeWidth="2" fill="#F7F3EB" />
              <path d="M -4 -18 L -4 40 M -18 2 L 18 2" stroke="#F7F3EB" strokeWidth="3.5" />
            </g>
            <g className="ink-crawl">
              <circle cx="-72" cy="-20" r="2.6" fill="#0B0D08" />
              <circle cx="-58" cy="-19" r="2.6" fill="#0B0D08" />
              <circle cx="-44" cy="-18" r="2.6" fill="#0B0D08" />
              <circle cx="66" cy="-21" r="2.6" fill="#0B0D08" />
              <circle cx="82" cy="-22" r="2.6" fill="#0B0D08" />
            </g>
            <text x="-52" y="68" fill="#0B0D08" stroke="none" className="font-mono-code text-[11px] font-bold">
              ELECTRIFIED WIRE
            </text>
          </g>
        )}

        {motif === 'snail' && (
          <g transform="translate(160, 114)">
            <circle cx="72" cy="-48" r="22" strokeWidth="2.4" />
            <path d="M 56 -48 L 88 -48 M 72 -64 L 72 -32" strokeWidth="1.6" />
            <path d="M -78 32 C -50 28, -28 34, 18 34 C 54 34, 72 16, 78 -2 C 74 -12, 60 -8, 56 8 C 44 22, -46 24, -78 32 Z" strokeWidth="2.8" fill="#0B0D08" />
            <path d="M 70 -6 L 82 -26 M 62 -4 L 68 -28" strokeWidth="2.2" />
            <circle cx="83" cy="-28" r="3" fill="#0B0D08" />
            <circle cx="68" cy="-30" r="3" fill="#0B0D08" />
            <g className="ink-twitch" style={{ transformOrigin: '-8px -4px' }}>
              <circle cx="-8" cy="-4" r="34" strokeWidth="3" fill="#F7F3EB" />
              <path d="M -8 -4 C 6 -4, 10 10, -4 14 C -22 18, -28 -12, -8 -22 C 16 -30, 26 4, 14 22" strokeWidth="2.5" />
            </g>
            <text x="-88" y="64" fill="#0B0D08" stroke="none" className="font-mono-code text-[11px] font-bold">
              120 KMPH · ORANGE MOON
            </text>
          </g>
        )}

        {motif === 'bike' && (
          <g transform="translate(160, 115)">
            <path d="M -112 36 L 116 34" strokeWidth="2.4" />
            <g className="ink-spin" style={{ transformOrigin: '-54px 16px' }}>
              <circle cx="-54" cy="16" r="24" strokeWidth="3.2" fill="#F7F3EB" />
              <path d="M -76 16 L -32 16 M -54 -6 L -54 38" strokeWidth="1.8" />
            </g>
            <g className="ink-spin" style={{ transformOrigin: '54px 16px' }}>
              <circle cx="54" cy="16" r="24" strokeWidth="3.2" fill="#F7F3EB" />
              <path d="M 32 16 L 76 16 M 54 -6 L 54 38" strokeWidth="1.8" />
            </g>
            <path d="M -54 16 L -12 -22 L 32 -22 L 54 16 M -12 -22 L 6 16 L -54 16 M 24 -36 L 44 -36" strokeWidth="3.2" />
            <path d="M -22 -24 L 18 -24 L 6 -6 Z" fill="#0B0D08" />
            <text x="-66" y="64" fill="#0B0D08" stroke="none" className="font-mono-code text-[11px] font-bold">
              HIGHWAY · CHAI STOP
            </text>
          </g>
        )}

        {motif === 'cinema' && (
          <g transform="translate(160, 112)">
            <rect x="-78" y="-20" width="76" height="50" strokeWidth="3" fill="#0B0D08" />
            <g className="ink-spin" style={{ transformOrigin: '-56px -34px' }}>
              <circle cx="-56" cy="-34" r="18" strokeWidth="2.6" fill="#F7F3EB" />
              <path d="M -70 -34 L -42 -34 M -56 -48 L -56 -20" strokeWidth="2" />
            </g>
            <g className="ink-spin" style={{ transformOrigin: '-16px -36px' }}>
              <circle cx="-16" cy="-36" r="14" strokeWidth="2.6" fill="#F7F3EB" />
              <path d="M -26 -36 L -6 -36 M -16 -46 L -16 -26" strokeWidth="1.8" />
            </g>
            <path d="M -2 4 L 98 -38 M -2 12 L 98 52" strokeWidth="2" strokeDasharray="5 4" />
            <g className="ink-blink" style={{ transformOrigin: '66px 6px' }}>
              <path d="M 30 6 Q 66 -22, 102 6 Q 66 34, 30 6 Z" strokeWidth="2.8" fill="#F7F3EB" />
              <circle cx="66" cy="6" r="9" strokeWidth="2.4" />
              <circle cx="66" cy="6" r="3.5" fill="#0B0D08" />
            </g>
          </g>
        )}

        {motif === 'arch' && (
          <g transform="translate(160, 116)">
            <path d="M -72 44 L -72 -42 L -56 -42 L -54 44 M 54 44 L 56 -42 L 72 -42 L 72 44" strokeWidth="2.8" fill="#F7F3EB" />
            <path d="M -74 -42 Q -64 -66, -54 -42 M 54 -42 Q 64 -66, 74 -42" strokeWidth="2.6" fill="#0B0D08" />
            <path d="M -44 44 L -44 -6 C -44 -42, 44 -42, 44 -6 L 44 44 Z" strokeWidth="3.2" fill="#0B0D08" />
            <path d="M -24 44 L -24 8 C -24 -16, 24 -16, 24 8 L 24 44 Z" fill="#F7F3EB" stroke="none" />
            <g className="ink-sway" style={{ transformOrigin: '0px -6px' }}>
              <path d="M 0 -6 L 0 18" strokeWidth="2.2" />
              <ellipse cx="0" cy="24" rx="8" ry="10" strokeWidth="2.4" fill="#0B0D08" />
            </g>
            <path d="M -104 44 L 104 44" strokeWidth="2.8" />
          </g>
        )}

        {motif === 'moths' && (
          <g transform="translate(160, 106)">
            <path d="M 0 -64 L 0 -30" strokeWidth="2.6" />
            <ellipse cx="0" cy="-10" rx="18" ry="22" strokeWidth="3" fill="#F7F3EB" />
            <path d="M -8 -16 C -2 -2, 2 -2, 8 -16" strokeWidth="2.2" />
            <path d="M -42 -26 L -54 -40 M 42 -26 L 54 -40 M -48 4 L -68 6 M 48 4 L 68 6" strokeWidth="2" />
            <g className="ink-twitch" style={{ transformOrigin: '0px -8px' }}>
              <path d="M -68 -16 Q -56 -32, -46 -14 Q -56 -4, -68 -16 Z" fill="#0B0D08" />
              <path d="M 52 -24 Q 64 -40, 74 -22 Q 64 -12, 52 -24 Z" fill="#0B0D08" />
              <path d="M -48 28 Q -36 12, -26 30 Q -36 40, -48 28 Z" strokeWidth="2.2" fill="#F7F3EB" />
              <path d="M 38 32 Q 50 16, 60 34 Q 50 44, 38 32 Z" fill="#0B0D08" />
            </g>
          </g>
        )}

        {motif === 'code' && (
          <g transform="translate(160, 112)">
            <rect x="-86" y="-44" width="172" height="92" strokeWidth="3" fill="#F7F3EB" />
            <path d="M -86 -22 L 86 -22" strokeWidth="2.2" />
            <circle cx="-70" cy="-33" r="3.5" fill="#0B0D08" />
            <circle cx="-56" cy="-33" r="3.5" fill="#0B0D08" />
            <path d="M -62 6 L -32 18 L -62 30 M -12 30 L 34 30" strokeWidth="3" />
            <g className="ink-blink" style={{ transformOrigin: '46px 18px' }}>
              <rect x="42" y="8" width="11" height="22" fill="#0B0D08" />
            </g>
            <path d="M -64 -6 L 62 -6 M 12 6 L 64 6" strokeWidth="1.8" strokeDasharray="6 4" />
          </g>
        )}

        {motif === 'tamil' && (
          <g transform="translate(160, 114)">
            <rect x="-84" y="-36" width="168" height="84" strokeWidth="2.8" fill="#F7F3EB" />
            <g className="ink-sway" style={{ transformOrigin: '0px -48px' }}>
              <path d="M -32 -36 L -26 -62 L -6 -46 L 6 -66 L 18 -46 L 38 -62 L 44 -36 Z" strokeWidth="2.6" fill="#0B0D08" />
            </g>
            <text x="0" y="14" textAnchor="middle" fill="#0B0D08" stroke="none" className="font-sans-ui text-[30px] font-black">
              தமிழ்
            </text>
            <text x="0" y="38" textAnchor="middle" fill="#0B0D08" stroke="none" className="font-mono-code text-[11px] font-bold">
              ESSAYS · NOTES
            </text>
          </g>
        )}

        {motif === 'tree' && (
          <g transform="translate(160, 118)">
            <path d="M -14 48 L -10 -12 L -46 -44 M 14 48 L 10 -12 L 46 -44 M 0 -10 L 0 -54" strokeWidth="3.5" />
            <rect x="-32" y="-38" width="64" height="40" strokeWidth="2.6" fill="#F7F3EB" />
            <path d="M -38 -38 L 0 -64 L 38 -38 Z" fill="#0B0D08" />
            <g className="ink-sway" style={{ transformOrigin: '-46px -14px' }}>
              <path d="M -46 -14 L -46 24" strokeWidth="2" />
              <circle cx="-46" cy="28" r="6" fill="#0B0D08" />
            </g>
          </g>
        )}

        {(motif === 'crown' || motif === 'figure') && (
          <g transform="translate(160, 116)">
            <g className="ink-sway" style={{ transformOrigin: '0px 10px' }}>
              <path
                d="M -24 -12 C -28 -36, 28 -36, 24 -12 C 42 -16, 62 -32, 82 -52 L 90 -36 L 60 6 L 26 16 L 28 56 L -28 56 L -26 16 L -60 6 L -90 -36 L -82 -52 C -62 -32, -42 -16, -24 -12 Z"
                fill="#0B0D08"
                stroke="none"
              />
              <circle cx="-9" cy="-20" r="5" fill="#F7F3EB" stroke="none" />
              <circle cx="9" cy="-20" r="5" fill="#F7F3EB" stroke="none" />
              <path d="M 0 2 L 0 48 M -18 24 L 18 24" stroke="#F7F3EB" strokeWidth="4" />
            </g>
            <path d="M -40 -48 L -28 -70 L -8 -54 L 0 -74 L 8 -54 L 28 -70 L 40 -48" strokeWidth="2.4" />
          </g>
        )}

        {/* Bottom baseline & arrow scribble */}
        <path d="M 18 192 L 298 190" strokeWidth="2" />
        <text x="18" y="184" fill="#0B0D08" stroke="none" className="font-mono-code text-[10px] font-bold">
          {post.date} · {post.readingTimeMinutes}M
        </text>
        <text x="298" y="184" textAnchor="end" fill="#0B0D08" stroke="none" className="font-mono-code text-[10px] font-bold">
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
