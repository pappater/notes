import { ArrowDown, ArrowRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import type { BlogPost } from '../types/blog.ts';
import type { MirrorPrintMode, SharedRisoMotion } from './MirrorPrintStage.tsx';

export interface SpotlightPosterItem {
  id: string;
  label: string;
  quote: string;
  caption: string;
  stackedWords: [string, string, string];
  footerScript: string;
  targetPost?: BlogPost;
}

const SPINE_GLYPH_PAIRS: [string, string][] = [
  ['இ', 'டை'],
  ['வெ', 'ளி'],
  ['நி', 'னை'],
  ['வு', 'க'],
  ['ம', 'ழை'],
  ['தி', 'ரை'],
  ['ஒ', 'ளி'],
  ['வ', 'ரி'],
  ['க', 'தை'],
  ['ப', 'ய'],
  ['ண', 'ம்'],
  ['தா', 'ள்'],
];

const BAYER_4X4 = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5],
];

function HalftoneSpotlightCanvas({
  activeIndex,
  printMode,
  syncPulse,
  sharedMotionRef,
  onPulse,
}: {
  activeIndex: number;
  printMode: MirrorPrintMode;
  syncPulse: number;
  sharedMotionRef?: MutableRefObject<SharedRisoMotion>;
  onPulse?: () => void;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const indexRef = useRef(activeIndex);
  const modeRef = useRef(printMode);
  const pulseRef = useRef(0);
  const pointerRef = useRef({ x: 0, y: 0, active: false });

  useEffect(() => {
    indexRef.current = activeIndex;
    pulseRef.current = 1.0;
  }, [activeIndex]);

  useEffect(() => {
    modeRef.current = printMode;
    pulseRef.current = 1.0;
  }, [printMode]);

  useEffect(() => {
    if (syncPulse > 0) {
      pulseRef.current = 1.0;
    }
  }, [syncPulse]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    // Low-res buffer for real-time cross-hatched halftone sampling
    const cols = 74;
    const rows = 54;
    const buf = document.createElement('canvas');
    buf.width = cols;
    buf.height = rows;
    const bctx = buf.getContext('2d', { willReadFrequently: true })!;

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let sx = 0;
    let sy = 0;

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(240, Math.floor(rect.height * dpr));
    };
    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(canvas);

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      const mode = modeRef.current;
      const speed = mode === 'reverie' ? 0.6 : mode === 'misprint' ? 1.25 : 1.0;
      if (!prefersReduced) {
        elapsed += dt * speed;
      }

      pulseRef.current *= Math.exp(-dt * 2.5);
      const pulse = pulseRef.current;

      const ptr = pointerRef.current;
      const tx = ptr.active ? ptr.x : 0;
      const ty = ptr.active ? ptr.y : 0;
      sx += (tx - sx) * (1 - Math.exp(-dt * 7));
      sy += (ty - sy) * (1 - Math.exp(-dt * 7));

      const shared = sharedMotionRef?.current;
      const blinkAmt = shared ? shared.blinkAmt : 0;
      const gazeX = ptr.active ? sx * 2.4 : shared ? shared.lookX * 0.45 : 0;
      const gazeY = ptr.active ? sy * 1.6 : shared ? shared.lookY * 0.35 : 0;

      // 1. Render shaded grayscale subject onto low-res sampling buffer
      bctx.fillStyle = '#FFFFFF';
      bctx.fillRect(0, 0, cols, rows);

      const idx = indexRef.current % 4;
      const cx = cols * 0.5;
      const cy = rows * 0.5;

      bctx.save();
      if (idx === 0) {
        // 01: BLACK & WHITE — Halftone Hand Mirror & Lockstep Blinking Eye
        bctx.translate(cx + sx * 2, cy - 2 + sy * 1.4);
        bctx.rotate(Math.sin(elapsed * 0.85) * 0.05 + sx * 0.06);

        // Mirror rim & handle
        const grad = bctx.createLinearGradient(0, -22, 0, 22);
        grad.addColorStop(0, '#555555');
        grad.addColorStop(1, '#000000');
        bctx.fillStyle = grad;
        bctx.beginPath();
        bctx.roundRect(-15, -20, 30, 32, 7);
        bctx.fill();
        bctx.fillRect(-3.2, 11, 6.4, 14);

        // Inner mirror plate
        const faceGrad = bctx.createLinearGradient(0, -16, 0, 9);
        faceGrad.addColorStop(0, '#EBEBEB');
        faceGrad.addColorStop(1, '#999999');
        bctx.fillStyle = faceGrad;
        bctx.beginPath();
        bctx.roundRect(-11.5, -16.5, 23, 25, 5);
        bctx.fill();

        // Eye contour + iris + synced blink
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 2.0;
        bctx.beginPath();
        bctx.moveTo(-8.5, -4);
        bctx.quadraticCurveTo(0, -11 + blinkAmt * 11, 8.5, -4);
        bctx.quadraticCurveTo(0, 3 - blinkAmt * 3, -8.5, -4);
        bctx.stroke();

        if (blinkAmt < 0.72) {
          bctx.fillStyle = '#000000';
          bctx.beginPath();
          bctx.arc(gazeX, -4 + gazeY, 2.7, 0, Math.PI * 2);
          bctx.fill();
        }
      } else if (idx === 1) {
        // 02: CHARMINAR MEMORY — Halftone Arch, Minarets & Swinging Lantern
        const archGrad = bctx.createLinearGradient(0, 4, 0, rows - 4);
        archGrad.addColorStop(0, '#888888');
        archGrad.addColorStop(0.55, '#333333');
        archGrad.addColorStop(1, '#000000');
        bctx.fillStyle = archGrad;

        // Twin minarets
        bctx.fillRect(cx - 21, 10, 5.5, 38);
        bctx.fillRect(cx + 15.5, 10, 5.5, 38);
        bctx.beginPath();
        bctx.arc(cx - 18.25, 9.5, 3.2, 0, Math.PI * 2);
        bctx.arc(cx + 18.25, 9.5, 3.2, 0, Math.PI * 2);
        bctx.fill();

        // Central arch mass
        bctx.beginPath();
        bctx.roundRect(cx - 14, 16, 28, 32, [14, 14, 0, 0]);
        bctx.fill();

        // Carved arch opening
        bctx.fillStyle = '#EFEFEF';
        bctx.beginPath();
        bctx.roundRect(cx - 8, 25, 16, 23, [8, 8, 0, 0]);
        bctx.fill();

        // Swinging lantern
        const sway = Math.sin(elapsed * 2.0) * 3.5 + sx * 3.0;
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 1.4;
        bctx.beginPath();
        bctx.moveTo(cx, 25);
        bctx.lineTo(cx + sway, 33);
        bctx.stroke();

        bctx.fillStyle = '#000000';
        bctx.beginPath();
        bctx.arc(cx + sway, 35.5, 3.0, 0, Math.PI * 2);
        bctx.fill();
      } else if (idx === 2) {
        // 03: MONSOON MOTHS — Halftone Cerebral Profile & Orbiting Moths (signature reference homage)
        const brainGrad = bctx.createLinearGradient(cx - 6, 7, cx + 6, 46);
        brainGrad.addColorStop(0, '#DCDCDC');
        brainGrad.addColorStop(0.42, '#787878');
        brainGrad.addColorStop(0.78, '#1A1A1A');
        brainGrad.addColorStop(1, '#000000');
        bctx.fillStyle = brainGrad;

        // Frontal, parietal, occipital lobe silhouette
        bctx.beginPath();
        bctx.ellipse(cx - 1, cy - 3, 21, 14.5, -0.08, 0, Math.PI * 2);
        bctx.fill();

        // Cerebellum & stem
        bctx.beginPath();
        bctx.ellipse(cx + 7.5, cy + 12, 8.2, 6.2, -0.15, 0, Math.PI * 2);
        bctx.fill();

        // Sulci folds (light & dark grooves)
        bctx.strokeStyle = '#111111';
        bctx.lineWidth = 1.8;
        bctx.beginPath();
        bctx.moveTo(cx - 13, cy + 1);
        bctx.quadraticCurveTo(cx - 2, cy - 2, cx + 10, cy - 7);
        bctx.moveTo(cx - 6, cy - 15);
        bctx.quadraticCurveTo(cx - 3, cy - 5, cx - 10, cy + 5);
        bctx.moveTo(cx + 5, cy - 14);
        bctx.quadraticCurveTo(cx + 4, cy - 3, cx + 12, cy + 4);
        bctx.stroke();

        // Orbiting moths
        for (let m = 0; m < 3; m++) {
          const a = elapsed * (1.25 + m * 0.25) + m * 2.1;
          const mx = cx + Math.cos(a) * 26;
          const my = cy + Math.sin(a * 1.3) * 16;
          bctx.fillStyle = '#000000';
          bctx.beginPath();
          bctx.arc(mx, my, 2.2, 0, Math.PI * 2);
          bctx.fill();
        }
      } else {
        // 04: THE GIRL WITH THE NEEDLE — Twin Reels, Projection Beam & Blinking Eye
        const reelGrad = bctx.createLinearGradient(0, 8, 0, 44);
        reelGrad.addColorStop(0, '#7A7A7A');
        reelGrad.addColorStop(1, '#000000');
        bctx.fillStyle = reelGrad;

        // Twin reels
        bctx.beginPath();
        bctx.arc(cx - 16, cy - 9, 8.2, 0, Math.PI * 2);
        bctx.arc(cx - 4, cy - 11, 6.4, 0, Math.PI * 2);
        bctx.fill();

        // Projector housing
        bctx.fillRect(cx - 22, cy - 1, 20, 14);

        // Projection cone
        const coneGrad = bctx.createLinearGradient(cx - 2, cy + 6, cx + 28, cy + 6);
        coneGrad.addColorStop(0, '#222222');
        coneGrad.addColorStop(1, '#D5D5D5');
        bctx.fillStyle = coneGrad;
        bctx.beginPath();
        bctx.moveTo(cx - 2, cy + 5);
        bctx.lineTo(cx + 28, cy - 13);
        bctx.lineTo(cx + 28, cy + 21);
        bctx.closePath();
        bctx.fill();

        // Synced eye inside cone
        const ex = cx + 15;
        const ey = cy + 4;
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 1.9;
        bctx.beginPath();
        bctx.moveTo(ex - 7.5, ey);
        bctx.quadraticCurveTo(ex, ey - 6.5 + blinkAmt * 6.5, ex + 7.5, ey);
        bctx.quadraticCurveTo(ex, ey + 6.5 - blinkAmt * 6.5, ex - 7.5, ey);
        bctx.stroke();

        if (blinkAmt < 0.72) {
          bctx.fillStyle = '#000000';
          bctx.beginPath();
          bctx.arc(ex + gazeX * 0.7, ey + gazeY * 0.7, 2.3, 0, Math.PI * 2);
          bctx.fill();
        }
      }
      bctx.restore();

      const img = bctx.getImageData(0, 0, cols, rows).data;

      // 2. Render crisp black halftone cross-hatch matrix on acid-chartreuse field
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#C4F800';
      ctx.fillRect(0, 0, w, h);

      const cell = Math.min((w - 24) / cols, (h - 20) / rows);
      const ox = (w - cols * cell) * 0.5;
      const oy = (h - rows * cell) * 0.5;
      const boilSeed = mode === 'boil' ? Math.floor(elapsed * 12) : 0;

      ctx.fillStyle = '#0A0C08';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pIdx = (r * cols + c) * 4;
          const lum = img[pIdx] / 255;
          let darkness = 1 - lum;

          // Pointer ripple + pulse shockwave in halftone field
          const nx = (c / cols) * 2 - 1;
          const ny = (r / rows) * 2 - 1;
          const distPtr = Math.hypot(nx - sx, ny - sy);
          if (ptr.active) {
            darkness += Math.sin(distPtr * 14 - elapsed * 5) * Math.exp(-distPtr * 2.5) * 0.16;
          }
          if (pulse > 0.03) {
            const rWave = (1 - pulse) * 1.4;
            darkness += Math.exp(-Math.pow((distPtr - rWave) * 10, 2)) * pulse * 0.35;
          }
          if (boilSeed > 0) {
            darkness += Math.sin(c * 3.1 + r * 2.7 + boilSeed) * 0.05;
          }

          const bayer = (BAYER_4X4[r & 3][c & 3] + 0.5) / 16;
          const d = Math.max(0, Math.min(1, darkness + (bayer - 0.5) * 0.24));

          if (d < 0.12) continue;

          const x = ox + c * cell;
          const y = oy + r * cell;
          const half = cell * 0.5;

          if (d > 0.84) {
            ctx.fillRect(x, y, cell * 0.96, cell * 0.96);
          } else if (d > 0.52) {
            // Iconic pixel cross '+' texture from the reference brain
            const arm = cell * 0.92;
            const thick = Math.max(1.2, cell * 0.34);
            ctx.fillRect(x + (cell - thick) * 0.5, y + (cell - arm) * 0.5, thick, arm);
            ctx.fillRect(x + (cell - arm) * 0.5, y + (cell - thick) * 0.5, arm, thick);
          } else if (d > 0.28) {
            const rad = cell * (0.22 + d * 0.34);
            ctx.beginPath();
            ctx.arc(x + half, y + half, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const dot = Math.max(1.2, cell * 0.24);
            ctx.fillRect(x + half - dot * 0.5, y + half - dot * 0.5, dot, dot);
          }
        }
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [sharedMotionRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - r.left) / Math.max(1, r.width)) * 2 - 1,
          y: ((e.clientY - r.top) / Math.max(1, r.height)) * 2 - 1,
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      onPointerDown={() => {
        pulseRef.current = 1.0;
        onPulse?.();
      }}
      className="w-full h-full block cursor-crosshair"
    />
  );
}

