import { type MutableRefObject, useEffect, useRef, useState } from 'react';

export type MirrorPrintMode = 'observant' | 'misprint' | 'reverie' | 'boil';

export interface SharedRisoMotion {
  blinkAmt: number;
  lookX: number;
  lookY: number;
  elapsed: number;
}

interface Ripple {
  x: number;
  y: number;
  age: number;
  maxAge: number;
}

interface InkMote {
  x: number;
  y: number;
  vx: number;
  vy: number;
  r: number;
  color: string;
  alpha: number;
  phase: number;
  life?: number;
  maxLife?: number;
}

interface DecomposedPlates {
  width: number;
  height: number;
  yellow: HTMLCanvasElement;
  red: HTMLCanvasElement;
  bow: HTMLCanvasElement;
  ink: HTMLCanvasElement;
}

const ARTWORK_URL = '/assets/aistudio/f77314559fd111ca87bd0002c93205b0_1525d8a5.jpg';
const MOTE_COLORS = ['#0D3B70', '#C93322', '#D9B611', '#0D2444'];

// Pixel-verified iris centers in 750x1000 artwork coordinates
const LEFT_EYE = { x: 493, y: 325 };
const RIGHT_EYE = { x: 603, y: 324 };
const BOW_PIVOT = { x: 158, y: 326 };

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - edge0) / (edge1 - edge0)));
  return t * t * (3 - 2 * t);
}

function makePlateCanvas(w: number, h: number): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  return [c, ctx];
}

/**
 * Separates the actual hand-drawn risograph illustration into authentic
 * transparent ink & color plates while preserving every brush edge and grain.
 */
function decomposeArtwork(img: HTMLImageElement): DecomposedPlates {
  const w = img.naturalWidth || 750;
  const h = img.naturalHeight || 1000;

  const [srcCanvas, srcCtx] = makePlateCanvas(w, h);
  srcCtx.drawImage(img, 0, 0, w, h);
  const srcData = srcCtx.getImageData(0, 0, w, h);
  const px = srcData.data;

  const [yellowC, yellowCtx] = makePlateCanvas(w, h);
  const [redC, redCtx] = makePlateCanvas(w, h);
  const [bowC, bowCtx] = makePlateCanvas(w, h);
  const [inkC, inkCtx] = makePlateCanvas(w, h);

  const yImg = yellowCtx.createImageData(w, h);
  const rImg = redCtx.createImageData(w, h);
  const bImg = bowCtx.createImageData(w, h);
  const iImg = inkCtx.createImageData(w, h);

  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const idx = (y * w + x) * 4;
      const r = px[idx];
      const g = px[idx + 1];
      const b = px[idx + 2];

      const maxC = Math.max(r, g, b);
      const minC = Math.min(r, g, b);
      const chroma = maxC - minC;
      const luma = 0.299 * r + 0.587 * g + 0.114 * b;

      // Distance from archival paper gray-cream (~205, 210, 203)
      const paperDist = Math.hypot(r - 205, g - 210, b - 203);
      const isPaper = luma > 170 && chroma < 26 && paperDist < 38;
      if (isPaper) continue;

      const inkAlpha = Math.round(255 * smoothstep(14, 52, Math.max(paperDist, chroma * 1.4, 205 - luma)));
      if (inkAlpha < 6) continue;

      // 1. Cadmium Yellow Hair Plate
      const isYellow = r > 125 && g > 105 && b < 110 && r - b > 44 && g - b > 34;
      if (isYellow) {
        yImg.data[idx] = Math.min(255, Math.round(r * 1.07));
        yImg.data[idx + 1] = Math.min(255, Math.round(g * 1.06));
        yImg.data[idx + 2] = Math.max(0, Math.round(b * 0.85));
        yImg.data[idx + 3] = Math.min(255, Math.round(inkAlpha * 1.06));
        continue;
      }

      // 2. Vermilion Red Plate (mirror frame, red lips, earring, nails, bow shadow)
      const isRed = r > 110 && r - g > 36 && r - b > 42;
      if (isRed) {
        rImg.data[idx] = Math.min(255, Math.round(r * 1.05));
        rImg.data[idx + 1] = g;
        rImg.data[idx + 2] = b;
        rImg.data[idx + 3] = inkAlpha;
        continue;
      }

      // 3. Black Ribbon Bow Plate (localized to nape bow region)
      const inBowRegion = x > w * 0.04 && x < w * 0.36 && y > h * 0.26 && y < h * 0.49;
      const isBowBlack = inBowRegion && maxC < 105 && b - r < 24;
      if (isBowBlack) {
        bImg.data[idx] = r;
        bImg.data[idx + 1] = g;
        bImg.data[idx + 2] = b;
        bImg.data[idx + 3] = inkAlpha;
        continue;
      }

      // 4. Cobalt Blue & Dark Ink Contour Plate
      // Clear ONLY the inner circular iris & pupil inside the almond eyelid contour
      const dLeft = Math.hypot((x - LEFT_EYE.x) / 13.0, (y - LEFT_EYE.y) / 10.5);
      const dRight = Math.hypot((x - RIGHT_EYE.x) / 13.0, (y - RIGHT_EYE.y) / 10.5);
      if (dLeft < 1.0 || dRight < 1.0) {
        continue;
      }

      iImg.data[idx] = r;
      iImg.data[idx + 1] = Math.max(0, g - 6);
      iImg.data[idx + 2] = Math.min(255, b + 8);
      iImg.data[idx + 3] = inkAlpha;
    }
  }

  yellowCtx.putImageData(yImg, 0, 0);
  redCtx.putImageData(rImg, 0, 0);
  bowCtx.putImageData(bImg, 0, 0);
  inkCtx.putImageData(iImg, 0, 0);

  return { width: w, height: h, yellow: yellowC, red: redC, bow: bowC, ink: inkC };
}

