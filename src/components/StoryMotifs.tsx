import { useEffect, useId, useRef, useState } from 'react';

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

/**
 * Interactive Kinetic Wave Spectrum Canvas for the Featured Dispatch Broadsheet.
 * Bilaterally balanced horizontal filaments tuned to the midnight-vermilion-steel palette.
 */
export function TransitSpectrumCanvas({
  activeIndex = 0,
  className = '',
}: {
  activeIndex?: number;
  className?: string;
}) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const reducedMotion = useReducedMotion();
  const pointerRef = useRef({ x: 0.5, y: 0.5, active: false });
  const energyRef = useRef(0);

  useEffect(() => {
    energyRef.current = 1.0;
  }, [activeIndex]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let rafId = 0;
    let time = 0;
    let last = performance.now();

    const resize = () => {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      canvas.width = Math.max(300, Math.floor(rect.width * dpr));
      canvas.height = Math.max(160, Math.floor(rect.height * dpr));
    };
    resize();
    window.addEventListener('resize', resize);

    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;

      if (!reducedMotion) {
        time += dt * (1.05 + energyRef.current * 1.45);
      }
      energyRef.current *= Math.exp(-dt * 2.2);

      const w = canvas.width;
      const h = canvas.height;
      ctx.clearRect(0, 0, w, h);

      // Symmetrical calibrated vertical measurement ticks
      ctx.strokeStyle = 'rgba(245, 242, 235, 0.07)';
      ctx.lineWidth = 1;
      for (let gx = 1; gx <= 5; gx++) {
        const xPos = (w * gx) / 6;
        ctx.beginPath();
        ctx.moveTo(xPos, 0);
        ctx.lineTo(xPos, h);
        ctx.stroke();
      }

      const strands = 11;
      const midY = h * 0.5;
      const freqBase = 2.2 + (activeIndex % 4) * 0.65;
      const mouseBend = pointerRef.current.active ? (pointerRef.current.y - 0.5) * h * 0.28 : 0;

      for (let s = 0; s < strands; s++) {
        const norm = (s / (strands - 1)) * 2 - 1;
        const grad = ctx.createLinearGradient(0, 0, w, 0);
        grad.addColorStop(0, 'rgba(6, 7, 11, 0)');
        grad.addColorStop(0.22, s % 2 === 0 ? 'rgba(157, 180, 208, 0.6)' : 'rgba(255, 77, 46, 0.55)');
        grad.addColorStop(
          0.5,
          s === 5 ? 'rgba(255, 77, 46, 0.96)' : s % 3 === 0 ? 'rgba(245, 242, 235, 0.88)' : 'rgba(157, 180, 208, 0.8)'
        );
        grad.addColorStop(0.78, s % 2 === 0 ? 'rgba(157, 180, 208, 0.6)' : 'rgba(255, 77, 46, 0.55)');
        grad.addColorStop(1, 'rgba(6, 7, 11, 0)');

        ctx.strokeStyle = grad;
        ctx.lineWidth = s === 5 ? 1.85 : 1.0;
        ctx.beginPath();

        const steps = 96;
        for (let i = 0; i <= steps; i++) {
          const u = i / steps;
          const x = u * w;
          const distFromCenter = Math.abs(u - 0.5) * 2.0;
          const env = Math.sin(u * Math.PI);
          const wave =
            Math.cos(distFromCenter * Math.PI * freqBase - time * 1.4 + Math.abs(norm) * 0.9) * (h * 0.18) +
            Math.sin(distFromCenter * Math.PI * (freqBase * 1.6) + time * 0.95) * (h * 0.08);

          const y =
            midY +
            norm * h * 0.055 * (1 - env * 0.35) +
            (wave + mouseBend) * env * (1 + energyRef.current * 0.28);

          if (i === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();
      }

      if (!reducedMotion) {
        rafId = requestAnimationFrame(draw);
      }
    };

    rafId = requestAnimationFrame(draw);

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', resize);
    };
  }, [activeIndex, reducedMotion]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        pointerRef.current = {
          x: (e.clientX - r.left) / Math.max(r.width, 1),
          y: (e.clientY - r.top) / Math.max(r.height, 1),
          active: true,
        };
      }}
      onPointerLeave={() => {
        pointerRef.current.active = false;
      }}
      className={`w-full h-full block cursor-crosshair ${className}`}
    />
  );
}