export function SpotlightPosterSection({
  spotlights,
  activeNote,
  onSelectNote,
  onOpenPost,
  printMode,
  syncPulse,
  sharedMotionRef,
  onPulse,
}: {
  spotlights: SpotlightPosterItem[];
  activeNote: number;
  onSelectNote: (idx: number) => void;
  onOpenPost: (post: BlogPost) => void;
  printMode: MirrorPrintMode;
  syncPulse: number;
  sharedMotionRef?: MutableRefObject<SharedRisoMotion>;
  onPulse?: () => void;
}) {
  const current = spotlights[activeNote] || spotlights[0];
  const [circlePulse, setCirclePulse] = useState(false);

  useEffect(() => {
    if (syncPulse <= 0) return;
    setCirclePulse(true);
    const t = window.setTimeout(() => setCirclePulse(false), 320);
    return () => window.clearTimeout(t);
  }, [syncPulse]);

  return (
    <section
      id="featured-spotlight"
      className="w-full bg-[#C4F800] text-[#0A0C08] border-y-2 border-[#0A0C08] py-8 sm:py-12 px-4 sm:px-8"
    >
      <div className="max-w-[1440px] mx-auto border-2 border-[#0A0C08] bg-[#C4F800]">
        <div className="grid grid-cols-1 lg:grid-cols-[92px_1fr]">
          {/* LEFT VERTICAL GLYPH SPINE + 3 STACKED CIRCLES */}
          <aside className="border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] flex lg:flex-col justify-between">
            <div className="grid grid-cols-6 sm:grid-cols-12 lg:grid-cols-2 divide-x divide-[#0A0C08] border-b-0 lg:border-b-2 border-[#0A0C08] flex-1 lg:flex-none">
              {SPINE_GLYPH_PAIRS.map(([a, b], idx) => (
                <div key={`${a}-${idx}`} className="contents">
                  <span className="h-9 lg:h-11 flex items-center justify-center border-b border-[#0A0C08] font-sans-ui text-sm sm:text-base font-black select-none">
                    {a}
                  </span>
                  <span className="h-9 lg:h-11 flex items-center justify-center border-b border-[#0A0C08] font-sans-ui text-sm sm:text-base font-black select-none">
                    {b}
                  </span>
                </div>
              ))}
            </div>

            <div className="hidden lg:flex flex-col items-center justify-end gap-3 py-5 px-2">
              {[0, 1, 2].map((dotIdx) => {
                const filled = circlePulse && dotIdx === activeNote % 3;
                return (
                  <button
                    key={dotIdx}
                    type="button"
                    aria-label={`Spotlight pulse marker ${dotIdx + 1}`}
                    onClick={() => {
                      onSelectNote((activeNote + 1) % spotlights.length);
                      onPulse?.();
                    }}
                    className={`w-14 h-14 rounded-full border-[2.5px] border-[#0A0C08] transition-colors cursor-pointer ${
                      filled ? 'bg-[#0A0C08]' : 'bg-transparent hover:bg-[#0A0C08]/15'
                    }`}
                  />
                );
              })}
            </div>
          </aside>

          {/* RIGHT MAIN POSTER FIELD */}
          <div className="flex flex-col min-w-0">
            {/* TOP RULED NOTEBOOK HEADER */}
            <div className="border-b-2 border-[#0A0C08]">
              <div className="border-b-2 border-[#0A0C08] px-4 py-2.5 flex flex-wrap items-center justify-between gap-3 font-sans-ui text-xs">
                <span className="font-black tracking-[0.12em] uppercase">
                  01 · Spotlight Excerpts
                </span>
                <div className="flex flex-wrap items-center gap-1.5">
                  {spotlights.map((item, idx) => {
                    const active = idx === activeNote;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          onSelectNote(idx);
                          onPulse?.();
                        }}
                        className={`px-3 py-1 border-2 border-[#0A0C08] font-extrabold tracking-tight transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#0A0C08] text-[#C4F800]'
                            : 'bg-transparent text-[#0A0C08] hover:bg-[#0A0C08]/10'
                        }`}
                      >
                        0{idx + 1}. {item.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="px-4 sm:px-6 py-3.5">
                <AnimatePresence mode="wait">
                  <motion.blockquote
                    key={current.id}
                    initial={{ opacity: 0, y: 6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: -6 }}
                    transition={{ duration: 0.22 }}
                    className="font-sans-ui font-black text-xl sm:text-2xl lg:text-[30px] uppercase tracking-[-0.015em] leading-[1.46] text-[#0A0C08]"
                    style={{
                      backgroundImage:
                        'repeating-linear-gradient(to bottom, transparent 0, transparent calc(1.46em - 2px), #0A0C08 calc(1.46em - 2px), #0A0C08 1.46em)',
                    }}
                  >
                    &ldquo;{current.quote}&rdquo; &nbsp;(&nbsp;{String(activeNote + 1).padStart(2, '0')} / {String(spotlights.length).padStart(2, '0')}&nbsp;)
                  </motion.blockquote>
                </AnimatePresence>
              </div>
            </div>

            {/* MIDDLE SPLIT: HALFTONE CANVAS + RIGHT HOURGLASS 'X' WEDGE */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border-b-2 border-[#0A0C08]">
              <div className="lg:col-span-8 p-3 sm:p-5 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] h-[300px] sm:h-[370px] flex items-center justify-center">
                <HalftoneSpotlightCanvas
                  activeIndex={activeNote}
                  printMode={printMode}
                  syncPulse={syncPulse}
                  sharedMotionRef={sharedMotionRef}
                  onPulse={onPulse}
                />
              </div>

              <div className="lg:col-span-4 relative min-h-[240px] sm:min-h-[370px] flex flex-col justify-end items-center p-5 overflow-hidden">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 100 100"
                  preserveAspectRatio="none"
                  className="pointer-events-none absolute inset-0 w-full h-full"
                >
                  <line x1="0" y1="0" x2="100" y2="100" stroke="#0A0C08" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                  <line x1="100" y1="0" x2="0" y2="100" stroke="#0A0C08" strokeWidth="2.2" vectorEffect="non-scaling-stroke" />
                </svg>

                <div className="relative z-10 flex flex-col items-center text-center gap-2 bg-[#C4F800]/94 px-3 py-2">
                  <button
                    type="button"
                    onClick={() => {
                      if (current.targetPost) onOpenPost(current.targetPost);
                    }}
                    aria-label="Open highlighted essay"
                    className="w-9 h-9 rounded-full border-2 border-[#0A0C08] flex items-center justify-center hover:bg-[#0A0C08] hover:text-[#C4F800] transition-colors cursor-pointer"
                  >
                    <ArrowDown className="w-4 h-4 stroke-[2.5]" />
                  </button>
                  <p className="font-sans-ui font-black text-xs leading-tight uppercase tracking-wide">
                    IN TRANSIT MONOGRAPH
                    <br />
                    {current.targetPost ? `${current.targetPost.displayDate} · ${current.targetPost.readingTimeMinutes}M` : 'ARCHIVE PLATE'}
                  </p>
                </div>
              </div>
            </div>

            {/* LOWER SPLIT: HORIZONTAL SCANLINE STRIPES + STACKED BLOCK WORDS */}
            <div className="grid grid-cols-1 lg:grid-cols-12 border-b-2 border-[#0A0C08]">
              <div
                className="lg:col-span-7 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] p-5 sm:p-6 min-h-[190px] flex items-center"
                style={{
                  backgroundImage:
                    'repeating-linear-gradient(to bottom, #C4F800 0px, #C4F800 8px, #0A0C08 8px, #0A0C08 16px)',
                }}
              >
                <div className="bg-[#C4F800] border-2 border-[#0A0C08] p-4 space-y-3 max-w-lg">
                  <p className="font-sans-ui text-sm sm:text-base font-bold leading-snug text-[#0A0C08]">
                    {current.caption}
                  </p>
                  {current.targetPost && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(current.targetPost!)}
                      className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A0C08] text-[#C4F800] font-sans-ui text-xs font-black uppercase tracking-wide hover:bg-[#C93322] hover:text-[#F7F3EB] transition-colors cursor-pointer"
                    >
                      <span>Open &ldquo;{current.targetPost.title}&rdquo;</span>
                      <ArrowRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  )}
                </div>
              </div>

              <div className="lg:col-span-5 p-5 sm:p-6 flex flex-col justify-center bg-[#C4F800]">
                <div className="font-sans-ui font-black uppercase tracking-[-0.04em] leading-[0.88] text-[clamp(2.3rem,4.3vw,3.9rem)] text-[#0A0C08] select-none">
                  {current.stackedWords.map((word) => (
                    <span key={word} className="block">
                      {word}
                    </span>
                  ))}
                </div>
              </div>
            </div>

            {/* BOTTOM OVERSIZED DISPLAY STRIP */}
            <div className="px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-4">
              <div className="font-sans-ui font-black tracking-[-0.04em] leading-none text-[clamp(2rem,4.8vw,4.1rem)] text-[#0A0C08]">
                {current.footerScript}
              </div>
              <span className="font-sans-ui font-extrabold text-xs uppercase tracking-widest text-[#0A0C08]">
                Click halftone plate to pulse
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
