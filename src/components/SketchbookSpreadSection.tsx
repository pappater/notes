import { ArrowUpRight } from 'lucide-react';
import { Suspense, lazy, useEffect, useId, useMemo, useRef, useState } from 'react';
import type { BlogPost } from '../types/blog.ts';

const InkNotesGenerator = lazy(() =>
  import('./InkNotesGenerator.tsx').then((m) => ({ default: m.InkNotesGenerator }))
);

interface InkHotspot {
  id: string;
  label: string;
  note: string;
  xPct: number;
  yPct: number;
  post?: BlogPost;
}

function findHint(posts: BlogPost[], hint: string): BlogPost | undefined {
  const lower = hint.toLowerCase();
  return posts.find(
    (p) => p.id.toLowerCase().includes(lower) || p.title.toLowerCase().includes(lower)
  );
}

export function SketchbookSpreadSection({
  posts,
  onOpenPost,
}: {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
}) {
  const uid = useId().replace(/:/g, '');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const lastPtRef = useRef<{ x: number; y: number } | null>(null);
  const [hasUserInk, setHasUserInk] = useState(false);
  const [activeId, setActiveId] = useState<string>('figure');
  const [mode, setMode] = useState<'wall' | 'generator'>('wall');

  const hotspots: InkHotspot[] = useMemo(
    () => [
      {
        id: 'cat',
        label: 'CAT HEAD · 3/4 ACHE',
        note: 'Cat Head — "Thinking nothing is what the cat’s head is about. Eventually the pain occupies 3/4, the remaining 1/4 urges to draw."',
        xPct: 16,
        yPct: 18,
        post: findHint(posts, 'cat-head') || posts[0],
      },
      {
        id: 'pigeon',
        label: 'PIGEON · WIRE & ANTS',
        note: 'Dead Pigeon — "Caught on the wire, electrified... big black ants army crowded in zillions."',
        xPct: 79,
        yPct: 14,
        post: findHint(posts, 'dead-pigeon') || posts[1],
      },
      {
        id: 'figure',
        label: 'IN TRANSIT · FIGURE',
        note: 'Black and White — "Nothing can be created or destroyed; it has been in transit for millions of years."',
        xPct: 48,
        yPct: 44,
        post: findHint(posts, 'black-and-white') || posts[2],
      },
      {
        id: 'sambar',
        label: 'VEL TALKIES · SAMBAR',
        note: 'Sambar Sadham — "Poondi lake looks like a fully drunken man... Vel Talkies painted yellow below Lakshmi statue."',
        xPct: 14,
        yPct: 54,
        post: findHint(posts, 'sambar-sadham') || posts[3],
      },
      {
        id: 'yogyam',
        label: 'யோக்கியம் இல்லை',
        note: 'யாருமே யோக்கியம் இல்லை — "Always the idea will be perfect, action imperfect."',
        xPct: 86,
        yPct: 37,
        post: findHint(posts, 'yogyam-illai') || posts[4],
      },
      {
        id: 'snail',
        label: 'SNAIL · 120 KMPH',
        note: 'The Snail — "The moon was orange, and no one knew who painted it. Why is this crossing the road now?"',
        xPct: 24,
        yPct: 85,
        post: findHint(posts, 'the-snail') || posts[5],
      },
      {
        id: 'eye',
        label: 'MONSOON · EYE',
        note: 'But UGLY — "Thousands get high on the white light and dance in the rain until sunrise."',
        xPct: 60,
        yPct: 71,
        post: findHint(posts, 'but-ugly') || posts[6],
      },
      {
        id: 'skull',
        label: 'NEEDLE · SHADOW',
        note: 'The Girl with the Needle — "The world is a horrible place. But we need to believe it is not so."',
        xPct: 77,
        yPct: 58,
        post: findHint(posts, 'girl-with-the-needle') || posts[7],
      },
      {
        id: 'git',
        label: 'GIT HOOKS · CLUELESS',
        note: 'Automating with Git Hooks & Archive of a Clueless Man — midnight shell scribbles & pre-commit ink.',
        xPct: 46,
        yPct: 83,
        post: findHint(posts, 'automating-with-git-hooks') || posts[8],
      },
    ],
    [posts]
  );

  const activeSpot = hotspots.find((h) => h.id === activeId) || hotspots[2];

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(300, Math.floor(rect.width * dpr));
      const nextH = Math.max(300, Math.floor(rect.height * dpr));
      if (canvas.width !== nextW) canvas.width = nextW;
      if (canvas.height !== nextH) canvas.height = nextH;
    };
    resize();

    let resizeRafId = 0;
    const ro = new ResizeObserver(() => {
      cancelAnimationFrame(resizeRafId);
      resizeRafId = requestAnimationFrame(resize);
    });
    ro.observe(canvas.parentElement ?? canvas);
    return () => {
      cancelAnimationFrame(resizeRafId);
      ro.disconnect();
    };
  }, []);

  const drawInkSegment = (clientX: number, clientY: number) => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const x = (clientX - rect.left) * dpr;
    const y = (clientY - rect.top) * dpr;

    if (!lastPtRef.current) {
      lastPtRef.current = { x, y };
      return;
    }

    ctx.save();
    ctx.strokeStyle = '#0B0D08';
    ctx.lineWidth = 2.4 * dpr;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPtRef.current.x, lastPtRef.current.y);
    ctx.lineTo(x, y);
    ctx.stroke();
    ctx.restore();

    lastPtRef.current = { x, y };
    if (!hasUserInk) setHasUserInk(true);
  };

  const clearUserInk = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasUserInk(false);
  };

  return (
    <section
      id="ink-notes"
      aria-label="Field Sketchbook Wall"
      className="w-full bg-[#F7F3EB] text-[#0B0D08] border-b-2 border-[#0B0D08]"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0B0D08]">
        <div className="px-5 sm:px-10 py-6 border-b-2 border-[#0B0D08] flex flex-wrap items-end justify-between gap-4 bg-[#F7F3EB]">
          <div className="space-y-1">
            <span className="font-mono-code text-xs tracking-[0.18em] text-[#C93322]">
              03 · Margin Sketchbook &amp; Converter
            </span>
            <h2 className="font-sans-ui font-black uppercase text-[clamp(2.5rem,5.4vw,4.8rem)] leading-[0.88] tracking-[-0.045em] text-[#0B0D08]">
              Unfiltered Ink Notes
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-3 font-mono-code text-xs text-[#0B0D08]/75">
            {mode === 'wall' && (
              <span className="hidden sm:inline">Drag anywhere to sketch · Click ink notes to inspect</span>
            )}
            {mode === 'wall' && hasUserInk && (
              <button
                type="button"
                onClick={clearUserInk}
                className="px-2.5 py-1 border border-[#0B0D08] hover:bg-[#0B0D08] hover:text-[#F7F3EB] transition-colors cursor-pointer"
              >
                Clear Sketch
              </button>
            )}

            <div className="flex items-center border-2 border-[#0B0D08] bg-[#FFFFFF]">
              <button
                type="button"
                onClick={() => setMode('wall')}
                className={`px-3.5 py-2 font-bold whitespace-nowrap cursor-pointer transition-colors ${
                  mode === 'wall'
                    ? 'bg-[#0B0D08] text-[#FFFFFF]'
                    : 'text-[#0B0D08] hover:bg-[#EFECE3]'
                }`}
              >
                Ink Wall
              </button>
              <button
                type="button"
                onClick={() => setMode('generator')}
                className={`px-3.5 py-2 font-bold whitespace-nowrap cursor-pointer transition-colors border-l-2 border-[#0B0D08] ${
                  mode === 'generator'
                    ? 'bg-[#C93322] text-[#FFFFFF]'
                    : 'text-[#0B0D08] hover:bg-[#EFECE3]'
                }`}
              >
                Paste &amp; Convert to Image
              </button>
            </div>
          </div>
        </div>

        {mode === 'generator' ? (
          <div className="[&>div]:border-0">
            <Suspense
              fallback={
                <div className="p-10 text-center font-mono-code text-xs uppercase font-bold text-[#0B0D08]/60">
                  Loading converter...
                </div>
              }
            >
              <InkNotesGenerator posts={posts} />
            </Suspense>
          </div>
        ) : (
          <div className="relative w-full bg-[#F7F3EB] overflow-hidden select-none">
        <svg
          viewBox="0 0 1200 800"
          fill="none"
          aria-hidden="true"
          className="w-full h-auto block"
        >
          <defs>
            <filter id={`raw-ink-${uid}`} x="-4%" y="-4%" width="108%" height="108%">
              <feTurbulence type="fractalNoise" baseFrequency="0.045" numOctaves="2" result="noise" />
              <feDisplacementMap in="SourceGraphic" in2="noise" scale="2.2" xChannelSelector="R" yChannelSelector="G" />
            </filter>
          </defs>

          <g filter={`url(#raw-ink-${uid})`} stroke="#0B0D08" strokeLinecap="round" strokeLinejoin="round">
            {/* TOP LEFT: CROSS + POONDI / CAT HEAD SKETCH */}
            <path d="M 48 48 L 48 122 M 24 76 L 74 76" strokeWidth="4.5" />
            <text x="16" y="150" fill="#0B0D08" stroke="none" className="font-mono-code text-[13px] font-bold" transform="rotate(-11 16 150)">
              30 SAMBAR /
            </text>
            <text x="16" y="168" fill="#0B0D08" stroke="none" className="font-mono-code text-[13px] font-bold" transform="rotate(-11 16 168)">
              POONDI LAKE
            </text>

            {/* CAPPED PROFILE HEAD LEFT */}
            <path d="M 34 216 C 38 188, 78 188, 84 216 L 102 216 L 82 224 C 82 252, 38 256, 34 224 Z" strokeWidth="2.8" />
            <circle cx="51" cy="220" r="4" strokeWidth="2.2" />
            <circle cx="68" cy="220" r="4" strokeWidth="2.2" />
            <path d="M 34 229 C 44 230, 52 240, 48 252 L 34 246 Z" fill="#0B0D08" />

            {/* FRAMED PANEL: CAT HEAD + 3/4 ACHE 1/4 ART + RADIO-HEAD */}
            <path d="M 114 20 L 112 332 M 348 16 L 350 336" strokeWidth="2.6" />
            <path d="M 118 48 L 344 44 M 116 118 L 346 116" strokeWidth="2.2" />
            <text x="134" y="76" fill="#0B0D08" stroke="none" className="font-mono-code text-[14px] font-bold">
              3/4 WISDOM TOOTH
            </text>
            <text x="134" y="98" fill="#0B0D08" stroke="none" className="font-mono-code text-[14px] font-bold">
              1/4 URGE TO DRAW
            </text>

            {/* ANIMATED CAT HEAD WITH TWITCHING WHISKERS */}
            <rect x="136" y="130" width="186" height="114" strokeWidth="3.2" />
            <path d="M 188 180 L 194 146 L 214 164 L 228 142 L 242 164 L 262 146 L 268 180 Z" strokeWidth="3" />
            <g className="ink-twitch" style={{ transformOrigin: '228px 182px' }}>
              <path d="M 176 178 L 146 172 M 176 188 L 144 192 M 280 178 L 310 172 M 280 188 L 312 192" strokeWidth="2.3" />
            </g>
            <text x="150" y="226" fill="#0B0D08" stroke="none" className="font-sans-ui text-[30px] font-black tracking-wide">
              CAT HEAD
            </text>
            <path d="M 126 266 C 180 252, 260 250, 334 258 C 338 282, 240 292, 126 286 Z" fill="#0B0D08" />

            {/* VEL TALKIES & X-MN */}
            <path d="M 134 342 L 214 338 L 212 434 L 134 434 Z" strokeWidth="2.2" />
            <path d="M 140 348 L 208 428 M 208 348 L 140 428" strokeWidth="2.4" />
            <path d="M 226 342 L 306 342 L 266 428 Z" strokeWidth="3" />
            <text x="252" y="386" fill="#0B0D08" stroke="none" className="font-sans-ui text-[32px] font-black">
              V
            </text>
            <text x="228" y="328" fill="#0B0D08" stroke="none" className="font-mono-code text-[15px] font-bold">
              VEL TALKIES
            </text>

            {/* TOP CENTER: CLUELESS ARCHIVE / CHARMINAR / CRIBWATCH */}
            <text x="456" y="54" fill="#0B0D08" stroke="none" className="font-sans-ui text-[32px] font-black tracking-[0.12em]">
              CLUELESS
            </text>
            <path d="M 450 64 L 678 52" strokeWidth="3" />
            <text x="382" y="118" fill="#0B0D08" stroke="none" className="font-mono-code text-[24px] font-bold">
              JAWADU
            </text>
            <rect x="370" y="26" width="52" height="44" strokeWidth="2.2" />
            <text x="378" y="58" fill="#0B0D08" stroke="none" className="font-mono-code text-[22px] font-bold">
              66
            </text>

            <path d="M 380 142 L 620 130 M 384 184 L 620 174" strokeWidth="2.4" />
            <path d="M 416 144 L 414 182 M 446 142 L 444 180 M 482 140 L 480 178 M 522 138 L 520 176" strokeWidth="2.4" />
            <ellipse cx="478" cy="212" rx="68" ry="26" strokeWidth="2.5" />
            <text x="428" y="218" fill="#0B0D08" stroke="none" className="font-mono-code text-[16px] font-bold">
              CHARMINAR
            </text>

            {/* MASKED PORTRAIT CENTER-RIGHT */}
            <path d="M 605 186 L 780 176 L 774 328 L 614 334 Z" strokeWidth="3" />
            <path d="M 618 202 L 664 202 L 642 232 L 666 254 L 630 278 Z" fill="#0B0D08" />
            <circle cx="716" cy="222" r="22" strokeWidth="3.2" />
            <circle cx="716" cy="222" r="6" fill="#0B0D08" />
            <path d="M 632 308 L 748 302 M 652 292 L 652 320 M 684 292 L 684 320 M 716 292 L 716 320" strokeWidth="2.8" />

            {/* TOP RIGHT: DEAD PIGEON ON ELECTRIFIED WIRE + CRAWLING ANTS */}
            <path d="M 810 74 Q 980 58, 1175 78" strokeWidth="2.6" />
            <g className="ink-sway" style={{ transformOrigin: '945px 68px' }}>
              <path d="M 920 68 C 928 42, 972 44, 980 72 C 992 82, 996 102, 978 110 L 924 108 C 908 98, 908 78, 920 68 Z" fill="#0B0D08" stroke="none" />
              <circle cx="964" cy="64" r="5" fill="#F7F3EB" stroke="none" />
              <path d="M 944 68 L 944 124 M 932 88 L 964 88" stroke="#F7F3EB" strokeWidth="3.5" />
            </g>
            {/* Crawling black ants along the wire */}
            <g className="ink-crawl">
              <circle cx="848" cy="70" r="3.2" fill="#0B0D08" />
              <circle cx="868" cy="69" r="3.2" fill="#0B0D08" />
              <circle cx="888" cy="68" r="3.2" fill="#0B0D08" />
              <circle cx="1018" cy="70" r="3.2" fill="#0B0D08" />
              <circle cx="1038" cy="71" r="3.2" fill="#0B0D08" />
            </g>
            <text x="1062" y="54" fill="#0B0D08" stroke="none" className="font-mono-code text-[16px] font-bold">
              120 KMPH
            </text>
            <text x="1068" y="108" fill="#0B0D08" stroke="none" className="font-mono-code text-[15px] font-bold">
              JELLY EYES
            </text>

            {/* RAISED HAND & YOGYAM ILLAI TAMIL SCRIBBLES */}
            <path d="M 940 205 L 936 118 L 954 114 L 964 166 L 978 104 L 994 106 L 996 164 L 1014 110 L 1030 116 L 1022 174 L 1044 134 L 1058 144 L 1036 210 Z" strokeWidth="2.8" />
            <text x="1068" y="184" fill="#0B0D08" stroke="none" className="font-sans-ui text-[20px] font-black">
              யோக்கியம்
            </text>
            <text x="1068" y="210" fill="#0B0D08" stroke="none" className="font-sans-ui text-[20px] font-black">
              இல்லை
            </text>
            <text x="1068" y="232" fill="#0B0D08" stroke="none" className="font-mono-code text-[12px] font-bold">
              IDEA PERFECT
            </text>

            {/* ANIMAL / BULL SKULL RIGHT */}
            <path d="M 860 326 C 858 292, 900 264, 962 272 C 1028 282, 1056 320, 1040 364 C 1022 406, 956 410, 910 382 C 882 368, 862 356, 860 326 Z" strokeWidth="3.5" fill="#F7F3EB" />
            <path d="M 946 270 L 924 236 L 964 258 M 998 280 L 1026 244 L 1024 290" strokeWidth="3" />
            <circle cx="964" cy="316" r="14" strokeWidth="2.8" />
            <circle cx="966" cy="316" r="4" fill="#0B0D08" />
            <circle cx="1018" cy="316" r="13" strokeWidth="2.8" />
            <circle cx="1018" cy="316" r="4" fill="#0B0D08" />
            <path d="M 884 342 L 884 358 M 902 342 L 902 358" strokeWidth="3.2" />

            {/* CENTRAL RAISED-ARMS BLACK SILHOUETTE FIGURE (GENTLE BREATH/SWAY) */}
            <g className="ink-sway" style={{ transformOrigin: '558px 500px' }}>
              <path
                d="M 498 446 C 482 404, 520 368, 566 376 C 608 384, 622 418, 608 456 C 632 452, 668 424, 712 378 L 700 342 L 716 336 L 732 368 L 748 326 L 764 332 L 754 370 L 784 340 L 798 352 L 768 384 L 800 374 L 804 392 L 748 416 C 698 452, 654 494, 622 508 L 626 604 L 604 612 L 602 586 L 584 614 L 566 592 L 548 618 L 532 590 L 512 612 L 498 594 L 504 510 C 442 496, 368 468, 304 422 L 266 446 L 256 432 L 284 402 L 242 396 L 244 380 L 286 382 L 260 352 L 274 340 L 306 374 L 298 334 L 316 332 L 328 386 C 384 428, 444 452, 498 446 Z"
                fill="#0B0D08"
                stroke="none"
              />
              <circle cx="534" cy="414" r="11" fill="#F7F3EB" stroke="none" />
              <circle cx="536" cy="414" r="4" fill="#0B0D08" stroke="none" />
              <circle cx="582" cy="414" r="11" fill="#F7F3EB" stroke="none" />
              <circle cx="580" cy="414" r="4" fill="#0B0D08" stroke="none" />
              <path d="M 556 426 L 552 442 L 562 442 Z" fill="#F7F3EB" stroke="none" />
              <path d="M 558 476 L 556 590 M 506 534 L 614 528" stroke="#F7F3EB" strokeWidth="9" />
            </g>

            {/* RADIATING HALO & CROSSED WORD */}
            <path d="M 484 358 C 520 338, 594 338, 634 360" strokeWidth="2.8" />
            <path d="M 520 318 L 516 296 M 552 310 L 552 286 M 586 312 L 592 290 M 622 324 L 634 304" strokeWidth="2.4" />
            <text x="536" y="330" fill="#0B0D08" stroke="none" className="font-mono-code text-[19px] font-bold" transform="rotate(14 536 330)">
              MONSOON
            </text>
            <path d="M 516 314 L 656 352 M 526 302 L 642 362" strokeWidth="2.6" />

            {/* LEFT SKELETAL FIGURE + CROWN + DRISHTI NOTE */}
            <text x="16" y="376" fill="#0B0D08" stroke="none" className="font-mono-code text-[18px] font-bold">
              DRISHTI /
            </text>
            <text x="16" y="398" fill="#0B0D08" stroke="none" className="font-mono-code text-[17px] font-bold">
              BOMMAI
            </text>
            <path d="M 78 446 L 86 410 L 116 428 L 136 404 L 154 428 L 180 410 L 186 446 Z" strokeWidth="2.6" />
            <path d="M 102 520 C 100 472, 166 468, 174 514 C 194 524, 214 568, 188 614 L 222 688 L 194 696 L 164 624 L 132 694 L 106 688 L 128 604 C 96 592, 86 554, 102 520 Z" strokeWidth="3" />
            <path d="M 122 534 L 166 532 M 124 552 L 168 550 M 126 570 L 164 568" strokeWidth="2.5" />

            {/* RIGHT SKULL DOOR & COIL WIRE */}
            <rect x="816" y="454" width="184" height="200" strokeWidth="2.4" fill="#F7F3EB" />
            <ellipse cx="904" cy="508" rx="34" ry="38" strokeWidth="2.6" />
            <circle cx="890" cy="498" r="8" strokeWidth="2.2" />
            <circle cx="918" cy="498" r="8" strokeWidth="2.2" />
            <path d="M 884 526 L 924 526 M 884 536 L 924 536 M 894 518 L 894 542 M 904 518 L 904 542 M 914 518 L 914 542" strokeWidth="2" />
            <path d="M 1000 500 C 1034 504, 1044 526, 1020 536 C 1044 544, 1048 566, 1024 576 C 1048 584, 1054 606, 1030 618 C 1056 626, 1062 648, 1038 662" strokeWidth="2.4" />

            {/* BLINKING WATCHING EYE + SHOPCAST / GIT HOOKS SCRIBBLE */}
            <text x="646" y="544" fill="#0B0D08" stroke="none" className="font-mono-code text-[24px] font-bold tracking-wider">
              CRIBWATCH
            </text>
            <g className="ink-blink" style={{ transformOrigin: '706px 598px' }}>
              <path d="M 652 598 Q 706 566, 760 598 Q 706 630, 652 598 Z" strokeWidth="2.6" fill="#F7F3EB" />
              <circle cx="706" cy="598" r="10" strokeWidth="2.4" />
              <circle cx="706" cy="598" r="3.5" fill="#0B0D08" />
            </g>
            <path d="M 672 574 L 668 562 M 706 566 L 706 552 M 740 574 L 746 562 M 672 622 L 668 634 M 706 630 L 706 644 M 740 622 L 746 634" strokeWidth="2" />

            <text x="436" y="646" fill="#0B0D08" stroke="none" className="font-sans-ui text-[28px] font-black tracking-wide">
              GIT-HOOKS©
            </text>
            <path d="M 432 636 L 614 632" strokeWidth="2.5" />

            {/* BOTTOM LEFT: THE SNAIL + ORANGE MOON + SPINNING WHEEL */}
            <text x="34" y="688" fill="#0B0D08" stroke="none" className="font-mono-code text-[16px] font-bold">
              ORANGE MOON · SNAIL
            </text>
            <circle cx="112" cy="738" r="24" strokeWidth="2.8" fill="#F7F3EB" />
            <path d="M 112 738 C 122 738, 124 748, 112 750 C 98 752, 94 732, 110 724 C 128 718, 134 742, 124 756" strokeWidth="2.2" />
            <path d="M 218 748 C 228 712, 276 700, 344 714 C 362 720, 384 738, 396 752 L 210 756 Z" strokeWidth="3" fill="#F7F3EB" />
            <g className="ink-spin" style={{ transformOrigin: '256px 758px' }}>
              <circle cx="256" cy="758" r="13" strokeWidth="3" fill="#F7F3EB" />
              <path d="M 244 758 L 268 758 M 256 746 L 256 770" strokeWidth="1.8" />
            </g>
            <g className="ink-spin" style={{ transformOrigin: '352px 758px' }}>
              <circle cx="352" cy="758" r="13" strokeWidth="3" fill="#F7F3EB" />
              <path d="M 340 758 L 364 758 M 352 746 L 352 770" strokeWidth="1.8" />
            </g>

            {/* BOTTOM RIGHT BLACK PROFILE SILHOUETTE + CROWN */}
            <g className="ink-twitch" style={{ transformOrigin: '1070px 720px' }}>
              <path
                d="M 936 798 C 930 738, 956 672, 1020 658 C 1094 642, 1178 664, 1188 718 C 1192 740, 1166 750, 1126 750 C 1152 756, 1170 768, 1176 798 Z"
                fill="#0B0D08"
                stroke="none"
              />
              <ellipse cx="1096" cy="694" rx="14" ry="5" fill="#F7F3EB" stroke="none" />
              <path d="M 1038 734 L 1162 732 L 1158 748 L 1044 748 Z" fill="#F7F3EB" stroke="none" />
              <path d="M 1062 732 L 1062 748 M 1084 732 L 1084 748 M 1106 732 L 1106 748 M 1128 732 L 1128 748" stroke="#0B0D08" strokeWidth="2.8" />
            </g>

            <path d="M 862 674 L 876 626 L 908 654 L 932 620 L 952 654 L 986 626 L 992 674 Z" strokeWidth="2.8" />
            <text x="998" y="680" fill="#0B0D08" stroke="none" className="font-mono-code text-[22px] font-bold">
              SHOPCAST
            </text>
          </g>
        </svg>

        {/* LIVE INTERACTIVE INK SCRIBBLE LAYER */}
        <canvas
          ref={canvasRef}
          onPointerDown={(e) => {
            drawingRef.current = true;
            lastPtRef.current = null;
            drawInkSegment(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            drawInkSegment(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
            lastPtRef.current = null;
          }}
          onPointerLeave={() => {
            drawingRef.current = false;
            lastPtRef.current = null;
          }}
          className="absolute inset-0 z-10 w-full h-full cursor-crosshair"
        />

        {/* CLICKABLE INK HOTSPOT ANCHORS */}
        {hotspots.map((spot) => {
          const active = spot.id === activeId;
          return (
            <button
              key={spot.id}
              type="button"
              onClick={() => setActiveId(spot.id)}
              style={{ left: `${spot.xPct}%`, top: `${spot.yPct}%` }}
              aria-label={`Select sketch ${spot.label}`}
              className={`absolute z-20 -translate-x-1/2 -translate-y-1/2 px-2 py-0.5 font-mono-code text-[10px] font-bold border border-[#0B0D08] transition-all cursor-pointer whitespace-nowrap ${
                active
                  ? 'bg-[#C93322] text-[#F7F3EB] scale-105'
                  : 'bg-[#F7F3EB]/92 text-[#0B0D08] hover:bg-[#0B0D08] hover:text-[#F7F3EB]'
              }`}
            >
              {spot.label}
            </button>
          );
        })}

        {/* PINNED ESSAY CALLOUT BAR INSIDE SKETCHBOOK MARGIN */}
        <div className="relative z-20 border-t-2 border-[#0B0D08] bg-[#F7F3EB] px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-0.5 min-w-0">
            <span className="font-mono-code text-[11px] font-bold text-[#C93322]">
              {activeSpot.label}
            </span>
            <p className="font-sans-ui text-sm sm:text-base font-medium text-[#0B0D08]">
              {activeSpot.note}
            </p>
          </div>

          {activeSpot.post && (
            <button
              type="button"
              onClick={() => onOpenPost(activeSpot.post!)}
              className="inline-flex items-center gap-2 px-3.5 py-2 bg-[#0B0D08] text-[#F7F3EB] font-mono-code text-xs font-bold hover:bg-[#C93322] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Read &ldquo;{activeSpot.post.title}&rdquo;</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
        </div>
        )}
      </div>
    </section>
  );
}
