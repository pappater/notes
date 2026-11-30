import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { BlogPost } from '../types/blog.ts';

export interface PerspectiveEntry {
  post: BlogPost;
  variant: 'cinema' | 'city' | 'monsoon' | 'code';
  tag: string;
}

const PERSPECTIVE_WORDS: { left: string; right: string; micro: string }[] = [
  { left: 'watch', right: 'closer', micro: 'cinema critique' },
  { left: 'walk', right: 'older', micro: 'old city dusk' },
  { left: 'feel', right: 'louder', micro: 'monsoon prose' },
  { left: 'build', right: 'quieter', micro: 'shell & git craft' },
];

const BEAM_ANGLES = [-4, 2, -7, 4];

function StridingManWoodcutArtwork({ activeIdx }: { activeIdx: number }) {
  const reducedMotion = useReducedMotion();
  const beamRotate = BEAM_ANGLES[activeIdx % BEAM_ANGLES.length];

  return (
    <svg
      viewBox="0 0 540 330"
      fill="none"
      aria-hidden="true"
      className="w-full max-w-[540px] h-auto block overflow-visible"
    >
      <defs>
        {/* Fine diagonal engraving cross-hatch pattern for trench coat shadows & cast shadow */}
        <pattern id="ink-hatch" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(34)">
          <line x1="0" y1="0" x2="0" y2="6" stroke="#111316" strokeWidth="1.5" />
        </pattern>
        <pattern id="ink-cross" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(-22)">
          <line x1="0" y1="0" x2="0" y2="5" stroke="#111316" strokeWidth="1.2" />
          <line x1="0" y1="2.5" x2="5" y2="2.5" stroke="#111316" strokeWidth="0.9" />
        </pattern>
        <pattern id="crimson-hatch" width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(28)">
          <line x1="0" y1="0" x2="0" y2="7" stroke="#C93322" strokeWidth="1.35" opacity="0.45" />
        </pattern>
        <pattern id="pavement-dots" width="4" height="4" patternUnits="userSpaceOnUse">
          <circle cx="1.5" cy="1.5" r="0.85" fill="#111316" opacity="0.45" />
        </pattern>
        <clipPath id="glasses-lens-clip">
          <rect x="275" y="40" width="11" height="7" rx="1.5" />
        </clipPath>
      </defs>

      {/* Dramatic Sweeping Noir Streetlamp Light Cone & Crimson Hatch Aura */}
      <motion.g
        style={{ transformOrigin: '120px -20px' }}
        animate={
          reducedMotion
            ? { rotate: beamRotate, opacity: 0.7 }
            : {
                rotate: [beamRotate - 1.8, beamRotate + 1.8, beamRotate - 1.8],
                opacity: [0.68, 0.92, 0.68],
              }
        }
        transition={{
          rotate: { duration: 4.8, repeat: Infinity, ease: 'easeInOut' },
          opacity: { duration: 3.2, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <polygon points="100,-18 220,-18 465,304 90,304" fill="url(#crimson-hatch)" opacity="0.28" />
        <polygon points="145,-18 192,-18 390,304 168,304" fill="#C93322" opacity="0.06" />
        <line x1="145" y1="-18" x2="168" y2="304" stroke="#C93322" strokeWidth="1" strokeDasharray="5 4" opacity="0.4" />
        <line x1="192" y1="-18" x2="390" y2="304" stroke="#111316" strokeWidth="0.9" strokeDasharray="3 5" opacity="0.25" />
      </motion.g>

      {/* Wind-Whipped Woodcut Speed & Rain-Draft Streaks */}
      {!reducedMotion && (
        <g opacity="0.55">
          {[
            { x1: 30, y: 74, len: 68, dur: 2.1, delay: 0 },
            { x1: 80, y: 128, len: 92, dur: 1.7, delay: 0.5 },
            { x1: 12, y: 184, len: 56, dur: 2.4, delay: 1.1 },
            { x1: 110, y: 244, len: 74, dur: 1.9, delay: 0.3 },
          ].map((streak, i) => (
            <motion.line
              key={`wind-${i}`}
              x1={streak.x1}
              y1={streak.y}
              x2={streak.x1 + streak.len}
              y2={streak.y - 4}
              stroke={i === 1 ? '#C93322' : '#111316'}
              strokeWidth={i === 1 ? 1.5 : 1.1}
              strokeLinecap="round"
              animate={{
                x: [90, -140],
                opacity: [0, 0.75, 0],
              }}
              transition={{
                duration: streak.dur,
                repeat: Infinity,
                delay: streak.delay,
                ease: 'linear',
              }}
            />
          ))}
        </g>
      )}

      {/* Architectural horizon pavement lines & stippled kerb texture */}
      <line x1="18" y1="304" x2="528" y2="304" stroke="#111316" strokeWidth="2.2" />
      <line x1="0" y1="312" x2="540" y2="312" stroke="#111316" strokeWidth="1.2" />
      <rect x="0" y="312" width="540" height="18" fill="url(#pavement-dots)" />

      {/* Dramatic Long Sidewalk Cast Shadow — stretches & breathes in sync with stride */}
      <motion.g
        style={{ transformOrigin: '220px 304px' }}
        animate={
          reducedMotion
            ? {}
            : {
                scaleX: [0.96, 1.07, 0.96, 1.04, 0.96],
                skewX: [-2, 3, -2, 2, -2],
              }
        }
        transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
      >
        <polygon points="116,304 516,284 532,304 128,312" fill="#111316" opacity="0.92" />
        <polygon points="92,304 148,298 180,304 96,308" fill="url(#ink-hatch)" />
      </motion.g>

      {/* PRIMARY FIGURE: TAILORED TRENCH-COAT FLÂNEUR IN DRAMATIC ARTICULATED STRIDE */}
      <motion.g
        key={`stride-surge-${activeIdx}`}
        initial={reducedMotion ? false : { x: -16, opacity: 0.85 }}
        animate={{ x: 0, opacity: 1 }}
        transition={{ duration: 0.45, ease: [0.16, 1, 0.3, 1] }}
      >
        <motion.g
          style={{ transformOrigin: '250px 295px' }}
          animate={
            reducedMotion
              ? {}
              : {
                  y: [0, -7, 0, -6, 0],
                  rotate: [0.6, 2.2, 0.4, 2.0, 0.6],
                }
          }
          transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
        >
          {/* Rear Swing Arm Silhouette (behind torso) */}
          <motion.g
            style={{ transformOrigin: '290px 88px' }}
            animate={reducedMotion ? {} : { rotate: [-14, 15, -14] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 294 84 L 308 132 L 302 164 L 290 160 L 293 128 L 284 96 Z" fill="#111316" />
            <path d="M 292 161 L 301 163 L 300 174 L 291 171 Z" fill="#FFFFFF" stroke="#111316" strokeWidth="1.8" />
          </motion.g>

          {/* Rear Trailing Leg (articulated from hip) */}
          <motion.g
            style={{ transformOrigin: '215px 198px' }}
            animate={reducedMotion ? {} : { rotate: [-10, 14, -10] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 220 198 L 154 293 L 130 293 L 198 194 Z" fill="#111316" />
            <path d="M 192 214 L 146 289 L 137 289 L 185 214 Z" fill="url(#ink-hatch)" />
            <line x1="132" y1="288" x2="154" y2="288" stroke="#FFFFFF" strokeWidth="1.6" />
            <path d="M 128 293 L 158 293 L 161 301 L 146 303 L 112 303 L 117 297 Z" fill="#111316" />
            <path d="M 121 297 L 139 296" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          </motion.g>

          {/* Front Advancing Leg (counter-articulated from hip) */}
          <motion.g
            style={{ transformOrigin: '268px 195px' }}
            animate={reducedMotion ? {} : { rotate: [11, -13, 11] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 254 196 L 296 293 L 320 293 L 285 190 Z" fill="#111316" />
            <path d="M 278 202 L 311 289 L 300 289 L 270 206 Z" fill="#FFFFFF" opacity="0.88" />
            <path d="M 275 212 L 296 276" stroke="#111316" strokeWidth="2.2" strokeLinecap="round" />
            <line x1="296" y1="288" x2="319" y2="288" stroke="#FFFFFF" strokeWidth="1.6" />
            <path d="M 294 293 L 326 293 L 343 300 L 342 304 L 292 304 Z" fill="#111316" />
            <path d="M 314 296 L 333 299" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          </motion.g>

          {/* Billowing Trench Coat Skirt Flare (reacts to wind & step) */}
          <motion.g
            style={{ transformOrigin: '235px 140px' }}
            animate={
              reducedMotion
                ? {}
                : {
                    rotate: [0, 3.8, -1.2, 3.2, 0],
                    skewX: [0, 4.5, -1, 3.5, 0],
                  }
            }
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 212 135 L 182 204 L 222 204 L 245 140 Z" fill="#111316" />
            <path d="M 192 195 L 214 148 M 204 199 L 222 158" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" />
          </motion.g>

          {/* Structured Trench Coat / Blazer Torso with Dynamic Fold Planes */}
          <path d="M 232 76 L 254 71 L 269 116 L 281 74 L 296 81 L 302 128 L 298 196 L 204 206 L 194 152 Z" fill="#111316" />

          {/* Crisp Dress Shirt Collar & Dramatic Crimson Tie Accent */}
          <polygon points="251,72 281,74 274,118 259,110" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
          <motion.polygon
            points="268,78 275,78 273,115 267,108"
            fill="#C93322"
            style={{ transformOrigin: '271px 78px' }}
            animate={reducedMotion ? {} : { rotate: [0, 5, -2, 4, 0] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          />

          {/* High-contrast light catch on left shoulder, notched lapel & sleeve drape */}
          <path d="M 252 73 L 266 106 L 253 102 L 245 84 Z" fill="#FFFFFF" />
          <path d="M 281 76 L 292 84 L 284 114 L 273 114 Z" fill="url(#ink-hatch)" />

          {/* Coat front flap edge, buttons, pocket welt & storm flap hatching */}
          <line x1="268" y1="117" x2="263" y2="199" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="258" cy="134" r="2.2" fill="#FFFFFF" />
          <circle cx="256" cy="154" r="2.2" fill="#FFFFFF" />
          <line x1="226" y1="154" x2="246" y2="152" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M 205 196 L 222 146 M 218 199 L 233 158 M 277 195 L 286 142" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M 206 168 L 234 156 L 228 198 L 201 202 Z" fill="url(#ink-cross)" opacity="0.65" />

          {/* Sculpted Head Profile, Glasses Lens Glint & Hair Sweep */}
          <motion.g
            style={{ transformOrigin: '264px 72px' }}
            animate={reducedMotion ? {} : { rotate: [-1.8, 2.4, -1.8] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path
              d="M 244 48 C 242 29, 255 18, 272 20 C 287 22, 294 34, 290 48 L 285 62 L 266 66 L 263 75 L 246 72 L 246 58 Z"
              fill="#111316"
            />
            <path
              d="M 271 36 C 280 35, 287 40, 288 47 C 287 55, 282 61, 274 62 C 269 57, 267 45, 271 36 Z"
              fill="#FFFFFF"
            />
            <path
              d="M 287 41 L 294 49 L 287 51 L 289 55 L 286 58 L 287 62 L 278 64"
              stroke="#111316"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              fill="#FFFFFF"
            />
            {/* Dramatic Anime/Noir Glint sweeping across Eyeglass Frame */}
            <g clipPath="url(#glasses-lens-clip)">
              <rect x="275" y="40" width="11" height="7" fill="#FFFFFF" opacity="0.35" />
              {!reducedMotion && (
                <motion.polygon
                  points="270,39 275,39 271,48 266,48"
                  fill="#C93322"
                  opacity="0.85"
                  animate={{ x: [-4, 22, 22] }}
                  transition={{ duration: 2.8, repeat: Infinity, repeatDelay: 0.9, ease: 'easeInOut' }}
                />
              )}
            </g>
            <rect x="275" y="40" width="11" height="7" rx="1.5" fill="none" stroke="#111316" strokeWidth="2.1" />
            <line x1="264" y1="44" x2="275" y2="43" stroke="#111316" strokeWidth="1.8" />
            <path d="M 262 43 C 258 44, 258 52, 263 53" stroke="#FFFFFF" strokeWidth="1.8" fill="none" />
            <path
              d="M 250 28 C 258 23, 270 23, 280 27 M 248 35 C 256 30, 265 30, 272 32 M 248 43 L 258 41"
              stroke="#FFFFFF"
              strokeWidth="1.35"
              strokeLinecap="round"
            />
          </motion.g>

          {/* Forward Arm with Cuff & Hand Clutching Rolled Essay Folio */}
          <motion.g
            style={{ transformOrigin: '236px 84px' }}
            animate={reducedMotion ? {} : { rotate: [10, -11, 10] }}
            transition={{ duration: 1.8, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 230 78 L 210 132 L 226 164 L 242 158 L 228 130 L 244 92 Z" fill="#111316" />
            <polygon points="227,156 241,152 244,159 229,163" fill="#FFFFFF" stroke="#111316" strokeWidth="1.4" />
            <path d="M 231 163 L 246 160 L 249 171 L 234 174 Z" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
            <polygon points="238,166 266,158 272,175 243,182" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
            <line x1="244" y1="170" x2="264" y2="164" stroke="#C93322" strokeWidth="1.6" />
            <line x1="246" y1="175" x2="262" y2="170" stroke="#111316" strokeWidth="1.3" />
          </motion.g>
        </motion.g>
      </motion.g>

      {/* SECONDARY EDITORIAL COLLAGE CLUSTER */}
      <g transform="translate(370, 146)">
        {/* Standing distant witness leaning subtly to watch him pass */}
        <g transform="translate(0, 26)">
          <motion.g
            style={{ transformOrigin: '16px 98px' }}
            animate={reducedMotion ? {} : { rotate: [-1.2, 1.5, -1.2] }}
            transition={{ duration: 3.6, repeat: Infinity, ease: 'easeInOut' }}
          >
            <circle cx="16" cy="11" r="6.5" fill="#111316" />
            <line x1="8" y1="8" x2="24" y2="8" stroke="#111316" strokeWidth="2.2" />
            <path d="M 8 19 L 24 19 L 27 64 L 5 64 Z" fill="#111316" />
            <line x1="16" y1="22" x2="16" y2="62" stroke="#FFFFFF" strokeWidth="1.2" />
            <path d="M 10 64 L 9 98 M 22 64 L 23 98" stroke="#111316" strokeWidth="4" strokeLinecap="round" />
          </motion.g>
        </g>

        {/* Kneeling ink-sketch observer examining fluttering pavement notes */}
        <g transform="translate(36, 76)">
          <circle cx="28" cy="14" r="6" fill="#111316" />
          <path d="M 14 22 L 32 18 L 28 36 L 6 42 Z" fill="#111316" />
          <path d="M 29 24 L 38 45 M 10 38 L 4 50 L 22 50" stroke="#111316" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round" />
          {/* Tiny ink sheet fluttering in street draft */}
          <motion.polygon
            points="34,47 58,43 62,51 38,54"
            fill="#FFFFFF"
            stroke="#111316"
            strokeWidth="1.6"
            style={{ transformOrigin: '36px 50px' }}
            animate={reducedMotion ? {} : { rotate: [0, -6, 2, -4, 0] }}
            transition={{ duration: 2.2, repeat: Infinity, ease: 'easeInOut' }}
          />
        </g>

        {/* Hand-Drawn Editorial Stamp Seal — slams cleanly on perspective switch */}
        <g transform="translate(56, 6)">
          <motion.g
            key={`stamp-${activeIdx}`}
            style={{ transformOrigin: '48px 29px' }}
            initial={reducedMotion ? false : { scale: 1.28, rotate: -9, opacity: 0.4 }}
            animate={{ scale: 1, rotate: -1.5, opacity: 1 }}
            transition={{ type: 'spring', stiffness: 420, damping: 20 }}
          >
            <rect x="0" y="0" width="96" height="58" fill="#FFFFFF" stroke="#111316" strokeWidth="2.2" />
            <rect x="3" y="3" width="90" height="52" fill="none" stroke="#111316" strokeWidth="1" strokeDasharray="3 2" />
            <text x="10" y="21" fill="#111316" className="font-sans-ui text-[13px] font-black tracking-tight">
              IN TRANSIT
            </text>
            <text x="10" y="35" fill="#C93322" className="font-display italic text-[13px] font-black">
              perspective
            </text>
            <text x="10" y="48" fill="#111316" className="font-mono-code text-[10px] font-bold tabular-nums">
              PLATE 0{activeIdx + 1} / 04
            </text>
          </motion.g>
        </g>
      </g>
    </svg>
  );
}

export function PerspectivesPosterSection({
  items,
  totalCount,
  onOpenPost,
  onScrollToIndex,
}: {
  items: PerspectiveEntry[];
  totalCount: number;
  onOpenPost: (post: BlogPost) => void;
  onScrollToIndex: () => void;
}) {
  const [activeIdx, setActiveIdx] = useState(0);
  const current = items[activeIdx] || items[0];

  if (!current) return null;

  return (
    <section
      id="four-perspectives"
      className="w-full bg-[#FFFFFF] text-[#111316] border-b-2 border-[#111316] relative overflow-hidden"
    >
      {/* Crisp Architectural Square Grid Overlay */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-65"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(17,19,22,0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,22,0.13) 1px, transparent 1px)',
          backgroundSize: 'clamp(76px, 11vw, 138px) clamp(76px, 11vw, 138px)',
        }}
      />

      <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#111316]">
        {/* Top Micro Corner Annotations & Section Title */}
        <div className="px-5 sm:px-10 pt-8 sm:pt-12 flex flex-wrap items-start justify-between gap-4 font-sans-ui text-xs text-[#111316]/85 leading-tight">
          <div className="space-y-1">
            <p className="max-w-[160px] font-bold">
              02 · select an index to enter essay
            </p>
            <span className="inline-block font-mono-code font-bold text-sm">(&larr;)</span>
          </div>

          <h2 className="font-sans-ui font-black uppercase tracking-[-0.04em] text-2xl sm:text-4xl text-[#111316]">
            Four Perspectives
          </h2>

          <button
            type="button"
            onClick={onScrollToIndex}
            className="text-right font-mono-code text-xs space-y-0.5 hover:text-[#C93322] transition-colors cursor-pointer"
          >
            <p className="font-bold">all {totalCount} essays</p>
            <p className="inline-flex items-center gap-1 text-[#111316]/65">
              <span>jump down</span>
              <ArrowDown className="w-3 h-3" />
            </p>
          </button>
        </div>

        {/* Giant Typographic Rows (01) to (04) */}
        <div className="px-5 sm:px-10 pt-6 pb-8 space-y-1 sm:space-y-2">
          {items.map((item, idx) => {
            const pair = PERSPECTIVE_WORDS[idx % PERSPECTIVE_WORDS.length];
            const isActive = activeIdx === idx;
            return (
              <div
                key={item.post.id}
                onMouseEnter={() => setActiveIdx(idx)}
                className="group relative flex flex-wrap items-baseline justify-between gap-x-4 cursor-pointer py-0.5"
              >
                <button
                  type="button"
                  onClick={() => onOpenPost(item.post)}
                  onFocus={() => setActiveIdx(idx)}
                  className="w-full text-left flex flex-wrap items-baseline justify-between gap-x-6 cursor-pointer"
                >
                  <span
                    className={`font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.6rem,10.2vw,8.6rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/30 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {pair.left}
                  </span>

                  <span className="inline-flex items-baseline gap-2 sm:gap-4 font-sans-ui">
                    <span
                      className={`font-mono-code text-xs sm:text-base font-bold tabular-nums transition-colors ${
                        isActive ? 'text-[#C93322]' : 'text-[#111316]/55'
                      }`}
                    >
                      (0{idx + 1})
                    </span>
                    <span className="hidden md:inline font-mono-code text-xs tracking-tight text-[#111316]/65">
                      {pair.micro}
                    </span>
                  </span>

                  <span
                    className={`font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.6rem,10.2vw,8.6rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/30 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {pair.right}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Lower Split: Condensed Active Essay Excerpt + Detailed Woodcut Striding Figure */}
        <div className="px-5 sm:px-10 pt-2 pb-0 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-6 space-y-4 pb-10">
            <div className="flex items-center justify-between border-b border-[#111316]/18 pb-2 font-mono-code text-xs text-[#111316]/70">
              <span>0{activeIdx + 1} · {current.tag}</span>
              <span className="tabular-nums">{current.post.displayDate} · {current.post.readingTimeMinutes} min</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.post.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-4"
              >
                <h3 className="font-display italic font-bold text-3xl sm:text-5xl leading-[0.98] tracking-tight text-[#111316]">
                  {current.post.title}
                </h3>
                <p className="font-sans-ui text-base sm:text-lg text-[#111316]/78 leading-relaxed max-w-lg">
                  {current.post.excerpt}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenPost(current.post)}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111316] text-[#FFFFFF] font-mono-code text-xs font-bold hover:bg-[#C93322] transition-colors cursor-pointer"
                >
                  <span>Read Full Perspective</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6 relative flex items-end justify-end pointer-events-none select-none">
            <StridingManWoodcutArtwork activeIdx={activeIdx} />
          </div>
        </div>

        {/* Bottom Dark Pavement Strip (signature base edge of reference poster) */}
        <div
          aria-hidden="true"
          className="h-5 w-full bg-[#111316] border-t border-[#111316]"
        />
      </div>
    </section>
  );
}
