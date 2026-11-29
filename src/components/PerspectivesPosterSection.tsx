import { ArrowDown, ArrowUpRight } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
      className="py-16 sm:py-24 px-4 sm:px-10 max-w-[1440px] mx-auto"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 mb-8">
        <div className="space-y-1.5">
          <span className="font-mono-code text-xs tracking-[0.18em] text-[#C93322]">
            02. Curated Reading
          </span>
          <h2 className="font-sans-ui font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0D2444]">
            Four Perspectives
          </h2>
        </div>

        <button
          type="button"
          onClick={onScrollToIndex}
          className="editorial-link gap-2 font-mono-code text-xs text-[#0D2444]/80 hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
        >
          <span>Jump to Complete Index ({totalCount})</span>
          <ArrowDown className="w-3.5 h-3.5" />
        </button>
      </div>

      {/* SWISS-GRID TYPOGRAPHIC POSTER */}
      <div className="relative bg-[#FFFFFF] text-[#111316] border-2 border-[#111316] overflow-hidden">
        {/* Crisp Architectural Square Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(17,19,22,0.14) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,22,0.14) 1px, transparent 1px)',
            backgroundSize: 'clamp(72px, 11vw, 136px) clamp(72px, 11vw, 136px)',
          }}
        />

        {/* Top Micro Corner Annotations */}
        <div className="relative z-10 px-5 sm:px-10 pt-6 sm:pt-8 flex items-start justify-between font-sans-ui text-xs text-[#111316]/80 leading-tight">
          <div className="space-y-1">
            <p className="max-w-[140px] font-medium">
              select an index to enter essay
            </p>
            <span className="inline-block font-mono-code font-bold text-sm">(&larr;)</span>
          </div>

          <div className="text-right font-mono-code text-[11px] space-y-0.5">
            <p className="font-bold">2022 – 2026</p>
            <p className="text-[#111316]/60">read it again (&larr;)</p>
          </div>
        </div>

        {/* Giant Typographic Rows (01) to (04) */}
        <div className="relative z-10 px-5 sm:px-10 pt-4 pb-6 space-y-1 sm:space-y-2">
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
                    className={`font-sans-ui font-bold tracking-[-0.055em] leading-[0.86] text-[clamp(3.1rem,9.5vw,7.4rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/32 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {pair.left}
                  </span>

                  <span className="inline-flex items-baseline gap-2 sm:gap-4 font-sans-ui">
                    <span
                      className={`font-mono-code text-xs sm:text-sm font-bold tabular-nums transition-colors ${
                        isActive ? 'text-[#C93322]' : 'text-[#111316]/55'
                      }`}
                    >
                      (0{idx + 1})
                    </span>
                    <span className="hidden md:inline font-mono-code text-[11px] tracking-tight text-[#111316]/60">
                      {pair.micro}
                    </span>
                  </span>

                  <span
                    className={`font-sans-ui font-bold tracking-[-0.055em] leading-[0.86] text-[clamp(3.1rem,9.5vw,7.4rem)] transition-colors duration-200 ${
                      isActive ? 'text-[#111316]' : 'text-[#111316]/32 group-hover:text-[#111316]/80'
                    }`}
                  >
                    {pair.right}
                  </span>
                </button>
              </div>
            );
          })}
        </div>

        {/* Lower Split: Condensed Active Essay Excerpt + Overlapping Walking Silhouette Stage */}
        <div className="relative z-10 px-5 sm:px-10 pt-2 pb-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-6 space-y-4">
            <div className="flex items-center justify-between border-b border-[#111316]/18 pb-2 font-mono-code text-[11px] text-[#111316]/65">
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
                className="space-y-3"
              >
                <h3 className="font-display italic text-2xl sm:text-3xl leading-[1.08] text-[#111316]">
                  {current.post.title}
                </h3>
                <p className="font-sans-ui text-sm sm:text-base text-[#111316]/75 leading-relaxed max-w-md">
                  {current.post.excerpt}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenPost(current.post)}
                  className="inline-flex items-center gap-2 px-4 py-2 bg-[#111316] text-[#FFFFFF] font-mono-code text-xs font-bold hover:bg-[#C93322] transition-colors cursor-pointer"
                >
                  <span>Read Full Perspective</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </button>
              </motion.div>
            </AnimatePresence>
          </div>

          {/* High-Contrast Monochrome Striding Figure & Stamp Collage */}
          <div className="lg:col-span-6 relative flex items-end justify-end min-h-[210px] sm:min-h-[250px] pointer-events-none select-none">
            <svg
              viewBox="0 0 420 260"
              fill="none"
              aria-hidden="true"
              className="w-full max-w-[420px] h-auto block"
            >
              {/* Stark sidewalk cast shadow */}
              <polygon points="88,248 410,236 418,248 92,256" fill="#111316" />

              {/* Striding monochrome overcoat silhouette (matches reference figure) */}
              <g fill="#111316">
                {/* Head & sharp jaw profile */}
                <circle cx="204" cy="36" r="16" />
                <path d="M 214 34 L 222 40 L 214 44 Z" />
                {/* Coat & trailing torso */}
                <path d="M 184 54 L 220 52 L 228 148 L 166 154 L 154 114 Z" />
                {/* Shirt & tie negative triangle */}
                <polygon points="198,54 212,54 206,86" fill="#FFFFFF" />
                {/* Forward stride leg & trailing leg */}
                <path d="M 196 146 L 228 242 L 244 242 L 216 144 Z" />
                <path d="M 176 148 L 124 242 L 106 242 L 158 144 Z" />
                {/* Shoes */}
                <path d="M 104 242 L 128 242 L 124 250 L 94 250 Z" />
                <path d="M 226 242 L 254 242 L 256 250 L 226 250 Z" />
              </g>

              {/* Secondary mini figures & hand-lettered stamp echoing right-corner motif */}
              <g transform="translate(278, 128)">
                <circle cx="18" cy="14" r="6" fill="#111316" />
                <path d="M 12 22 L 24 22 L 22 68 L 14 68 Z" fill="#111316" />
                <path d="M 14 68 L 12 96 M 22 68 L 24 96" stroke="#111316" strokeWidth="3.5" />
                <text x="42" y="24" fill="#111316" className="font-sans-ui text-[13px] font-black tracking-tight">
                  IN
                </text>
                <text x="42" y="37" fill="#111316" className="font-sans-ui text-[13px] font-black tracking-tight">
                  TRANSIT
                </text>
                <text x="42" y="50" fill="#111316" className="font-mono-code text-[10px] font-bold">
                  0{activeIdx + 1}/04
                </text>
              </g>
            </svg>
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
