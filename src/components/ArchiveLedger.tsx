import { ArrowLeft, ArrowUpRight, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost, EssayShelf } from '../types/blog.ts';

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
      className="min-h-dvh pt-24 pb-24 px-5 sm:px-10 max-w-[1440px] mx-auto bg-[#06070B] text-[#F5F2EB]"
    >
      <div className="border-b border-[#F5F2EB]/18 pb-8 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStory}
            className="editorial-link inline-flex items-center gap-2 font-mono-code text-xs uppercase tracking-widest text-[#F5F2EB]/80 hover:text-[#FF4D2E] cursor-pointer"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Home</span>
          </button>

          <span className="font-mono-code text-xs uppercase tracking-[0.22em] text-[#9DB4D0] tabular-nums">
            Showing {filteredPosts.length} of {posts.length} Essays
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
          <div className="lg:col-span-7">
            <h1 className="leading-[0.86] select-none text-balance-head">
              <span className="block font-sans-ui font-extrabold text-[clamp(2.8rem,6.5vw,5.4rem)] tracking-[-0.04em] uppercase">
                IN TRANSIT
              </span>
              <span className="block font-display italic text-[clamp(2.6rem,5.8vw,4.8rem)] text-[#FF4D2E] -mt-1">
                complete index
              </span>
            </h1>
          </div>

          <div className="lg:col-span-5">
            <div className="flex items-center gap-2 border-b border-[#F5F2EB]/25 pb-2">
              <Search className="w-4 h-4 text-[#9DB4D0] shrink-0" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search essays, films, Tamil notes, keywords..."
                aria-label="Search archive essays"
                className="w-full bg-transparent text-sm text-[#F5F2EB] focus:outline-none placeholder:text-[#F5F2EB]/40"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-[#F5F2EB]/60 hover:text-[#F5F2EB] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 font-mono-code text-xs uppercase tracking-widest">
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
                    active ? 'text-[#FF4D2E] border-b border-[#FF4D2E] font-medium' : 'text-[#F5F2EB]/55 hover:text-[#9DB4D0]'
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
                  ? 'text-[#FF4D2E] underline underline-offset-4'
                  : 'text-[#F5F2EB]/50 hover:text-[#9DB4D0]'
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
                    ? 'text-[#FF4D2E] underline underline-offset-4'
                    : 'text-[#F5F2EB]/50 hover:text-[#9DB4D0]'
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
          <p className="font-display italic text-3xl text-[#F5F2EB]/75">
            No essays matched your current filter.
          </p>
          <button
            type="button"
            onClick={() => {
              setSelectedShelf('All');
              setSelectedYear('All');
              setQuery('');
            }}
            className="editorial-link font-mono-code text-xs uppercase tracking-widest text-[#FF4D2E] cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="pt-2">
          {filteredPosts.map((post, idx) => (
            <button
              key={post.id}
              type="button"
              onClick={() => onOpenPost(post)}
              className="group w-full text-left py-5 sm:py-6 border-b border-[#F5F2EB]/12 grid grid-cols-12 gap-4 items-baseline hover:bg-[#0B0D14] hover:px-3 transition-all duration-200 cursor-pointer"
            >
              <span className="col-span-2 sm:col-span-1 font-mono-code text-xs text-[#9DB4D0]/65 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>

              <div className="col-span-10 sm:col-span-6 pr-4 space-y-1">
                <h2 className="font-sans-ui font-semibold text-xl sm:text-2xl tracking-tight text-[#F5F2EB] group-hover:text-[#FF4D2E] transition-colors">
                  {post.title}
                </h2>
                <p className="hidden md:block text-sm font-sans-ui text-[#F5F2EB]/60 line-clamp-1">
                  {post.excerpt}
                </p>
              </div>

              <span className="hidden sm:block sm:col-span-2 font-mono-code text-[11px] uppercase tracking-wider text-[#9DB4D0]/85 truncate">
                {post.shelf}
              </span>

              <span className="hidden sm:block sm:col-span-2 font-mono-code text-[11px] text-[#F5F2EB]/55 tabular-nums">
                {post.date}
              </span>

              <span className="hidden sm:flex sm:col-span-1 justify-end items-center gap-1.5 font-mono-code text-[11px] text-[#F5F2EB]/55 tabular-nums">
                <span>{post.readingTimeMinutes}m</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-[#FF4D2E] opacity-45 group-hover:opacity-100 transition-opacity" />
              </span>
            </button>
          ))}
        </div>
      )}
    </motion.div>
  );
}
