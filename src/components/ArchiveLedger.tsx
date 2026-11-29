import { ArrowLeft, ArrowUpRight, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost, EssayShelf } from '../types/blog.ts';
import { PostInkSketchPopup } from './PostInkSketchPopup.tsx';

interface ArchiveLedgerProps {
  posts: BlogPost[];
  initialShelf?: EssayShelf | 'All';
  onOpenPost: (post: BlogPost) => void;
  onBackToStory: () => void;
}

const SHELVES: { id: EssayShelf | 'All'; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Life & Reflections', label: 'Life' },
  { id: 'Travel & Places', label: 'Travel' },
  { id: 'Code & Craft', label: 'Code' },
  { id: 'Tamil', label: 'Tamil' },
];

export function ArchiveLedger({
  posts,
  initialShelf = 'All',
  onOpenPost,
  onBackToStory,
}: ArchiveLedgerProps) {
  const [selectedShelf, setSelectedShelf] = useState<EssayShelf | 'All'>(initialShelf);
  const [selectedYear, setSelectedYear] = useState<number | 'All'>('All');
  const [query, setQuery] = useState('');
  const [hoveredPost, setHoveredPost] = useState<BlogPost | null>(null);
  const [hoverCursor, setHoverCursor] = useState<{ x: number; y: number } | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setSelectedShelf(initialShelf);
  }, [initialShelf]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(posts.map((p) => p.year))).sort((a, b) => b - a);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedShelf !== 'All' && post.shelf !== selectedShelf) return false;
      if (selectedYear !== 'All' && post.year !== selectedYear) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.filename.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.content.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedShelf, selectedYear, query]);

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh pt-24 pb-24 px-6 sm:px-10 max-w-[1440px] mx-auto bg-[#F7F3EB] text-[#0D2444]"
    >
      <div className="border-b border-[#0D2444]/16 pb-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStory}
            className="editorial-link inline-flex items-center gap-2 font-mono-code text-xs text-[#0D2444]/80 hover:text-[#C93322] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <span className="font-mono-code text-xs text-[#0D4682] tabular-nums">
            Showing {filteredPosts.length} of {posts.length} Essays
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <h1 className="leading-[0.88] select-none text-balance-head">
              <span className="block font-sans-ui font-extrabold text-[clamp(2.8rem,6.5vw,5.2rem)] tracking-[-0.04em] text-[#0D2444]">
                IN TRANSIT
              </span>
              <span className="block font-display italic text-[clamp(2.4rem,5.2vw,4.4rem)] text-[#C93322] mt-1">
                complete index
              </span>
            </h1>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 border-b border-[#0D2444]/25 pb-2">
              <Search className="w-4 h-4 text-[#0D4682] shrink-0" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search essays, films, Tamil notes, keywords..."
                aria-label="Search archive essays"
                className="w-full bg-transparent text-sm text-[#0D2444] focus:outline-none placeholder:text-[#0D2444]/45"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-[#0D2444]/60 hover:text-[#C93322] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 font-mono-code text-xs">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2" role="tablist" aria-label="Shelf filter">
            {SHELVES.map((shelf) => {
              const active = selectedShelf === shelf.id;
              return (
                <button
                  key={shelf.id}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setSelectedShelf(shelf.id)}
                  className={`cursor-pointer pb-0.5 whitespace-nowrap transition-colors ${
                    active ? 'text-[#C93322] border-b-2 border-[#C93322] font-bold' : 'text-[#0D2444]/65 hover:text-[#0D4682]'
                  }`}
                >
                  {shelf.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => setSelectedYear('All')}
              className={`cursor-pointer ${
                selectedYear === 'All'
                  ? 'text-[#C93322] underline underline-offset-4 font-bold'
                  : 'text-[#0D2444]/60 hover:text-[#0D4682]'
              }`}
            >
              All Years
            </button>
            {availableYears.map((yr) => (
              <button
                key={yr}
                type="button"
                onClick={() => setSelectedYear(yr)}
                className={`cursor-pointer tabular-nums ${
                  selectedYear === yr
                    ? 'text-[#C93322] underline underline-offset-4 font-bold'
                    : 'text-[#0D2444]/60 hover:text-[#0D4682]'
                }`}
              >
                {yr}
              </button>
            ))}
          </div>
        </div>
      </div>

      {filteredPosts.length === 0 ? (
        <div className="py-24 text-center space-y-4">
          <p className="font-display italic text-3xl text-[#0D2444]/75">
            No essays matched your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedShelf('All');
              setSelectedYear('All');
              setQuery('');
            }}
            className="editorial-link font-mono-code text-xs text-[#C93322] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div
          className="pt-2"
          onMouseLeave={() => {
            setHoveredPost(null);
            setHoverCursor(null);
          }}
        >
          {filteredPosts.map((post, idx) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenPost(post)}
              onMouseEnter={(e) => {
                setHoveredPost(post);
                setHoverCursor({ x: e.clientX, y: e.clientY });
              }}
              onMouseMove={(e) => {
                setHoverCursor({ x: e.clientX, y: e.clientY });
              }}
              onFocus={(e) => {
                const r = e.currentTarget.getBoundingClientRect();
                setHoveredPost(post);
                setHoverCursor({ x: r.left + r.width * 0.65, y: r.top + r.height * 0.5 });
              }}
              onBlur={() => {
                setHoveredPost(null);
                setHoverCursor(null);
              }}
              className="group w-full text-left py-5 sm:py-6 border-b border-[#0D2444]/12 grid grid-cols-12 gap-4 items-baseline hover:bg-[#EFECE3] hover:px-3 transition-all duration-200 cursor-pointer"
            >
              <span className="col-span-2 sm:col-span-1 font-mono-code text-xs text-[#0D4682]/80 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>

              <div className="col-span-10 sm:col-span-6 pr-4 space-y-1">
                <h2 className="font-sans-ui font-semibold text-xl sm:text-2xl tracking-tight text-[#0D2444] group-hover:text-[#C93322] transition-colors">
                  {post.title}
                </h2>
                <p className="hidden md:block text-sm font-sans-ui text-[#0D2444]/65 line-clamp-1">
                  {post.excerpt}
                </p>
              </div>

              <span className="hidden sm:block sm:col-span-2 font-mono-code text-xs text-[#0D4682] truncate">
                {post.shelf}
              </span>

              <span className="hidden sm:block sm:col-span-2 font-mono-code text-xs text-[#0D2444]/60 tabular-nums">
                {post.date}
              </span>

              <span className="hidden sm:flex sm:col-span-1 justify-end items-center gap-1.5 font-mono-code text-xs text-[#0D2444]/60 tabular-nums">
                <span>{post.readingTimeMinutes}m</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#C93322] opacity-60 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>
          ))}
        </div>
      )}

      <PostInkSketchPopup post={hoveredPost} cursor={hoverCursor} />
    </motion.div>
  );
}
