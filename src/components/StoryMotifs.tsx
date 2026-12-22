import { type MutableRefObject, useEffect, useId, useRef, useState } from 'react';
import type { MirrorPrintMode, SharedRisoMotion } from './MirrorPrintStage.tsx';

function useReducedMotion() {
  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReduced(mq.matches);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);
  return reduced;
}

function drawHandLine(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  seed: number,
  wobble = 1.6
) {
  const steps = 10;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const env = Math.sin(t * Math.PI);
    const dx = Math.sin(t * 7.3 + seed) * wobble * env;
    const dy = Math.cos(t * 6.1 + seed * 1.4) * wobble * env;
    const x = x1 + (x2 - x1) * t + dx;
    const y = y1 + (y2 - y1) * t + dy;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();
}

function drawHandEllipse(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  seed: number,
  wobble = 1.4,
  fill = false
) {
  const steps = 28;
  ctx.beginPath();
  for (let i = 0; i <= steps; i++) {
    const a = (i / steps) * Math.PI * 2;
    const w = 1 + (Math.sin(a * 3 + seed) * 0.5 + Math.cos(a * 5 + seed * 1.7) * 0.5) * (wobble / Math.max(rx, 8));
    const x = cx + Math.cos(a) * rx * w;
    const y = cy + Math.sin(a) * ry * w;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  if (fill) ctx.fill();
  else ctx.stroke();
}

/**
 * Hand-Drawn Risograph Spotlight Canvas.
 * Reads sharedMotionRef from the hero MirrorPrintStage so its blinking & gaze
 * lockstep 1:1 with the top illustration.
 */
export function TransitSpectrumCanvas({
  activeIndex = 0,
  printMode = 'observant',
  syncPulse = 0,
  sharedMotionRef,
  onPulse,
  className = '',
}: {
  activeIndex?: number;
  printMode?: MirrorPrintMode;
  syncPulse?: number;
  sharedMotionRef?: MutableRefObject<SharedRisoMotion>;
  onPulse?: () => void;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const pointerRef = useRef({ x: 0, y: 0, active: false });
  const pulseRef = useRef(0);
  const modeRef = useRef<MirrorPrintMode>(printMode);
  const indexRef = useRef(activeIndex);

  useEffect(() => {
    modeRef.current = printMode;
    pulseRef.current = 1.0;
  }, [printMode]);

  useEffect(() => {
    indexRef.current = activeIndex;
    pulseRef.current = 1.0;
  }, [activeIndex]);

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

    let rafId = 0;
    let time = 0;
    let last = performance.now();
    let sx = 0;
    let sy = 0;

    const particles = Array.from({ length: 24 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      angle: Math.random() * Math.PI * 2,
      speed: 0.4 + Math.random() * 0.8,
      size: 1.8 + Math.random() * 3.0,
      color: i % 3 === 0 ? '#C93322' : i % 3 === 1 ? '#0D4682' : '#D9B611',
    }));

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const nextW = Math.max(320, Math.floor(rect.width * dpr));
      const nextH = Math.max(200, Math.floor(rect.height * dpr));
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
      const idx = indexRef.current % 4;
      const speedScale = mode === 'reverie' ? 0.62 : mode === 'misprint' ? 1.18 : 1.0;

      if (!reducedMotion) {
        time += dt * speedScale;
      }
      pulseRef.current *= Math.exp(-dt * 2.4);
      const pulse = pulseRef.current;

      const p = pointerRef.current;
      const tx = p.active ? p.x : 0;
      const ty = p.active ? p.y : 0;
      sx += (tx - sx) * (1 - Math.exp(-dt * 6));
      sy += (ty - sy) * (1 - Math.exp(-dt * 6));

      // Lockstep blink & gaze from hero MirrorPrintStage when available
      const shared = sharedMotionRef?.current;
      const blinkAmt = shared ? shared.blinkAmt : 0;
      const gazeX = p.active ? sx * 6 : shared ? shared.lookX * 1.1 : sx * 5;
      const gazeY = p.active ? sy * 4 : shared ? shared.lookY * 0.9 : sy * 4;

      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = canvas.width / dpr;
      const h = canvas.height / dpr;
      const cx = w * 0.5;
      const cy = h * 0.48;

      const boilTick = Math.floor(time * 7);
      const boilAmp = mode === 'boil' ? 1.7 : 0.6;
      const misprint = (mode === 'misprint' ? 1.0 : 0.25) * (1 + pulse * 0.8);
      const ox = -sx * 8 * misprint + Math.sin(time * 1.1) * 3.5 * misprint;
      const oy = -sy * 6 * misprint + Math.cos(time * 0.9) * 2.5 * misprint;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, w, h);

      // Warm museum vellum paper plate
      ctx.fillStyle = '#ECE9E0';
      ctx.fillRect(0, 0, w, h);

      const glow = ctx.createRadialGradient(cx, cy, 10, cx, cy, Math.max(w, h) * 0.55);
      glow.addColorStop(0, `rgba(227, 193, 36, ${(mode === 'reverie' ? 0.4 : 0.18) + pulse * 0.14})`);
      glow.addColorStop(1, 'rgba(236, 233, 224, 0)');
      ctx.fillStyle = glow;
      ctx.fillRect(0, 0, w, h);

      ctx.lineCap = 'round';
      ctx.lineJoin = 'round';

      if (idx === 0) {
        // 01. BLACK & WHITE — Hand-Drawn Mirror & Lockstep Blinking Eye
        ctx.fillStyle = '#E3C124';
        drawHandEllipse(ctx, cx - 26 + ox, cy - 10 + oy, 64, 64, boilTick * 0.3, 2.2, true);

        ctx.fillStyle = '#C93322';
        ctx.save();
        ctx.translate(cx - ox * 0.6, cy - oy * 0.6);
        ctx.rotate(Math.sin(time * 0.9) * 0.04 + sx * 0.06);
        ctx.beginPath();
        ctx.roundRect(-48, -74, 96, 124, 24);
        ctx.fill();
        ctx.fillRect(-9, 46, 18, 52);

        ctx.fillStyle = '#F7F3EB';
        ctx.beginPath();
        ctx.roundRect(-38, -62, 76, 100, 18);
        ctx.fill();

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.3;
        drawHandLine(ctx, -48, -62, -48, 40, boilTick, boilAmp);
        drawHandLine(ctx, 48, -62, 48, 40, boilTick + 1, boilAmp);
        drawHandEllipse(ctx, 0, -12, 38, 48, boilTick + 2, boilAmp, false);

        // Eye socket
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(-26, -14);
        ctx.quadraticCurveTo(0, -34, 26, -14);
        ctx.quadraticCurveTo(0, 6, -26, -14);
        ctx.clip();

        drawHandEllipse(ctx, gazeX, -14 + gazeY, 9.2, 9.2, boilTick + 3, 0.7, false);
        ctx.fillStyle = '#0D4682';
        ctx.beginPath();
        ctx.arc(gazeX, -14 + gazeY, 3.3, 0, Math.PI * 2);
        ctx.fill();

        // Synced upper eyelid closing downward cleanly
        if (blinkAmt > 0.02) {
          const lidY = -33 + blinkAmt * 38;
          ctx.fillStyle = '#F7F3EB';
          ctx.fillRect(-30, -38, 60, lidY + 38);
          ctx.strokeStyle = '#0D4682';
          ctx.lineWidth = 2.4;
          ctx.beginPath();
          ctx.moveTo(-26, lidY - 2);
          ctx.quadraticCurveTo(0, lidY + 5 * blinkAmt, 26, lidY - 2);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(-26, -14);
        ctx.quadraticCurveTo(0, -34, 26, -14);
        ctx.quadraticCurveTo(0, 6, -26, -14);
        ctx.stroke();
        ctx.restore();
      } else if (idx === 1) {
        // 02. CHARMINAR MEMORY — Hand-Drawn Dusk Arches & Lantern
        ctx.fillStyle = '#E3C124';
        drawHandEllipse(ctx, cx + 48 + ox, cy - 38 + oy, 42, 42, boilTick * 0.4, 2.0, true);

        ctx.fillStyle = 'rgba(201, 51, 34, 0.88)';
        ctx.beginPath();
        ctx.roundRect(cx - 56 - ox * 0.6, cy - 26 - oy * 0.6, 112, 96, [52, 52, 0, 0]);
        ctx.fill();

        ctx.fillStyle = '#ECE9E0';
        ctx.beginPath();
        ctx.roundRect(cx - 32, cy + 4, 64, 66, [32, 32, 0, 0]);
        ctx.fill();

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.3;
        drawHandLine(ctx, cx - 72, cy + 70, cx - 68, cy - 66, boilTick, boilAmp);
        drawHandLine(ctx, cx - 50, cy + 70, cx - 52, cy - 66, boilTick + 1, boilAmp);
        drawHandEllipse(ctx, cx - 60, cy - 76, 10, 14, boilTick + 2, 1.0, false);
        drawHandLine(ctx, cx + 52, cy + 70, cx + 50, cy - 66, boilTick + 3, boilAmp);
        drawHandLine(ctx, cx + 70, cy + 70, cx + 72, cy - 66, boilTick + 4, boilAmp);
        drawHandEllipse(ctx, cx + 61, cy - 76, 10, 14, boilTick + 5, 1.0, false);
        drawHandLine(ctx, cx - 125, cy + 70, cx + 125, cy + 70, boilTick + 6, boilAmp * 1.2);

        const sway = Math.sin(time * 2.1) * 9 + sx * 10;
        drawHandLine(ctx, cx, cy + 4, cx + sway, cy + 28, boilTick + 7, 0.8);
        ctx.fillStyle = '#E3C124';
        drawHandEllipse(ctx, cx + sway, cy + 36, 9, 12, boilTick + 8, 1.0, true);
        ctx.strokeStyle = '#0D4682';
        drawHandEllipse(ctx, cx + sway, cy + 36, 9, 12, boilTick + 8, 1.0, false);
      } else if (idx === 2) {
        // 03. MONSOON MOTHS — Porch Bulb, Rain & Fluttering Moths
        const bulbX = cx + Math.sin(time * 1.4) * 5 + sx * 8;
        const bulbY = cy - 28;

        ctx.fillStyle = 'rgba(227, 193, 36, 0.88)';
        drawHandEllipse(ctx, bulbX + ox * 0.7, bulbY + 26 + oy * 0.7, 46, 46, boilTick, 2.5, true);

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.2;
        drawHandLine(ctx, cx, 12, bulbX, bulbY, boilTick + 1, boilAmp);
        drawHandEllipse(ctx, bulbX, bulbY + 22, 16, 20, boilTick + 2, 1.2, false);

        ctx.strokeStyle = 'rgba(13, 70, 130, 0.45)';
        ctx.lineWidth = 1.35;
        for (let r = 0; r < 14; r++) {
          const rx = ((r * 37 + time * 85) % (w + 60)) - 30;
          const ry = ((r * 53 + time * 175) % (h + 40)) - 20;
          drawHandLine(ctx, rx, ry, rx - 10, ry + 26, r + boilTick, 0.6);
        }

        for (let m = 0; m < 4; m++) {
          const a = time * (1.2 + m * 0.25) + m * 1.6;
          const mx = bulbX + Math.cos(a) * (48 + m * 14);
          const my = bulbY + 24 + Math.sin(a * 1.4) * (24 + m * 6);
          const flap = Math.abs(Math.sin(time * 12 + m));

          ctx.save();
          ctx.translate(mx, my);
          ctx.rotate(Math.sin(a) * 0.45);
          ctx.fillStyle = m % 2 === 0 ? '#C93322' : '#E3C124';
          ctx.beginPath();
          ctx.ellipse(-6 * flap, 0, 8 * flap + 2, 5, -0.4, 0, Math.PI * 2);
          ctx.ellipse(6 * flap, 0, 8 * flap + 2, 5, 0.4, 0, Math.PI * 2);
          ctx.fill();
          ctx.strokeStyle = '#0D4682';
          ctx.lineWidth = 1.5;
          ctx.stroke();
          ctx.restore();
        }
      } else {
        // 04. THE GIRL WITH THE NEEDLE — Silver Film Frame & Synced Blinking Eye
        ctx.fillStyle = 'rgba(227, 193, 36, 0.8)';
        ctx.beginPath();
        ctx.moveTo(cx - 32 + ox, cy + 12 + oy);
        ctx.lineTo(cx + 125 + ox, cy - 58 + oy);
        ctx.lineTo(cx + 125 + ox, cy + 78 + oy);
        ctx.closePath();
        ctx.fill();

        ctx.fillStyle = '#C93322';
        ctx.fillRect(cx - 94 - ox * 0.5, cy - 10 - oy * 0.5, 68, 52);

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.3;
        const reels = [
          { x: cx - 76, y: cy - 36, r: 24, dir: 1 },
          { x: cx - 34, y: cy - 42, r: 19, dir: -1.3 },
        ];
        for (const rl of reels) {
          drawHandEllipse(ctx, rl.x, rl.y, rl.r, rl.r, boilTick, 1.2, false);
          for (let s = 0; s < 3; s++) {
            const ang = time * 1.4 * rl.dir + (s * Math.PI * 2) / 3;
            drawHandLine(
              ctx,
              rl.x + Math.cos(ang) * 4,
              rl.y + Math.sin(ang) * 4,
              rl.x + Math.cos(ang) * (rl.r - 3),
              rl.y + Math.sin(ang) * (rl.r - 3),
              boilTick + s,
              0.7
            );
          }
        }

        ctx.fillStyle = '#ECE9E0';
        ctx.fillRect(cx - 88, cy - 6, 56, 42);
        drawHandLine(ctx, cx - 88, cy - 6, cx - 32, cy - 6, boilTick + 1, boilAmp);
        drawHandLine(ctx, cx - 32, cy - 6, cx - 32, cy + 36, boilTick + 2, boilAmp);
        drawHandLine(ctx, cx - 32, cy + 36, cx - 88, cy + 36, boilTick + 3, boilAmp);
        drawHandLine(ctx, cx - 88, cy + 36, cx - 88, cy - 6, boilTick + 4, boilAmp);

        // Projected Eye inside the Beam (blinks in lockstep with top mirror!)
        const ex = cx + 62;
        const ey = cy + 10;
        ctx.save();
        ctx.beginPath();
        ctx.moveTo(ex - 24, ey);
        ctx.quadraticCurveTo(ex, ey - 18, ex + 24, ey);
        ctx.quadraticCurveTo(ex, ey + 18, ex - 24, ey);
        ctx.clip();

        drawHandEllipse(ctx, ex + gazeX * 0.7, ey + gazeY * 0.7, 8, 8, boilTick + 5, 0.8, false);
        ctx.fillStyle = '#0D4682';
        ctx.beginPath();
        ctx.arc(ex + gazeX * 0.7, ey + gazeY * 0.7, 3, 0, Math.PI * 2);
        ctx.fill();

        if (blinkAmt > 0.02) {
          const lidY = ey - 18 + blinkAmt * 35;
          ctx.fillStyle = '#F2EFE6';
          ctx.fillRect(ex - 28, ey - 22, 56, lidY - (ey - 22));
          ctx.strokeStyle = '#0D4682';
          ctx.lineWidth = 2.2;
          ctx.beginPath();
          ctx.moveTo(ex - 24, lidY - 1);
          ctx.quadraticCurveTo(ex, lidY + 4 * blinkAmt, ex + 24, lidY - 1);
          ctx.stroke();
        }
        ctx.restore();

        ctx.strokeStyle = '#0D4682';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(ex - 24, ey);
        ctx.quadraticCurveTo(ex, ey - 18, ex + 24, ey);
        ctx.quadraticCurveTo(ex, ey + 18, ex - 24, ey);
        ctx.stroke();
      }

      // Drifting ink motes
      for (const pt of particles) {
        if (!reducedMotion) {
          pt.angle += pt.speed * dt;
          pt.y -= 0.014 * dt;
          if (pt.y < -0.05) pt.y = 1.05;
        }
        const px = pt.x * w + Math.cos(pt.angle) * 6;
        const py = pt.y * h + Math.sin(pt.angle) * 4;
        ctx.globalAlpha = 0.24 + pulse * 0.24;
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(px, py, pt.size, 0, Math.PI * 2);
        ctx.fill();
      }

      if (pulse > 0.03) {
        ctx.globalAlpha = pulse * 0.46;
        ctx.strokeStyle = '#C93322';
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 24 + (1 - pulse) * 140, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      cancelAnimationFrame(resizeRafId);
      ro.disconnect();
    };
  }, [reducedMotion, sharedMotionRef]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: ((e.clientX - r.left) / Math.max(r.width, 1)) * 2 - 1,
          y: ((e.clientY - r.top) / Math.max(r.height, 1)) * 2 - 1,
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
      className={`w-full h-full block cursor-crosshair ${className}`}
    />
  );
}

