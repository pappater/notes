import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { useState } from 'react';
import type { BlogPost } from '../types/blog.ts';

export interface PerspectiveWorkLink {
  label: string;
  post?: BlogPost;
  url?: string;
  onAction?: () => void;
}

export interface PerspectiveEntry {
  id: string;
  leftWord: string;
  rightWord: string;
  micro: string;
  kicker: string;
  headline: string;
  description: string;
  primaryCta: string;
  post: BlogPost;
  works: PerspectiveWorkLink[];
}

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

      <motion.g
        style={{ transformOrigin: '240px -20px' }}
        animate={
          reducedMotion
            ? { rotate: beamRotate, opacity: 0.72 }
            : {
                rotate: [beamRotate - 1.5, beamRotate + 1.5, beamRotate - 1.5],
                opacity: [0.68, 0.92, 0.68],
              }
        }
        transition={{
          rotate: { duration: 5.2, repeat: Infinity, ease: 'easeInOut' },
          opacity: { duration: 3.4, repeat: Infinity, ease: 'easeInOut' },
        }}
      >
        <polygon points="180,-18 320,-18 528,304 168,304" fill="url(#crimson-hatch)" opacity="0.28" />
        <polygon points="228,-18 286,-18 468,304 238,304" fill="#C93322" opacity="0.065" />
        <line x1="228" y1="-18" x2="238" y2="304" stroke="#C93322" strokeWidth="1" strokeDasharray="5 4" opacity="0.42" />
        <line x1="286" y1="-18" x2="468" y2="304" stroke="#111316" strokeWidth="0.9" strokeDasharray="3 5" opacity="0.24" />
      </motion.g>

      {!reducedMotion && (
        <g opacity="0.52">
          {[
            { x1: 60, y: 68, len: 74, dur: 2.3, delay: 0 },
            { x1: 120, y: 124, len: 98, dur: 1.85, delay: 0.55 },
            { x1: 40, y: 186, len: 62, dur: 2.5, delay: 1.1 },
            { x1: 150, y: 242, len: 80, dur: 2.0, delay: 0.3 },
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
                x: [90, -150],
                opacity: [0, 0.72, 0],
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

      <line x1="18" y1="304" x2="528" y2="304" stroke="#111316" strokeWidth="2.2" />
      <line x1="0" y1="312" x2="540" y2="312" stroke="#111316" strokeWidth="1.2" />
      <rect x="0" y="312" width="540" height="18" fill="url(#pavement-dots)" />

      <motion.g
        style={{ transformOrigin: '365px 304px' }}
        animate={
          reducedMotion
            ? {}
            : {
                scaleX: [0.97, 1.05, 0.97],
                skewX: [-1.5, 2, -1.5],
              }
        }
        transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
      >
        <polygon points="108,304 426,288 438,304 114,311" fill="#111316" opacity="0.88" />
        <polygon points="82,304 148,298 184,304 88,308" fill="url(#ink-hatch)" />
      </motion.g>

      <g transform="translate(115, 0)">
        <g>
          <path d="M 220 198 L 154 293 L 130 293 L 198 194 Z" fill="#111316" />
          <path d="M 192 214 L 146 289 L 137 289 L 185 214 Z" fill="url(#ink-hatch)" />
          <line x1="132" y1="288" x2="154" y2="288" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M 128 293 L 158 293 L 161 301 L 146 303 L 112 303 L 117 297 Z" fill="#111316" />
          <path d="M 121 297 L 139 296" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />

          <path d="M 254 196 L 296 293 L 320 293 L 285 190 Z" fill="#111316" />
          <path d="M 278 202 L 311 289 L 300 289 L 270 206 Z" fill="#FFFFFF" opacity="0.88" />
          <path d="M 275 212 L 296 276" stroke="#111316" strokeWidth="2.2" strokeLinecap="round" />
          <line x1="296" y1="288" x2="319" y2="288" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M 294 293 L 326 293 L 343 300 L 342 304 L 292 304 Z" fill="#111316" />
          <path d="M 314 296 L 333 299" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
        </g>

        <motion.g
          style={{ transformOrigin: '250px 202px' }}
          animate={
            reducedMotion
              ? { rotate: 0, y: 0 }
              : {
                  rotate: [
                    activeIdx % 2 === 0 ? -0.6 : 0.4,
                    activeIdx % 2 === 0 ? 1.8 : 2.6,
                    activeIdx % 2 === 0 ? -0.6 : 0.4,
                  ],
                  y: [0, -2.5, 0],
                }
          }
          transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
        >
          <motion.g
            style={{ transformOrigin: '290px 88px' }}
            animate={reducedMotion ? {} : { rotate: [-4, 5, -4] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 294 84 L 308 132 L 302 164 L 290 160 L 293 128 L 284 96 Z" fill="#111316" />
            <path d="M 292 161 L 301 163 L 300 174 L 291 171 Z" fill="#FFFFFF" stroke="#111316" strokeWidth="1.8" />
          </motion.g>

          <motion.g
            style={{ transformOrigin: '235px 140px' }}
            animate={
              reducedMotion
                ? {}
                : {
                    rotate: [0, 5.5, 1.5, 6.5, 0],
                    skewX: [0, 6.5, 1.8, 5.2, 0],
                  }
            }
            transition={{ duration: 2.9, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 212 135 L 176 205 L 222 204 L 245 140 Z" fill="#111316" />
            <path d="M 188 196 L 214 148 M 202 199 L 222 158" stroke="#FFFFFF" strokeWidth="1.35" strokeLinecap="round" />
          </motion.g>

          <path d="M 232 76 L 254 71 L 269 116 L 281 74 L 296 81 L 302 128 L 298 196 L 204 206 L 194 152 Z" fill="#111316" />

          <polygon points="251,72 281,74 274,118 259,110" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
          <motion.polygon
            points="268,78 275,78 273,115 267,108"
            fill="#C93322"
            style={{ transformOrigin: '271px 78px' }}
            animate={reducedMotion ? {} : { rotate: [0, 7, -2, 5, 0] }}
            transition={{ duration: 2.6, repeat: Infinity, ease: 'easeInOut' }}
          />

          <path d="M 252 73 L 266 106 L 253 102 L 245 84 Z" fill="#FFFFFF" />
          <path d="M 281 76 L 292 84 L 284 114 L 273 114 Z" fill="url(#ink-hatch)" />

          <line x1="268" y1="117" x2="263" y2="199" stroke="#FFFFFF" strokeWidth="1.8" />
          <circle cx="258" cy="134" r="2.2" fill="#FFFFFF" />
          <circle cx="256" cy="154" r="2.2" fill="#FFFFFF" />
          <line x1="226" y1="154" x2="246" y2="152" stroke="#FFFFFF" strokeWidth="1.6" />
          <path d="M 205 196 L 222 146 M 218 199 L 233 158 M 277 195 L 286 142" stroke="#FFFFFF" strokeWidth="1.4" strokeLinecap="round" />
          <path d="M 206 168 L 234 156 L 228 198 L 201 202 Z" fill="url(#ink-cross)" opacity="0.65" />

          <motion.g
            style={{ transformOrigin: '264px 72px' }}
            animate={reducedMotion ? {} : { rotate: [-1.4, 2.2, -1.4] }}
            transition={{ duration: 3.8, repeat: Infinity, ease: 'easeInOut' }}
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
            <g clipPath="url(#glasses-lens-clip)">
              <rect x="275" y="40" width="11" height="7" fill="#FFFFFF" opacity="0.35" />
              {!reducedMotion && (
                <motion.polygon
                  points="270,39 275,39 271,48 266,48"
                  fill="#C93322"
                  opacity="0.9"
                  animate={{ x: [-4, 22, 22] }}
                  transition={{ duration: 2.6, repeat: Infinity, repeatDelay: 1.0, ease: 'easeInOut' }}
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

          <motion.g
            style={{ transformOrigin: '236px 84px' }}
            animate={reducedMotion ? {} : { rotate: [-2.8, 2.8, -2.8] }}
            transition={{ duration: 3.4, repeat: Infinity, ease: 'easeInOut' }}
          >
            <path d="M 230 78 L 210 132 L 226 164 L 242 158 L 228 130 L 244 92 Z" fill="#111316" />
            <polygon points="227,156 241,152 244,159 229,163" fill="#FFFFFF" stroke="#111316" strokeWidth="1.4" />
            <path d="M 231 163 L 246 160 L 249 171 L 234 174 Z" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
            <polygon points="238,166 266,158 272,175 243,182" fill="#FFFFFF" stroke="#111316" strokeWidth="2" />
            <line x1="244" y1="170" x2="264" y2="164" stroke="#C93322" strokeWidth="1.6" />
            <line x1="246" y1="175" x2="262" y2="170" stroke="#111316" strokeWidth="1.3" />
            <motion.path
              d="M 267 167 Q 277 172 284 168"
              stroke="#C93322"
              strokeWidth="2"
              strokeLinecap="round"
              fill="none"
              style={{ transformOrigin: '267px 167px' }}
              animate={reducedMotion ? {} : { rotate: [-6, 10, -6] }}
              transition={{ duration: 2.1, repeat: Infinity, ease: 'easeInOut' }}
            />
          </motion.g>
        </motion.g>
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
            <p className="max-w-[190px] font-bold">
              02 · pick a shelf to inspect works inside
            </p>
            <span className="inline-block font-mono-code font-bold text-sm">(&larr;)</span>
          </div>

          <h2 className="font-sans-ui font-black uppercase tracking-[-0.04em] text-2xl sm:text-4xl text-[#111316]">
            Four Worlds &amp; Perspectives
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
            const isActive = activeIdx === idx;
            return (
              <div
                key={item.id}
                onMouseEnter={() => setActiveIdx(idx)}
                className="group relative flex flex-wrap items-baseline justify-between gap-x-4 cursor-pointer py-0.5"
              >
                <button
                  type="button"
                  onClick={() => setActiveIdx(idx)}
                  onFocus={() => setActiveIdx(idx)}
                  aria-pressed={isActive}
                  className="w-full text-left flex flex-wrap items-baseline justify-between gap-x-6 cursor-pointer"
                >
                  <span
                    className={`font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.2rem,9.2vw,8rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/30 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {item.leftWord}
                  </span>

                  <span className="inline-flex items-baseline gap-2 sm:gap-4 font-sans-ui">
                    <span
                      className={`font-mono-code text-xs sm:text-base font-bold tabular-nums transition-colors ${
                        isActive ? 'text-[#C93322]' : 'text-[#111316]/55'
                      }`}
                    >
                      (0{idx + 1})
                    </span>
                    <span className="hidden md:inline font-mono-code text-xs tracking-tight text-[#111316]/75 font-bold">
                      {item.micro}
                    </span>
                  </span>

                  <span
                    className={`font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.2rem,9.2vw,8rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/30 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {item.rightWord}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Lower Split: Rich Context, Key Titles & Live App Links + Woodcut Striding Figure */}
        <div className="px-5 sm:px-10 pt-2 pb-0 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-6 space-y-5 pb-10">
            <div className="flex items-center justify-between border-b border-[#111316]/18 pb-2 font-mono-code text-xs text-[#111316]/75 font-bold">
              <span>0{activeIdx + 1} · {current.kicker}</span>
              <span className="tabular-nums">{current.micro}</span>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={current.id}
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -6 }}
                transition={{ duration: 0.2 }}
                className="space-y-5"
              >
                <h3 className="font-display italic font-bold text-3xl sm:text-4xl lg:text-[44px] leading-[1.02] tracking-tight text-[#111316]">
                  {current.headline}
                </h3>

                <p className="font-sans-ui text-base sm:text-lg text-[#111316]/80 leading-relaxed max-w-xl">
                  {current.description}
                </p>

                {/* Direct Works, Chapters, Books & Web Apps inside this Perspective */}
                {current.works.length > 0 && (
                  <div className="space-y-2 pt-1">
                    <p className="font-mono-code text-[11px] font-bold uppercase text-[#111316]/60">
                      Included Chapters, Books &amp; Apps
                    </p>
                    <div className="flex flex-wrap items-center gap-2">
                      {current.works.map((work) =>
                        work.url ? (
                          <a
                            key={work.label}
                            href={work.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#111316]/35 bg-[#FFFFFF] text-[#111316] font-mono-code text-xs font-bold hover:bg-[#C93322] hover:text-[#FFFFFF] hover:border-[#C93322] transition-colors whitespace-nowrap"
                          >
                            <span>{work.label}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>
                        ) : (
                          <button
                            key={work.label}
                            type="button"
                            onClick={() => {
                              if (work.onAction) {
                                work.onAction();
                              } else if (work.post) {
                                onOpenPost(work.post);
                              }
                            }}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#111316]/35 bg-[#FFFFFF] text-[#111316] font-mono-code text-xs font-bold hover:bg-[#111316] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
                          >
                            <span>{work.label}</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </button>
                        )
                      )}
                    </div>
                  </div>
                )}

                <div className="pt-1">
                  <button
                    type="button"
                    onClick={() => onOpenPost(current.post)}
                    className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#111316] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#C93322] transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <span>{current.primaryCta}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </motion.div>
            </AnimatePresence>
          </div>

          <div className="lg:col-span-6 relative flex items-end justify-end pointer-events-none select-none">
            <StridingManWoodcutArtwork activeIdx={activeIdx} />
          </div>
        </div>

        {/* Bottom Dark Pavement Strip */}
        <div
          aria-hidden="true"
          className="h-5 w-full bg-[#111316] border-t border-[#111316]"
        />
      </div>
    </section>
  );
}
