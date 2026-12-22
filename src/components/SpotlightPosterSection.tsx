import { ArrowRight, ArrowUpRight, BookOpen, Download, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { type MutableRefObject, useEffect, useRef, useState } from 'react';
import type { BlogPost } from '../types/blog.ts';
import type { MirrorPrintMode, SharedRisoMotion } from './MirrorPrintStage.tsx';

export interface SpotlightFeatureLink {
  label: string;
  url: string;
  tag?: string;
}

export interface SpotlightPosterItem {
  id: string;
  label: string;
  quote: string;
  caption: string;
  stackedWords: [string, string, string];
  footerScript: string;
  targetPost?: BlogPost;
  repoUrl?: string;
  liveUrl?: string;
  featureLinks?: SpotlightFeatureLink[];
  pdfUrl?: string;
  pdfDownloadName?: string;
  pdfMeta?: string;
  coverImageUrl?: string;
  coverImageAlt?: string;
  halftoneIndex?: number;
}

const ASSET_BASE_PREFIX = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

function resolveSpotlightAssetUrl(url?: string): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('./')) return `${ASSET_BASE_PREFIX}${url.slice(2)}`;
  if (url.startsWith('/')) return `${ASSET_BASE_PREFIX}${url.slice(1)}`;
  return `${ASSET_BASE_PREFIX}${url}`;
}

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

    // Higher-density halftone matrix for crisp print-plate fidelity
    const cols = 92;
    const rows = 76;
    const buf = document.createElement('canvas');
    buf.width = cols;
    buf.height = rows;
    const bctx = buf.getContext('2d', { willReadFrequently: true })!;

    let rafId = 0;
    let last = performance.now();
    let elapsed = 0;
    let sx = 0;
    let sy = 0;
    let isVisible = true;
    let lastCssW = 0;
    let lastCssH = 0;

    const resize = () => {
      const container = canvas.parentElement ?? canvas;
      const rect = container.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return;
      if (Math.abs(rect.width - lastCssW) < 1 && Math.abs(rect.height - lastCssH) < 1) return;
      lastCssW = rect.width;
      lastCssH = rect.height;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.min(1600, Math.max(280, Math.round(rect.width * dpr)));
      const nextH = Math.min(960, Math.max(240, Math.round(rect.height * dpr)));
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

    const draw = (now: number) => {
      const dt = Math.max(0, Math.min((now - last) / 1000, 0.05));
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
      const gazeX = ptr.active ? sx * 2.8 : shared ? shared.lookX * 0.55 : 0;
      const gazeY = ptr.active ? sy * 1.9 : shared ? shared.lookY * 0.42 : 0;

      // 1. Render shaded grayscale subject onto sampling buffer
      bctx.fillStyle = '#FFFFFF';
      bctx.fillRect(0, 0, cols, rows);

      const idx = indexRef.current % 5;
      const cx = cols * 0.5;
      const cy = rows * 0.5;

      bctx.save();
      if (idx === 0) {
        // 01: STORESYNC — Twin Counter POS Terminals Syncing Over Local Wi-Fi LAN
        bctx.translate(cx + sx * 1.8, cy + sy * 1.4);

        const termGrad = bctx.createLinearGradient(-32, -22, 32, 24);
        termGrad.addColorStop(0, '#444444');
        termGrad.addColorStop(0.55, '#141414');
        termGrad.addColorStop(1, '#000000');
        bctx.fillStyle = termGrad;

        // Left & right counter registers
        bctx.beginPath();
        bctx.roundRect(-34, -12, 22, 28, 3);
        bctx.roundRect(12, -12, 22, 28, 3);
        bctx.fill();

        // Bright screens inside counters
        bctx.fillStyle = '#EAEAEA';
        bctx.fillRect(-30, -8, 14, 11);
        bctx.fillRect(16, -8, 14, 11);

        // Receipt / batch rows on counters
        bctx.fillStyle = '#0F0F0F';
        bctx.fillRect(-28, -5, 10, 2);
        bctx.fillRect(-28, -1, 7, 2);
        bctx.fillRect(18, -5, 10, 2);
        bctx.fillRect(18, -1, 8, 2);

        // Local SQLite / LAN sync pulse arcs between counters
        for (let w = 0; w < 3; w++) {
          const r = 6 + ((elapsed * 10 + w * 6) % 18);
          bctx.strokeStyle = `rgba(0,0,0,${Math.max(0.25, 1 - r / 20)})`;
          bctx.lineWidth = 1.9;
          bctx.beginPath();
          bctx.arc(0, -14, r * 0.65, Math.PI * 1.15, Math.PI * 1.85);
          bctx.stroke();
        }

        bctx.fillStyle = '#000000';
        bctx.beginPath();
        bctx.arc(0, -14, 3.2, 0, Math.PI * 2);
        bctx.fill();
      } else if (idx === 1) {
        // 02: SHOPCAST — Hanging Counter Display Frame & Steady Signal Pulse
        bctx.translate(cx + sx * 1.8, cy + sy * 1.5);
        bctx.rotate(Math.sin(elapsed * 0.75) * 0.025 + sx * 0.025);

        const bezelGrad = bctx.createLinearGradient(-32, -24, 32, 24);
        bezelGrad.addColorStop(0, '#505050');
        bezelGrad.addColorStop(0.5, '#121212');
        bezelGrad.addColorStop(1, '#000000');
        bctx.fillStyle = bezelGrad;
        bctx.beginPath();
        bctx.roundRect(-33, -23, 66, 42, 4);
        bctx.fill();
        bctx.fillRect(-6, 19, 12, 11);
        bctx.fillRect(-18, 28, 36, 4);

        bctx.fillStyle = '#EFEFEF';
        bctx.fillRect(-28, -18, 56, 32);

        // Live counter display bars
        bctx.fillStyle = '#0D0D0D';
        for (let b = 0; b < 6; b++) {
          const bh = 8 + Math.abs(Math.sin(elapsed * 2.1 + b * 0.85)) * 15;
          bctx.fillRect(-22 + b * 8, 8 - bh, 5, bh);
        }
        bctx.fillRect(-22, -13, 30, 3);
      } else if (idx === 2) {
        // 03: OTTRAIKAL (MONOLITH) — Standing Stone Slab, Crosshairs & Orbiting Plates
        bctx.translate(cx + sx * 2.0, cy + sy * 1.4);

        const monoGrad = bctx.createLinearGradient(-15, -30, 15, 30);
        monoGrad.addColorStop(0, '#6A6A6A');
        monoGrad.addColorStop(0.42, '#1A1A1A');
        monoGrad.addColorStop(1, '#000000');
        bctx.fillStyle = monoGrad;
        bctx.beginPath();
        bctx.roundRect(-13, -30, 26, 58, 2);
        bctx.fill();

        // Chiseled light slice inside monolith
        bctx.fillStyle = '#E8E8E8';
        bctx.fillRect(-8, -23, 4, 42);

        // Viewfinder corner brackets
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 2.0;
        bctx.beginPath();
        bctx.moveTo(-29, -20);
        bctx.lineTo(-29, -29);
        bctx.lineTo(-20, -29);
        bctx.moveTo(20, -29);
        bctx.lineTo(29, -29);
        bctx.lineTo(29, -20);
        bctx.moveTo(-29, 20);
        bctx.lineTo(-29, 29);
        bctx.lineTo(-20, 29);
        bctx.moveTo(20, 29);
        bctx.lineTo(29, 29);
        bctx.lineTo(29, 20);
        bctx.stroke();

        // Orbiting curated visual fragments
        for (let m = 0; m < 4; m++) {
          const a = elapsed * 0.95 + m * (Math.PI * 0.5);
          const mx = Math.cos(a) * 32;
          const my = Math.sin(a) * 20;
          bctx.fillStyle = '#000000';
          bctx.fillRect(mx - 2.4, my - 2.4, 4.8, 4.8);
        }
      } else if (idx === 3) {
        // 04: CRIBWATCH — Night-Vision Nursery Aperture Eye & Encrypted WSS Waves
        bctx.translate(cx + sx * 2.2, cy + sy * 1.6);

        const bodyGrad = bctx.createLinearGradient(-22, -26, 22, 28);
        bodyGrad.addColorStop(0, '#5A5A5A');
        bodyGrad.addColorStop(0.55, '#141414');
        bodyGrad.addColorStop(1, '#000000');
        bctx.fillStyle = bodyGrad;
        bctx.beginPath();
        bctx.arc(0, -4, 24, 0, Math.PI * 2);
        bctx.fill();
        bctx.fillRect(-10, 19, 20, 11);

        const lensGrad = bctx.createRadialGradient(-3, -6, 2, 0, -4, 18);
        lensGrad.addColorStop(0, '#F5F5F5');
        lensGrad.addColorStop(0.7, '#C2C2C2');
        lensGrad.addColorStop(1, '#444444');
        bctx.fillStyle = lensGrad;
        bctx.beginPath();
        bctx.arc(0, -4, 17, 0, Math.PI * 2);
        bctx.fill();

        // Synced aperture eye
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 2.3;
        bctx.beginPath();
        bctx.moveTo(-11, -4);
        bctx.quadraticCurveTo(0, -13 + blinkAmt * 13, 11, -4);
        bctx.quadraticCurveTo(0, 5 - blinkAmt * 5, -11, -4);
        bctx.stroke();

        if (blinkAmt < 0.72) {
          bctx.fillStyle = '#000000';
          bctx.beginPath();
          bctx.arc(gazeX, -4 + gazeY, 3.6, 0, Math.PI * 2);
          bctx.fill();
        }

        // WSS signal arcs
        for (let r = 0; r < 2; r++) {
          const rad = 28 + ((elapsed * 8 + r * 5) % 10);
          bctx.strokeStyle = '#000000';
          bctx.lineWidth = 1.6;
          bctx.beginPath();
          bctx.arc(0, -4, rad, -0.55, 0.55);
          bctx.arc(0, -4, rad, Math.PI - 0.55, Math.PI + 0.55);
          bctx.stroke();
        }
      } else {
        // 05: MOCKPOET — Open Literary Reading Book, Inked Stanzas & Bookmark Ribbon
        bctx.translate(cx + sx * 1.8, cy + 2 + sy * 1.4);
        const tilt = Math.sin(elapsed * 0.7) * 0.03 + sx * 0.03;
        bctx.rotate(tilt);

        // Heavy cover & page thickness shadow
        const coverGrad = bctx.createLinearGradient(-34, -22, 34, 24);
        coverGrad.addColorStop(0, '#444444');
        coverGrad.addColorStop(0.5, '#121212');
        coverGrad.addColorStop(1, '#000000');
        bctx.fillStyle = coverGrad;
        bctx.beginPath();
        bctx.roundRect(-34, -20, 68, 44, 3);
        bctx.fill();

        // Left & right open pages
        const leftPage = bctx.createLinearGradient(-30, 0, 0, 0);
        leftPage.addColorStop(0, '#DCDCDC');
        leftPage.addColorStop(0.85, '#F5F5F5');
        leftPage.addColorStop(1, '#777777');
        bctx.fillStyle = leftPage;
        bctx.beginPath();
        bctx.moveTo(-30, -17);
        bctx.quadraticCurveTo(-15, -21, -1, -15);
        bctx.lineTo(-1, 19);
        bctx.quadraticCurveTo(-15, 14, -30, 18);
        bctx.closePath();
        bctx.fill();

        const rightPage = bctx.createLinearGradient(0, 0, 30, 0);
        rightPage.addColorStop(0, '#777777');
        rightPage.addColorStop(0.18, '#F4F4F4');
        rightPage.addColorStop(1, '#CFCFCF');
        bctx.fillStyle = rightPage;
        bctx.beginPath();
        bctx.moveTo(1, -15);
        bctx.quadraticCurveTo(15, -21, 30, -17);
        bctx.lineTo(30, 18);
        bctx.quadraticCurveTo(15, 14, 1, 19);
        bctx.closePath();
        bctx.fill();

        // Printed ink blocks & bookmark ribbon swaying gently
        bctx.fillStyle = '#181818';
        for (let lineY = -10; lineY <= 8; lineY += 4.2) {
          bctx.fillRect(-25, lineY, 19, 1.8);
          bctx.fillRect(6, lineY, 18, 1.8);
        }
        const ribbonWave = Math.sin(elapsed * 1.9) * 3.5 + sx * 2.5;
        bctx.strokeStyle = '#000000';
        bctx.lineWidth = 2.2;
        bctx.beginPath();
        bctx.moveTo(0, 18);
        bctx.quadraticCurveTo(ribbonWave * 0.5, 26, ribbonWave, 31);
        bctx.stroke();
      }
      bctx.restore();

      const img = bctx.getImageData(0, 0, cols, rows).data;

      // 2. Render pure black-and-white halftone dot/cross matrix
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(0, 0, w, h);

      const cell = Math.min((w - 24) / cols, (h - 24) / rows);
      const ox = (w - cols * cell) * 0.5;
      const oy = (h - rows * cell) * 0.5;
      const boilSeed = mode === 'boil' ? Math.floor(elapsed * 12) : 0;

      ctx.fillStyle = '#0A0C08';

      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const pIdx = (r * cols + c) * 4;
          const lum = img[pIdx] / 255;
          let darkness = 1 - lum;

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
          const d = Math.max(0, Math.min(1, darkness + (bayer - 0.5) * 0.22));

          if (d < 0.11) continue;

          const x = ox + c * cell;
          const y = oy + r * cell;
          const half = cell * 0.5;

          if (d > 0.85) {
            ctx.fillRect(x, y, cell * 0.95, cell * 0.95);
          } else if (d > 0.54) {
            const arm = cell * 0.92;
            const thick = Math.max(1.15, cell * 0.32);
            ctx.fillRect(x + (cell - thick) * 0.5, y + (cell - arm) * 0.5, thick, arm);
            ctx.fillRect(x + (cell - arm) * 0.5, y + (cell - thick) * 0.5, arm, thick);
          } else if (d > 0.28) {
            const rad = cell * (0.2 + d * 0.34);
            ctx.beginPath();
            ctx.arc(x + half, y + half, rad, 0, Math.PI * 2);
            ctx.fill();
          } else {
            const dot = Math.max(1.1, cell * 0.22);
            ctx.fillRect(x + half - dot * 0.5, y + half - dot * 0.5, dot, dot);
          }
        }
      }

      ctx.restore();
    };

    const scheduleNext = () => {
      if (!rafId && isVisible && !document.hidden) {
        last = performance.now();
        rafId = requestAnimationFrame(loop);
      }
    };

    const loop = (now: number) => {
      rafId = 0;
      if (!isVisible || document.hidden) return;
      draw(now);
      scheduleNext();
    };

    const io = new IntersectionObserver(
      (entries) => {
        isVisible = Boolean(entries[0]?.isIntersecting);
        if (isVisible) {
          scheduleNext();
        } else if (rafId) {
          cancelAnimationFrame(rafId);
          rafId = 0;
        }
      },
      { rootMargin: '120px' }
    );
    io.observe(canvas);

    const onVisibilityChange = () => {
      if (!document.hidden && isVisible) {
        scheduleNext();
      } else if (document.hidden && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    };
    document.addEventListener('visibilitychange', onVisibilityChange);

    // Draw initial frame immediately, then loop while visible
    draw(performance.now());
    scheduleNext();

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRafId);
      ro.disconnect();
      io.disconnect();
      document.removeEventListener('visibilitychange', onVisibilityChange);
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
      className="absolute inset-0 w-full h-full block cursor-crosshair"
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
  const [pdfModalItem, setPdfModalItem] = useState<SpotlightPosterItem | null>(null);
  const current = spotlights[activeNote] || spotlights[0];
  const currentPdfResolved = resolveSpotlightAssetUrl(current.pdfUrl);

  useEffect(() => {
    if (!pdfModalItem) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setPdfModalItem(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pdfModalItem]);

  return (
    <section
      id="featured-spotlight"
      className="w-full bg-[#FFFFFF] text-[#0A0C08] border-b-2 border-[#0A0C08]"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] bg-[#FFFFFF]">
        {/* CLEAN MONUMENTAL BLACK HEADER BAR + ESSAY SWITCHER */}
        <div className="border-b-2 border-[#0A0C08] px-5 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4 bg-[#0A0C08] text-[#FFFFFF]">
          <div className="flex items-baseline gap-4">
            <span className="font-sans-ui font-black text-2xl sm:text-4xl tracking-[-0.045em] uppercase leading-none">
              01 · SPOTLIGHT
            </span>
            <span className="font-display italic font-black text-xl sm:text-2xl text-[#FFFFFF]/75 tabular-nums">
              0{activeNote + 1} / 0{spotlights.length}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs">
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
                  className={`px-3.5 py-2 border border-[#FFFFFF]/40 font-bold tracking-tight transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    active
                      ? 'bg-[#FFFFFF] text-[#0A0C08] border-[#FFFFFF]'
                      : 'bg-transparent text-[#FFFFFF]/80 hover:text-[#FFFFFF] hover:border-[#FFFFFF]'
                  }`}
                >
                  0{idx + 1}. {item.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* MAIN B&W EDITORIAL SPLIT: MONUMENTAL TYPOGRAPHY + UNOBSTRUCTED HALFTONE PLATE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-b-2 border-[#0A0C08]">
          {/* Left Stage: Clean High-Contrast Quote, Stacked Towering Display Words & Direct Action */}
          <div className="lg:col-span-7 p-6 sm:p-10 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] flex flex-col justify-between gap-8">
            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.22 }}
                className="space-y-7"
              >
                <div className="flex items-center justify-between font-mono-code text-xs font-bold text-[#0A0C08]/65 border-b border-[#0A0C08]/20 pb-3">
                  <span>{current.label.toUpperCase()}</span>
                  {current.targetPost && (
                    <span className="tabular-nums">
                      {current.targetPost.displayDate} · {current.targetPost.readingTimeMinutes} min read
                    </span>
                  )}
                </div>

                {/* Stacked Oversized Monolithic Display Trio */}
                <div className="select-none space-y-0.5 pt-1">
                  {current.stackedWords.map((word, wIdx) => (
                    <span
                      key={word}
                      className={`block tracking-[-0.055em] leading-[0.82] ${
                        wIdx === 1
                          ? 'font-display italic font-black lowercase text-[clamp(3.6rem,7.2vw,6.4rem)] pl-6 sm:pl-12'
                          : 'font-sans-ui font-black uppercase text-[clamp(3.2rem,6.4vw,5.6rem)] text-[#0A0C08]'
                      }`}
                      style={
                        wIdx === 1
                          ? {
                              color: 'transparent',
                              WebkitTextStroke: '1.8px #0A0C08',
                            }
                          : undefined
                      }
                    >
                      {word}
                    </span>
                  ))}
                </div>

                {/* Clean Pull Quote (Unobstructed, Zero Horizontal Scanlines) */}
                <blockquote className="font-display italic font-bold text-2xl sm:text-3xl lg:text-[34px] leading-[1.18] tracking-tight text-[#0A0C08] max-w-2xl">
                  &ldquo;{current.quote}&rdquo;
                </blockquote>
              </motion.div>
            </AnimatePresence>

            <div className="pt-6 border-t-2 border-[#0A0C08] flex flex-wrap items-end justify-between gap-5">
              <p className="font-sans-ui text-base sm:text-lg text-[#0A0C08]/75 leading-relaxed max-w-lg">
                {current.caption}
              </p>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                {current.liveUrl && (
                  <a
                    href={current.liveUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 bg-[#F21B0D] text-[#0A0C08] border-2 border-[#0A0C08] font-sans-ui text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Open Live App</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.3]" />
                  </a>
                )}

                {current.repoUrl && (
                  <a
                    href={current.repoUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-4 py-3 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>GitHub Repo</span>
                    <ArrowUpRight className="w-4 h-4 stroke-[2.2]" />
                  </a>
                )}

                {current.pdfUrl && (
                  <>
                    <button
                      type="button"
                      onClick={() => setPdfModalItem(current)}
                      className="inline-flex items-center gap-2 px-5 py-3 bg-[#F21B0D] text-[#0A0C08] border-2 border-[#0A0C08] font-sans-ui text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <BookOpen className="w-4 h-4 stroke-[2.3]" />
                      <span>Read Book PDF (138p)</span>
                    </button>

                    <a
                      href={currentPdfResolved}
                      download={current.pdfDownloadName || 'book.pdf'}
                      className="inline-flex items-center gap-2 px-4 py-3 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                    >
                      <Download className="w-4 h-4 stroke-[2.2]" />
                      <span>Download PDF</span>
                    </a>
                  </>
                )}

                {current.targetPost && (
                  <button
                    type="button"
                    onClick={() => onOpenPost(current.targetPost!)}
                    className="inline-flex items-center gap-2.5 px-6 py-3 bg-[#0A0C08] text-[#FFFFFF] font-sans-ui text-xs sm:text-sm font-black uppercase tracking-wider hover:bg-[#0A0C08]/80 transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Read Essay</span>
                    <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                  </button>
                )}
              </div>
            </div>
          </div>

          {/* Right Stage: Large Interactive Pure Black & White Halftone Plate OR Editorial Feature Plate */}
          <div className="lg:col-span-5 p-6 sm:p-8 flex flex-col justify-between bg-[#FFFFFF]">
            <div className="flex items-center justify-between font-mono-code text-[11px] font-bold text-[#0A0C08]/55">
              <span>PLATE 0{activeNote + 1}</span>
              <span>{current.coverImageUrl ? 'EDITORIAL ILLUSTRATION' : 'HALFTONE STUDY'}</span>
            </div>

            {current.coverImageUrl ? (
              <div className="relative w-full h-[300px] sm:h-[360px] lg:h-[420px] my-3 overflow-hidden border-2 border-[#0A0C08] bg-[#F7F3EB]">
                <img
                  src={resolveSpotlightAssetUrl(current.coverImageUrl)}
                  alt={current.coverImageAlt || current.label}
                  referrerPolicy="no-referrer"
                  className="w-full h-full object-cover block"
                />
              </div>
            ) : (
              <div className="relative w-full h-[300px] sm:h-[360px] lg:h-[420px] my-3 overflow-hidden bg-[#FFFFFF]">
                <HalftoneSpotlightCanvas
                  activeIndex={current.halftoneIndex ?? activeNote}
                  printMode={printMode}
                  syncPulse={syncPulse}
                  sharedMotionRef={sharedMotionRef}
                  onPulse={onPulse}
                />
              </div>
            )}

            <div className="flex items-center justify-between font-mono-code text-[11px] font-bold text-[#0A0C08]/55 border-t border-[#0A0C08]/15 pt-2.5 gap-3">
              <span className="truncate">{current.targetPost?.title || current.label}</span>
              <span className="tabular-nums shrink-0">{current.targetPost?.year || 2026}</span>
            </div>
          </div>
        </div>

        {/* BOTTOM MONUMENTAL BLACK CLOSER BAND & FEATURE STUB */}
        <div className="px-5 sm:px-10 py-5 bg-[#0A0C08] text-[#FFFFFF] space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div className="font-sans-ui font-black tracking-[-0.045em] leading-[0.88] text-[clamp(2rem,5vw,4.4rem)] text-[#FFFFFF]">
              {current.footerScript}
            </div>
            <span className="font-mono-code text-xs font-bold uppercase text-[#FFFFFF]/65 tabular-nums">
              CLUELESS MAN · 0{activeNote + 1}/0{spotlights.length}
            </span>
          </div>

          {current.featureLinks && current.featureLinks.length > 0 && (
            <div className="pt-4 border-t border-[#FFFFFF]/20 flex flex-wrap items-center justify-between gap-3">
              <span className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D] shrink-0">
                Available Features · Direct Links
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {current.featureLinks.map((feat) => (
                  <a
                    key={`${current.id}-${feat.label}`}
                    href={feat.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#FFFFFF]/35 bg-[#FFFFFF]/5 text-[#FFFFFF] hover:bg-[#F21B0D] hover:text-[#0A0C08] hover:border-[#F21B0D] font-mono-code text-[11px] font-bold uppercase transition-colors whitespace-nowrap"
                  >
                    <span>{feat.label}</span>
                    {feat.tag && <span className="opacity-65">· {feat.tag}</span>}
                    <ArrowUpRight className="w-3 h-3 stroke-[2.2]" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>

      {/* 138-PAGE BOOK PDF READER MODAL */}
      {pdfModalItem?.pdfUrl && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="138-Page PDF Manuscript Reader"
          className="fixed inset-0 z-50 bg-[#0A0C08]/88 p-3 sm:p-6 flex items-center justify-center"
          onClick={() => setPdfModalItem(null)}
        >
          <div
            className="w-full max-w-6xl h-[90dvh] bg-[#FFFFFF] border-2 border-[#0A0C08] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 sm:px-6 py-3.5 bg-[#0A0C08] text-[#FFFFFF] border-b-2 border-[#0A0C08] flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                  {pdfModalItem.pdfMeta || '138 PAGES · PDF MANUSCRIPT'}
                </p>
                <h3 className="font-display italic font-bold text-xl sm:text-2xl truncate">
                  {pdfModalItem.targetPost?.title || pdfModalItem.label}
                </h3>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <a
                  href={resolveSpotlightAssetUrl(pdfModalItem.pdfUrl)}
                  download={pdfModalItem.pdfDownloadName || 'book.pdf'}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#F21B0D] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#FFFFFF] transition-colors whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Download PDF</span>
                </a>
                <button
                  type="button"
                  onClick={() => setPdfModalItem(null)}
                  aria-label="Close PDF reader"
                  className="p-2 border border-[#FFFFFF]/40 text-[#FFFFFF] hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="flex-1 bg-[#F7F3EB]">
              <iframe
                src={resolveSpotlightAssetUrl(pdfModalItem.pdfUrl)}
                title={pdfModalItem.targetPost?.title || '138-Page Book PDF'}
                className="w-full h-full border-0 block"
              />
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