/**
 * Hand-Drawn Risograph SVG Vignettes for the Four Perspectives cards.
 */
export function DispatchHorizonMotif({
  variant,
  printMode = 'observant',
  syncPulse = 0,
  className = '',
}: {
  variant: 'cinema' | 'city' | 'monsoon' | 'code';
  printMode?: MirrorPrintMode;
  syncPulse?: number;
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');
  const [pulseActive, setPulseActive] = useState(false);

  useEffect(() => {
    if (syncPulse <= 0) return;
    setPulseActive(true);
    const t = window.setTimeout(() => setPulseActive(false), 420);
    return () => window.clearTimeout(t);
  }, [syncPulse]);

  const misprintOffset =
    printMode === 'misprint'
      ? 'translate(7px, -5px)'
      : pulseActive
        ? 'translate(5px, -3px)'
        : 'translate(3px, -2px)';

  const redOffset =
    printMode === 'misprint'
      ? 'translate(-6px, 5px)'
      : pulseActive
        ? 'translate(-4px, 3px)'
        : 'translate(-2px, 2px)';

  const filterScale = printMode === 'boil' ? '3.4' : '1.9';

  return (
    <svg viewBox="0 0 280 110" fill="none" aria-hidden="true" className={`w-full h-auto overflow-visible ${className}`}>
      <defs>
        <filter id={`ink-wobble-${uid}`} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.065" numOctaves="2" result="noise" />
          <feDisplacementMap in="SourceGraphic" in2="noise" scale={filterScale} xChannelSelector="R" yChannelSelector="G" />
        </filter>
      </defs>

      {variant === 'cinema' && (
        <g>
          <g style={{ transform: misprintOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <circle cx="92" cy="48" r="24" fill="#E3C124" opacity={printMode === 'reverie' ? 0.95 : 0.85} />
            <path d="M 142 52 L 252 18 L 252 88 Z" fill="#E3C124" opacity="0.52" />
          </g>

          <g style={{ transform: redOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <rect x="44" y="54" width="84" height="32" rx="4" fill="#C93322" opacity="0.88" />
          </g>

          <g filter={`url(#ink-wobble-${uid})`} stroke="#0D4682" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <circle cx="70" cy="36" r="17" fill="#ECE9E0" />
            <circle cx="108" cy="34" r="14" fill="#ECE9E0" />
            <g className="group-hover:rotate-45 transition-transform duration-700 origin-[70px_36px]">
              <line x1="70" y1="22" x2="70" y2="50" />
              <line x1="56" y1="36" x2="84" y2="36" />
            </g>
            <path d="M 48 54 L 128 54 L 128 86 L 48 86 Z" />
            <path d="M 128 62 L 146 52 L 146 82 L 128 74" />
            <path d="M 192 53 Q 214 38 236 53 Q 214 68 192 53 Z" fill="#F7F3EB" />
            <circle cx="214" cy="53" r="4.5" fill="#0D4682" />
          </g>
        </g>
      )}

      {variant === 'city' && (
        <g>
          <g style={{ transform: misprintOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <circle cx="196" cy="36" r="22" fill="#E3C124" opacity={printMode === 'reverie' ? 0.96 : 0.86} />
          </g>

          <g style={{ transform: redOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <path d="M 96 92 L 96 52 C 96 28, 184 28, 184 52 L 184 92 Z" fill="#C93322" opacity="0.86" />
            <path d="M 118 92 L 118 64 C 118 46, 162 46, 162 64 L 162 92 Z" fill="#ECE9E0" />
          </g>

          <g filter={`url(#ink-wobble-${uid})`} stroke="#0D4682" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <path d="M 68 92 L 72 26 L 86 26 L 88 92" fill="#ECE9E0" />
            <path d="M 70 26 Q 79 8 88 26" fill="#E3C124" />
            <path d="M 192 92 L 194 26 L 208 26 L 212 92" fill="#ECE9E0" />
            <path d="M 192 26 Q 201 8 210 26" fill="#E3C124" />
            <line x1="28" y1="92" x2="252" y2="92" />
            <g className="group-hover:translate-x-1 transition-transform duration-500">
              <line x1="140" y1="50" x2="140" y2="66" />
              <ellipse cx="140" cy="72" rx="6" ry="8" fill="#E3C124" />
            </g>
          </g>
        </g>
      )}

      {variant === 'monsoon' && (
        <g>
          <g style={{ transform: misprintOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <circle cx="140" cy="46" r="28" fill="#E3C124" opacity={printMode === 'reverie' ? 0.96 : 0.85} />
          </g>

          <g style={{ transform: redOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <ellipse cx="86" cy="44" rx="11" ry="6" transform="rotate(-24 86 44)" fill="#C93322" />
            <ellipse cx="196" cy="60" rx="10" ry="6" transform="rotate(22 196 60)" fill="#C93322" />
          </g>

          <g filter={`url(#ink-wobble-${uid})`} stroke="#0D4682" strokeWidth="2" strokeLinecap="round">
            <line x1="140" y1="6" x2="140" y2="28" />
            <ellipse cx="140" cy="42" rx="11" ry="14" fill="#F7F3EB" />
            <line x1="48" y1="22" x2="36" y2="54" strokeOpacity="0.55" />
            <line x1="68" y1="58" x2="56" y2="92" strokeOpacity="0.55" />
            <line x1="222" y1="18" x2="210" y2="50" strokeOpacity="0.55" />
            <line x1="238" y1="56" x2="226" y2="90" strokeOpacity="0.55" />
            <path d="M 78 44 Q 86 34 94 44 Q 86 52 78 44 Z" className="group-hover:-translate-y-1 transition-transform duration-300" />
            <path d="M 188 60 Q 196 50 204 60 Q 196 68 188 60 Z" className="group-hover:translate-y-1 transition-transform duration-300" />
          </g>
        </g>
      )}

      {variant === 'code' && (
        <g>
          <g style={{ transform: misprintOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <rect x="64" y="24" width="152" height="58" rx="6" fill="#E3C124" opacity={printMode === 'reverie' ? 0.92 : 0.78} />
          </g>

          <g style={{ transform: redOffset, transition: 'transform 0.45s cubic-bezier(0.16, 1, 0.3, 1)' }}>
            <circle cx="96" cy="54" r="8" fill="#C93322" />
            <circle cx="186" cy="40" r="8" fill="#C93322" />
          </g>

          <g filter={`url(#ink-wobble-${uid})`} stroke="#0D4682" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round">
            <rect x="52" y="18" width="176" height="72" rx="5" fill="#ECE9E0" fillOpacity="0.68" />
            <line x1="52" y1="34" x2="228" y2="34" />
            <path d="M 76 62 L 96 54 L 140 54 L 186 40 L 204 40" />
            <path d="M 140 54 L 164 70 L 200 70" />
            <circle cx="140" cy="54" r="4.5" fill="#F7F3EB" />
            <rect x="196" y="64" width="8" height="12" fill="#C93322" className="group-hover:opacity-40 transition-opacity" />
          </g>
        </g>
      )}
    </svg>
  );
}