/**
 * Architectural & Symmetrical SVG Artwork tailored for the four selected dispatches.
 */
export function DispatchHorizonMotif({
  variant,
  className = '',
}: {
  variant: 'cinema' | 'city' | 'monsoon' | 'code';
  className?: string;
}) {
  const uid = useId().replace(/:/g, '');

  return (
    <svg viewBox="0 0 280 96" fill="none" aria-hidden="true" className={`w-full h-auto ${className}`}>
      <defs>
        <linearGradient id={`cardGrad-${uid}`} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#9DB4D0" stopOpacity="0.25" />
          <stop offset="50%" stopColor="#FF4D2E" stopOpacity="0.95" />
          <stop offset="100%" stopColor="#9DB4D0" stopOpacity="0.25" />
        </linearGradient>
      </defs>

      <line x1="0" y1="78" x2="280" y2="78" stroke="currentColor" strokeOpacity="0.14" strokeDasharray="2 4" />

      {variant === 'cinema' && (
        <>
          {[14, 24, 34, 44, 54, 64, 74].map((y, idx) => (
            <line
              key={y}
              x1={16 + idx * 14}
              y1={y}
              x2={264 - idx * 14}
              y2={y}
              stroke={idx === 3 ? `url(#cardGrad-${uid})` : 'currentColor'}
              strokeOpacity={idx === 3 ? 1 : 0.28}
              strokeWidth={idx === 3 ? 1.6 : 1}
            />
          ))}
          <rect x="137" y="41" width="6" height="6" transform="rotate(45 140 44)" fill="#FF4D2E" />
        </>
      )}

      {variant === 'city' && (
        <>
          <path
            d="M 16 78 L 16 42 L 58 42 L 58 26 L 106 26 L 106 14 L 174 14 L 174 26 L 222 26 L 222 42 L 264 42 L 264 78"
            stroke={`url(#cardGrad-${uid})`}
            strokeWidth="1.45"
          />
          <line x1="140" y1="14" x2="140" y2="78" stroke="#9DB4D0" strokeOpacity="0.45" strokeDasharray="2 3" />
          <rect x="137" y="28" width="6" height="6" fill="#FF4D2E" />
        </>
      )}

      {variant === 'monsoon' && (
        <>
          {[0, 1, 2, 3, 4].map((idx) => {
            const xLeft = 40 + idx * 24;
            const xRight = 240 - idx * 24;
            return (
              <g key={idx}>
                <line
                  x1={xLeft}
                  y1={14 + idx * 5}
                  x2={xLeft - 14}
                  y2={74}
                  stroke={idx % 2 === 0 ? '#FF4D2E' : '#9DB4D0'}
                  strokeOpacity={0.65}
                  strokeWidth="1.25"
                />
                <line
                  x1={xRight}
                  y1={14 + idx * 5}
                  x2={xRight + 14}
                  y2={74}
                  stroke={idx % 2 === 0 ? '#FF4D2E' : '#9DB4D0'}
                  strokeOpacity={0.65}
                  strokeWidth="1.25"
                />
              </g>
            );
          })}
        </>
      )}

      {variant === 'code' && (
        <>
          <polyline
            points="24,48 56,24 88,48 56,72 24,48"
            stroke="#9DB4D0"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <polyline
            points="256,48 224,24 192,48 224,72 256,48"
            stroke="#9DB4D0"
            strokeOpacity="0.55"
            strokeWidth="1.2"
          />
          <line x1="88" y1="48" x2="192" y2="48" stroke={`url(#cardGrad-${uid})`} strokeWidth="1.6" />
          <rect x="137" y="45" width="6" height="6" transform="rotate(45 140 48)" fill="#FF4D2E" />
        </>
      )}
    </svg>
  );
}