/**
 * Draws an organic hand-sketched cobalt ink iris & pupil clipped cleanly inside the eye opening.
 */
function drawHandIris(
  ctx: CanvasRenderingContext2D,
  eyeCx: number,
  eyeCy: number,
  lookX: number,
  lookY: number,
  boilSeed: number
) {
  ctx.save();

  // Clip strictly to the almond eyeball interior so tracked pupils never spill over lashes
  ctx.beginPath();
  ctx.ellipse(eyeCx, eyeCy, 15.5, 11.5, 0, 0, Math.PI * 2);
  ctx.clip();

  const px = eyeCx + lookX;
  const py = eyeCy + lookY;

  ctx.strokeStyle = '#0D4682';
  ctx.fillStyle = '#0D4682';
  ctx.lineCap = 'round';

  // Two slightly offset hand-sketched ink loops for the iris ring
  for (let pass = 0; pass < 2; pass++) {
    ctx.beginPath();
    ctx.lineWidth = pass === 0 ? 1.85 : 1.0;
    ctx.globalAlpha = pass === 0 ? 0.94 : 0.45;
    const steps = 18;
    for (let i = 0; i <= steps; i++) {
      const a = (i / steps) * Math.PI * 2;
      const wob = Math.sin(a * 3 + boilSeed + pass * 1.4) * 0.45;
      const r = 8.4 + wob;
      const ix = px + Math.cos(a) * r;
      const iy = py + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(ix, iy);
      else ctx.lineTo(ix, iy);
    }
    ctx.stroke();
  }

  // Hand-inked pupil center
  ctx.globalAlpha = 0.96;
  ctx.beginPath();
  ctx.arc(px, py, 3.0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle vellum catchlight
  ctx.fillStyle = '#EFECE3';
  ctx.beginPath();
  ctx.arc(px - 1.6, py - 1.6, 1.0, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

/**
 * Draws a natural curved cobalt-ink upper eyelid closing down over the eye AFTER the ink plate,
 * ensuring realistic, clearly visible blinking synchronized between both eyes.
 */
function drawNaturalEyelid(
  ctx: CanvasRenderingContext2D,
  eyeCx: number,
  eyeCy: number,
  blinkAmt: number
) {
  if (blinkAmt <= 0.02) return;

  ctx.save();
  // Clip to the full eye socket (including slight lid margin)
  ctx.beginPath();
  ctx.ellipse(eyeCx, eyeCy, 21, 13.5, 0, 0, Math.PI * 2);
  ctx.clip();

  // Upper eyelid descending from top (-13.5) down to bottom (+12.5)
  const lidY = eyeCy - 12.5 + blinkAmt * 23.5;

  // Fill closed lid area with warm vellum paper tone matching mirror glass
  ctx.fillStyle = '#ECE9DF';
  ctx.beginPath();
  ctx.moveTo(eyeCx - 24, eyeCy - 18);
  ctx.lineTo(eyeCx + 24, eyeCy - 18);
  ctx.lineTo(eyeCx + 24, lidY - 2);
  ctx.quadraticCurveTo(eyeCx, lidY + 5.5 * blinkAmt, eyeCx - 24, lidY - 2);
  ctx.closePath();
  ctx.fill();

  // Crisp hand-drawn cobalt ink eyelid crease & closed lash line
  ctx.strokeStyle = '#0D4682';
  ctx.lineWidth = 2.3;
  ctx.lineCap = 'round';
  ctx.globalAlpha = Math.min(1, 0.35 + blinkAmt * 0.65);
  ctx.beginPath();
  ctx.moveTo(eyeCx - 19, lidY - 1.5);
  ctx.quadraticCurveTo(eyeCx, lidY + 5.5 * blinkAmt, eyeCx + 19, lidY - 1.5);
  ctx.stroke();

  ctx.restore();
}

/**
 * Living Hand-Drawn Risograph Stage:
 * Decomposes the real hand-drawn artwork into tactile print plates with synchronized
 * eye tracking, natural asymmetric blinking, silk bow sway, organic line boil,
 * cursor ink motes, and concentric click ripples.
 */
export function MirrorPrintStage({
  mode = 'observant',
  syncPulse = 0,
  sharedMotionRef,
  onPulse,
  className = '',
}: {
  mode?: MirrorPrintMode;
  syncPulse?: number;
  sharedMotionRef?: MutableRefObject<SharedRisoMotion>;
  onPulse?: () => void;
  className?: string;
}) {
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const platesRef = useRef<DecomposedPlates | null>(null);
  const [imageReady, setImageReady] = useState(false);
  const [imageError, setImageError] = useState(false);
  const [reducedMotion, setReducedMotion] = useState(false);

  const modeRef = useRef<MirrorPrintMode>(mode);
  const pointerRef = useRef({ tx: 0, ty: 0, sx: 0, sy: 0, inside: false });
  const ripplesRef = useRef<Ripple[]>([]);
  const trailMotesRef = useRef<InkMote[]>([]);
  const blinkRef = useRef({ timer: 1.6, progress: 0, active: false, doubleQueued: false });
  const pulseBoostRef = useRef(0);

  useEffect(() => {
    modeRef.current = mode;
    pulseBoostRef.current = 1.0;
  }, [mode]);

  useEffect(() => {
    if (syncPulse > 0) {
      pulseBoostRef.current = 1.0;
      blinkRef.current.active = true;
      blinkRef.current.progress = 0;
    }
  }, [syncPulse]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    setReducedMotion(mq.matches);
    const onChange = () => setReducedMotion(mq.matches);
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  useEffect(() => {
    let active = true;
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.src = ARTWORK_URL;

    img.onload = () => {
      if (!active) return;
      try {
        platesRef.current = decomposeArtwork(img);
        setImageReady(true);
      } catch {
        setImageError(true);
      }
    };
    img.onerror = () => {
      if (active) setImageError(true);
    };

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    const canvas = canvasRef.current;
    const stage = stageRef.current;
    if (!canvas || !stage) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let width = 600;
    let height = 740;
    let dpr = Math.min(window.devicePixelRatio || 1, 2);

    const ambientMotes: InkMote[] = Array.from({ length: 34 }, (_, i) => ({
      x: Math.random(),
      y: Math.random(),
      vx: (Math.random() - 0.5) * 0.012,
      vy: -(0.007 + Math.random() * 0.016),
      r: 1.0 + Math.random() * 2.0,
      color: MOTE_COLORS[i % MOTE_COLORS.length],
      alpha: 0.14 + Math.random() * 0.2,
      phase: Math.random() * Math.PI * 2,
    }));

    const resize = () => {
      const rect = stage.getBoundingClientRect();
      dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(300, rect.width);
      height = Math.max(340, rect.height);
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
    };
    resize();

    const ro = new ResizeObserver(resize);
    ro.observe(stage);

    let rafId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.05);
      lastTime = now;

      const currentMode = modeRef.current;
      const speedScale = currentMode === 'reverie' ? 0.65 : currentMode === 'misprint' ? 1.15 : 1.0;

      if (!reducedMotion) {
        elapsed += dt * speedScale;
      }

      pulseBoostRef.current *= Math.exp(-dt * 2.5);
      const pulse = pulseBoostRef.current;

      const ptr = pointerRef.current;
      const damp = 1 - Math.exp(-dt * 7.2);
      ptr.sx += (ptr.tx - ptr.sx) * damp;
      ptr.sy += (ptr.ty - ptr.sy) * damp;

      // Realistic asymmetric blink curve (fast 85ms close, soft 145ms open, occasional double-blink)
      const bl = blinkRef.current;
      let blinkAmt = 0;
      if (!reducedMotion) {
        if (!bl.active) {
          bl.timer -= dt;
          if (bl.timer <= 0) {
            bl.active = true;
            bl.progress = 0;
            if (!bl.doubleQueued && Math.random() < 0.24) {
              bl.doubleQueued = true;
            }
          }
        } else {
          bl.progress += dt / 0.23; // ~230ms total crisp natural blink
          if (bl.progress >= 1) {
            bl.active = false;
            bl.progress = 0;
            if (bl.doubleQueued) {
              bl.doubleQueued = false;
              bl.timer = 0.14;
            } else {
              bl.timer = currentMode === 'reverie' ? 4.2 + Math.random() * 2.0 : 2.6 + Math.random() * 2.4;
            }
          } else {
            // Fast close (first 38%), gentle open (remaining 62%)
            const t = bl.progress;
            blinkAmt = t < 0.38 ? Math.sin((t / 0.38) * (Math.PI / 2)) : Math.cos(((t - 0.38) / 0.62) * (Math.PI / 2));
          }
        }
      }

      // Unified synchronized gaze coordinates for both eyes
      const lookX = Math.max(-5.2, Math.min(5.2, ptr.sx * 4.4 + Math.sin(elapsed * 0.55) * 0.7));
      const lookY = Math.max(-3.0, Math.min(3.0, ptr.sy * 2.6 + Math.cos(elapsed * 0.45) * 0.45));

      // Publish live motion state for lockstep sync with Spotlight & other canvases
      if (sharedMotionRef) {
        sharedMotionRef.current.blinkAmt = blinkAmt;
        sharedMotionRef.current.lookX = lookX;
        sharedMotionRef.current.lookY = lookY;
        sharedMotionRef.current.elapsed = elapsed;
      }

      // Stepped hand-drawn boil frame (~7fps organic pen shiver)
      const boilFrame = Math.floor(elapsed * 7);
      const boilAmp = currentMode === 'boil' ? 1.15 : 0.3;
      const boilX = reducedMotion ? 0 : Math.sin(boilFrame * 2.3) * boilAmp;
      const boilY = reducedMotion ? 0 : Math.cos(boilFrame * 3.1) * boilAmp;

      ctx.save();
      ctx.scale(dpr, dpr);
      ctx.clearRect(0, 0, width, height);

      // Warm museum vellum plate backdrop
      ctx.fillStyle = '#ECE9E0';
      ctx.fillRect(0, 0, width, height);

      // Soft warm ochre sun halo behind the figure
      const haloAlpha = (currentMode === 'reverie' ? 0.36 : 0.14) + pulse * 0.12;
      const halo = ctx.createRadialGradient(
        width * 0.62,
        height * 0.36,
        14,
        width * 0.56,
        height * 0.42,
        Math.max(width, height) * 0.64
      );
      halo.addColorStop(0, `rgba(227, 193, 36, ${haloAlpha.toFixed(3)})`);
      halo.addColorStop(0.55, `rgba(13, 36, 68, ${(0.04 + pulse * 0.04).toFixed(3)})`);
      halo.addColorStop(1, 'rgba(236, 233, 224, 0)');
      ctx.fillStyle = halo;
      ctx.fillRect(0, 0, width, height);

      // Floating ambient ink flecks
      for (const m of ambientMotes) {
        if (!reducedMotion) {
          m.x += (m.vx + Math.sin(elapsed + m.phase) * 0.004 + ptr.sx * 0.008) * dt * speedScale;
          m.y += m.vy * dt * speedScale;
          if (m.y < -0.04) {
            m.y = 1.04;
            m.x = Math.random();
          }
          if (m.x < -0.04) m.x = 1.04;
          if (m.x > 1.04) m.x = -0.04;
        }
        ctx.globalAlpha = m.alpha;
        ctx.fillStyle = m.color;
        ctx.beginPath();
        ctx.arc(m.x * width, m.y * height, m.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // Cursor watercolor trail motes
      const trails = trailMotesRef.current;
      for (let i = trails.length - 1; i >= 0; i--) {
        const tm = trails[i];
        tm.life = (tm.life || 0) + dt;
        const maxL = tm.maxLife || 0.85;
        if (tm.life >= maxL) {
          trails.splice(i, 1);
          continue;
        }
        tm.x += tm.vx * dt;
        tm.y += tm.vy * dt;
        const t = tm.life / maxL;
        ctx.globalAlpha = (1 - t) * tm.alpha;
        ctx.fillStyle = tm.color;
        ctx.beginPath();
        ctx.arc(tm.x, tm.y, tm.r * (1 - t * 0.45), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;

      // Render decomposed hand-drawn Risograph print plates
      const plates = platesRef.current;
      if (plates) {
        const pad = 18;
        const availW = width - pad * 2;
        const availH = height - pad * 2;
        const scale = Math.min(availW / plates.width, availH / plates.height);
        const drawW = plates.width * scale;
        const drawH = plates.height * scale;
        const originX = (width - drawW) * 0.5;
        const originY = (height - drawH) * 0.54;

        const breathe = Math.sin(elapsed * 1.3);
        const misprintMult = currentMode === 'misprint' ? 1.0 : 0.22;
        const pulseShift = pulse * 6.0;

        ctx.save();
        ctx.translate(originX, originY);
        ctx.scale(scale, scale);

        // 1. Cadmium Yellow Hair Plate
        const yx = (-ptr.sx * 10 + Math.sin(elapsed * 0.85) * 4.2) * misprintMult - pulseShift * 0.6 + boilX * 0.5;
        const yy = (-ptr.sy * 7 + breathe * 3.0) * misprintMult + boilY * 0.5;
        ctx.drawImage(plates.yellow, yx, yy);

        // 2. Vermilion Red Plate
        const rx = (ptr.sx * 7.5 + Math.cos(elapsed * 0.95) * 3.0) * misprintMult + pulseShift * 0.5;
        const ry = (ptr.sy * 5.5 - breathe * 2.0) * misprintMult;
        ctx.drawImage(plates.red, rx, ry);

        // 3. Black Ribbon Bow (pivots around the bow knot)
        const bowAngle = (Math.sin(elapsed * 1.75) * 2.2 + ptr.sx * 2.4 + pulse * 3.2) * (Math.PI / 180);
        ctx.save();
        ctx.translate(BOW_PIVOT.x, BOW_PIVOT.y);
        ctx.rotate(bowAngle);
        ctx.translate(-BOW_PIVOT.x, -BOW_PIVOT.y);
        ctx.drawImage(plates.bow, boilX * 0.4, boilY * 0.4);
        ctx.restore();

        // 4. Sclera paper backing inside exact eye sockets + Synchronized Living Irises
        ctx.fillStyle = '#ECE9DF';
        ctx.beginPath();
        ctx.ellipse(LEFT_EYE.x, LEFT_EYE.y, 13.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.beginPath();
        ctx.ellipse(RIGHT_EYE.x, RIGHT_EYE.y, 13.5, 10.5, 0, 0, Math.PI * 2);
        ctx.fill();

        drawHandIris(ctx, LEFT_EYE.x, LEFT_EYE.y, lookX, lookY, boilFrame);
        drawHandIris(ctx, RIGHT_EYE.x, RIGHT_EYE.y, lookX, lookY, boilFrame);

        // 5. Master Cobalt Ink Linework Plate (open outer lashes & face hatching)
        ctx.drawImage(plates.ink, boilX, boilY);

        // 6. Natural Blinking Eyelids DRAWN ON TOP of the ink plate so blinks are crisp and unmistakable!
        drawNaturalEyelid(ctx, LEFT_EYE.x + boilX, LEFT_EYE.y + boilY, blinkAmt);
        drawNaturalEyelid(ctx, RIGHT_EYE.x + boilX, RIGHT_EYE.y + boilY, blinkAmt);

        // 7. Subtle animated mirror glass specular gleam
        ctx.save();
        ctx.beginPath();
        ctx.roundRect(450, 210, 204, 304, 42);
        ctx.clip();
        const gleamOffset = ((elapsed * 95) % 620) - 180 + ptr.sx * 35;
        const gleamGrad = ctx.createLinearGradient(400 + gleamOffset, 180, 480 + gleamOffset, 540);
        gleamGrad.addColorStop(0, 'rgba(255, 255, 255, 0)');
        gleamGrad.addColorStop(0.5, 'rgba(255, 252, 240, 0.24)');
        gleamGrad.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.fillStyle = gleamGrad;
        ctx.fillRect(425, 195, 260, 340);
        ctx.restore();

        ctx.restore();
      }

      // Expanding hand-drawn risograph ink ripples on click
      const ripples = ripplesRef.current;
      for (let i = ripples.length - 1; i >= 0; i--) {
        const rp = ripples[i];
        rp.age += dt;
        if (rp.age >= rp.maxAge) {
          ripples.splice(i, 1);
          continue;
        }
        const t = rp.age / rp.maxAge;
        const ease = 1 - Math.pow(1 - t, 3);
        const radius = 14 + ease * 165;
        const alpha = (1 - t) * 0.52;

        ctx.globalAlpha = alpha;
        ctx.lineWidth = 1.6;
        ctx.strokeStyle = '#C93322';
        ctx.beginPath();
        ctx.arc(rp.x, rp.y, radius, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.78;
        ctx.strokeStyle = '#0D4682';
        ctx.beginPath();
        ctx.arc(rp.x + 3.5, rp.y - 2.5, radius * 0.78, 0, Math.PI * 2);
        ctx.stroke();

        ctx.globalAlpha = alpha * 0.6;
        ctx.strokeStyle = '#D9B611';
        ctx.beginPath();
        ctx.arc(rp.x - 2.5, rp.y + 3, radius * 0.56, 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, [reducedMotion, imageReady, sharedMotionRef]);

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const lx = e.clientX - rect.left;
    const ly = e.clientY - rect.top;
    const nx = (lx / Math.max(rect.width, 1)) * 2 - 1;
    const ny = (ly / Math.max(rect.height, 1)) * 2 - 1;
    pointerRef.current.tx = Math.max(-1, Math.min(1, nx));
    pointerRef.current.ty = Math.max(-1, Math.min(1, ny));
    pointerRef.current.inside = true;

    if (!reducedMotion && Math.random() < 0.4 && trailMotesRef.current.length < 32) {
      trailMotesRef.current.push({
        x: lx + (Math.random() - 0.5) * 10,
        y: ly + (Math.random() - 0.5) * 10,
        vx: (Math.random() - 0.5) * 18,
        vy: -10 - Math.random() * 18,
        r: 1.5 + Math.random() * 2.2,
        color: MOTE_COLORS[Math.floor(Math.random() * 3)],
        alpha: 0.45,
        phase: 0,
        life: 0,
        maxLife: 0.7 + Math.random() * 0.4,
      });
    }
  };

  const handlePointerLeave = () => {
    pointerRef.current.tx = 0;
    pointerRef.current.ty = 0;
    pointerRef.current.inside = false;
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    const el = stageRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    ripplesRef.current.push({
      x: e.clientX - rect.left,
      y: e.clientY - rect.top,
      age: 0,
      maxAge: 1.15,
    });
    blinkRef.current.active = true;
    blinkRef.current.progress = 0;
    pulseBoostRef.current = 1.0;
    onPulse?.();
  };

  return (
    <div
      ref={stageRef}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={handlePointerDown}
      className={`relative w-full h-full min-h-[480px] lg:min-h-[620px] bg-[#ECE9E0] border border-[#0D2444]/20 overflow-hidden select-none cursor-crosshair ${className}`}
    >
      {/* Cotton Paper Tooth Texture */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 opacity-[0.045] mix-blend-multiply"
        style={{
          backgroundImage:
            'radial-gradient(#0D2444 0.7px, transparent 0.7px), radial-gradient(#C93322 0.45px, transparent 0.45px)',
          backgroundSize: '14px 14px, 22px 22px',
          backgroundPosition: '0 0, 7px 9px',
        }}
      />

      {/* Archival Corner Registration Marks */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-4 z-20 flex flex-col justify-between">
        <div className="flex justify-between font-mono-code text-[10px] tracking-[0.18em] text-[#0D2444]/55">
          <span>+ PLATE IV · HAND-INKED</span>
          <span>+ COBALT / OCHRE / CINNABAR</span>
        </div>
        <div className="flex justify-between font-mono-code text-[10px] tracking-[0.18em] text-[#0D2444]/55">
          <span>SELF-INSPECTION</span>
          <span>CLICK PLATE TO RIPPLE +</span>
        </div>
      </div>

      {imageError && (
        <div className="absolute inset-0 z-10 flex items-center justify-center p-8">
          <img
            src={ARTWORK_URL}
            alt="Hand-drawn risograph illustration of a figure holding a red mirror"
            referrerPolicy="no-referrer"
            className="max-h-full max-w-full object-contain"
          />
        </div>
      )}

      <canvas
        ref={canvasRef}
        aria-label="Animated hand-drawn risograph illustration with synchronized gaze-tracking and blinking eyes"
        className="relative z-10 w-full h-full block"
      />
    </div>
  );
}
