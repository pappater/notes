import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveFilter, BlogPost } from '../types/blog.ts';
import { matchesArchiveFilter } from '../lib/markdownPosts.ts';
import { PostInkSketchArtwork } from './PostInkSketchPopup.tsx';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';

interface ArchiveLedgerProps {
  posts: BlogPost[];
  initialShelf?: ArchiveFilter;
  onOpenPost: (post: BlogPost) => void;
  onBackToStory: () => void;
}

const SHELVES: { id: ArchiveFilter; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Life & Reflections', label: 'Life' },
  { id: 'Travel & Places', label: 'Travel' },
  { id: 'Code & Craft', label: 'Code' },
  { id: 'Tamil', label: 'Tamil' },
  { id: 'Photos', label: 'Photos' },
  { id: 'Audio', label: 'Audio' },
  { id: 'The Blank Man', label: 'The Blank Man' },
  { id: 'Clueless Man - 2', label: 'Clueless Man - 2' },
  { id: "Clueless Man's Curious", label: "Clueless Man's Curious" },
  { id: 'Summaries', label: 'Summaries' },
];

export function ArchiveLedger({
  posts,
  initialShelf = 'All',
  onOpenPost,
  onBackToStory,
}: ArchiveLedgerProps) {
  const [selectedShelf, setSelectedShelf] = useState<ArchiveFilter>(initialShelf);
  const [selectedYear, setSelectedYear] = useState<number | 'All'>('All');
  const [query, setQuery] = useState('');
  const [viewMode, setViewMode] = useState<'ledger' | 'spines'>('ledger');
  const [activePostId, setActivePostId] = useState<string>(posts[0]?.id || '');
  const inputRef = useRef<HTMLInputElement>(null);
  const spineTrackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setSelectedShelf(initialShelf);
  }, [initialShelf]);

  const availableYears = useMemo(() => {
    return Array.from(new Set(posts.map((p) => p.year))).sort((a, b) => b - a);
  }, [posts]);

  const filteredPosts = useMemo(() => {
    const q = query.trim().toLowerCase();
    return posts.filter((post) => {
      if (!matchesArchiveFilter(post, selectedShelf)) return false;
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

  useEffect(() => {
    if (filteredPosts.length > 0 && !filteredPosts.some((p) => p.id === activePostId)) {
      setActivePostId(filteredPosts[0].id);
    }
  }, [filteredPosts, activePostId]);

  const activePost = useMemo(() => {
    return filteredPosts.find((p) => p.id === activePostId) || filteredPosts[0] || posts[0];
  }, [filteredPosts, activePostId, posts]);

  const panSpines = (dir: -1 | 1) => {
    const el = spineTrackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(360, el.clientWidth * 0.65), behavior: 'smooth' });
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full bg-[#F21B0D] text-[#0A0C08] flex flex-col justify-between"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] flex-1 flex flex-col">
        {/* TOP SWISS EXHIBITION BAR */}
        <header className="px-5 sm:px-10 py-4 border-b-2 border-[#0A0C08] flex flex-wrap items-center justify-between gap-4">
          <button
            type="button"
            onClick={onBackToStory}
            className="inline-flex items-center gap-2 font-mono-code text-xs font-bold uppercase text-[#0A0C08] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap shrink-0"
          >
            <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
            <span>Back to Home</span>
          </button>

          <div className="flex flex-wrap items-center gap-4">
            <div className="inline-flex border-2 border-[#0A0C08] font-mono-code text-xs font-bold">
              <button
                type="button"
                onClick={() => setViewMode('ledger')}
                className={`px-3 py-1.5 uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'ledger'
                    ? 'bg-[#0A0C08] text-[#F21B0D]'
                    : 'text-[#0A0C08] hover:bg-[#0A0C08]/10'
                }`}
              >
                Catalogue Index
              </button>
              <button
                type="button"
                onClick={() => setViewMode('spines')}
                className={`px-3 py-1.5 border-l-2 border-[#0A0C08] uppercase cursor-pointer transition-colors whitespace-nowrap shrink-0 ${
                  viewMode === 'spines'
                    ? 'bg-[#0A0C08] text-[#F21B0D]'
                    : 'text-[#0A0C08] hover:bg-[#0A0C08]/10'
                }`}
              >
                Spine Wall
              </button>
            </div>

            <span className="font-mono-code text-xs font-bold uppercase tabular-nums text-[#0A0C08]">
              {filteredPosts.length} of {posts.length} Essays
            </span>
          </div>
        </header>

        {/* MONUMENTAL FULL-WIDTH POSTER TITLE + FULL-TEXT SEARCH */}
        <div className="px-5 sm:px-10 pt-8 pb-6 border-b-2 border-[#0A0C08] grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-7">
            <h1 className="leading-[0.84] select-none">
              <span className="block font-sans-ui font-black uppercase text-[clamp(3.2rem,8.5vw,7.6rem)] tracking-[-0.055em] text-[#0A0C08]">
                CLUELESS MAN
              </span>
              <span className="flex flex-wrap items-baseline gap-x-5 mt-1">
                <span className="font-display italic font-black text-[clamp(2.4rem,5.5vw,4.8rem)] tracking-tight text-[#0A0C08]">
                  complete archive
                </span>
                <span
                  className="font-sans-ui font-black text-[clamp(2.2rem,5vw,4.4rem)] tracking-[-0.04em] tabular-nums"
                  style={{
                    color: 'transparent',
                    WebkitTextStroke: '1.8px #0A0C08',
                  }}
                >
                  2022–2026
                </span>
              </span>
            </h1>
          </div>

          <div className="lg:col-span-5 space-y-5">
            <div className="flex items-center gap-2.5 border-b-2 border-[#0A0C08] pb-2">
              <Search className="w-4 h-4 text-[#0A0C08] shrink-0 stroke-[2.5]" />
              <input
                ref={inputRef}
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search full essays, films, cities, Tamil notes..."
                aria-label="Search archive essays"
                className="w-full bg-transparent text-sm sm:text-base font-sans-ui font-bold text-[#0A0C08] focus:outline-none placeholder:text-[#0A0C08]/60"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  aria-label="Clear search"
                  className="text-[#0A0C08] hover:opacity-70 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>

            {/* SHELF & YEAR FILTERS */}
            <div className="flex flex-wrap items-center justify-between gap-4 font-mono-code text-xs">
              <div className="flex flex-wrap items-center gap-2" role="tablist" aria-label="Shelf filter">
                {SHELVES.map((shelf) => {
                  const active = selectedShelf === shelf.id;
                  const count = posts.filter((p) => matchesArchiveFilter(p, shelf.id)).length;
                  return (
                    <button
                      key={shelf.id}
                      type="button"
                      role="tab"
                      aria-selected={active}
                      onClick={() => setSelectedShelf(shelf.id)}
                      className={`px-2.5 py-1 uppercase font-bold cursor-pointer whitespace-nowrap shrink-0 tabular-nums transition-colors ${
                        active
                          ? 'bg-[#0A0C08] text-[#F21B0D]'
                          : 'border border-[#0A0C08]/40 text-[#0A0C08] hover:border-[#0A0C08]'
                      }`}
                    >
                      {shelf.label} ({count})
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => setSelectedYear('All')}
                  className={`cursor-pointer uppercase font-bold ${
                    selectedYear === 'All'
                      ? 'underline decoration-2 underline-offset-4'
                      : 'text-[#0A0C08]/70 hover:text-[#0A0C08]'
                  }`}
                >
                  All Years
                </button>
                {availableYears.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setSelectedYear(yr)}
                    className={`cursor-pointer tabular-nums font-bold ${
                      selectedYear === yr
                        ? 'underline decoration-2 underline-offset-4'
                        : 'text-[#0A0C08]/70 hover:text-[#0A0C08]'
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* MAIN SPLIT EXHIBITION WORKSPACE */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 border-b-2 border-[#0A0C08]">
          {/* LEFT STICKY MONOCHROME ARTWORK & ACTIVE ESSAY PLATE */}
          <aside className="lg:col-span-4 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] p-5 sm:p-8 flex flex-col justify-between gap-6">
            <div className="lg:sticky lg:top-6 space-y-5">
              {activePost && (
                <>
                  <div className="bg-[#FFFFFF] border-2 border-[#0A0C08] p-3">
                    <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] font-bold pb-2 border-b border-[#0A0C08]/20 text-[#0A0C08]">
                      <span className="truncate">
                        {activePost.series
                          ? `SERIES · ${activePost.series.toUpperCase()}${activePost.episode ? ` · EP ${String(activePost.episode).padStart(2, '0')}` : ''}`
                          : activePost.shelf.toUpperCase()}
                      </span>
                      <span className="tabular-nums shrink-0">
                        {activePost.date} · {activePost.readingTimeMinutes}M
                      </span>
                    </div>
                    <div className="py-2">
                      <PostInkSketchArtwork post={activePost} />
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h2 className="font-display italic font-black text-3xl sm:text-4xl leading-[0.95] tracking-tight text-[#0A0C08]">
                      {activePost.title}
                    </h2>
                    <p className="font-sans-ui font-bold text-sm text-[#0A0C08]/85 leading-snug line-clamp-3">
                      {activePost.excerpt}
                    </p>
                    <button
                      type="button"
                      onClick={() => onOpenPost(activePost)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0C08] text-[#F21B0D] font-sans-ui text-xs font-black uppercase tracking-wider hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer"
                    >
                      <span>Open Essay</span>
                      <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </>
              )}

              {/* Sideways Rotated Museum Colophon */}
              <div className="pt-5 border-t-2 border-[#0A0C08] flex items-end justify-between gap-4">
                <div
                  className="font-sans-ui font-black text-xs uppercase leading-[1.15] tracking-tight text-[#0A0C08] select-none"
                  style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
                >
                  <span className="block">CLUELESS MAN LEDGER</span>
                  <span className="block">ENGLISH &amp; தமிழ்</span>
                  <span className="block">{filteredPosts.length} INDEXED WORKS</span>
                </div>

                <div className="font-mono-code text-[11px] font-bold uppercase text-right space-y-1 text-[#0A0C08]/85">
                  <p>HOVER ROW TO INSPECT</p>
                  <p>CLICK TITLE TO READ</p>
                </div>
              </div>
            </div>
          </aside>

          {/* RIGHT CATALOGUE INDEX OR HORIZONTAL SPINE WALL */}
          <div className="lg:col-span-8 flex flex-col min-w-0">
            {filteredPosts.length === 0 ? (
              <div className="py-24 px-8 text-center space-y-5 my-auto">
                <p className="font-display italic font-black text-4xl text-[#0A0C08]">
                  No essays matched your current filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShelf('All');
                    setSelectedYear('All');
                    setQuery('');
                  }}
                  className="px-5 py-2.5 bg-[#0A0C08] text-[#F21B0D] font-mono-code text-xs font-bold uppercase cursor-pointer"
                >
                  Reset All Filters
                </button>
              </div>
            ) : viewMode === 'ledger' ? (
              <div className="divide-y-2 divide-[#0A0C08]/25">
                {filteredPosts.map((post, idx) => {
                  const isActive = activePost?.id === post.id;
                  return (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() => onOpenPost(post)}
                      onMouseEnter={() => setActivePostId(post.id)}
                      onFocus={() => setActivePostId(post.id)}
                      className={`group w-full text-left px-5 sm:px-8 py-5 sm:py-6 grid grid-cols-12 gap-4 items-center transition-colors cursor-pointer ${
                        isActive ? 'bg-[#0A0C08]/10' : 'hover:bg-[#0A0C08]/8'
                      }`}
                    >
                      {/* Outlined / Solid Oversized Index Number */}
                      <span
                        className="col-span-2 sm:col-span-1 font-sans-ui font-black text-2xl sm:text-4xl tracking-[-0.05em] tabular-nums leading-none"
                        style={
                          isActive
                            ? {
                                color: 'transparent',
                                WebkitTextStroke: '1.5px #0A0C08',
                              }
                            : { color: '#0A0C08' }
                        }
                      >
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      <div className="col-span-10 sm:col-span-7 min-w-0 space-y-1">
                        <h3 className="font-sans-ui font-black text-xl sm:text-3xl tracking-[-0.04em] leading-[0.98] text-[#0A0C08] uppercase truncate">
                          {post.title}
                        </h3>
                        <p className="font-sans-ui font-semibold text-xs sm:text-sm text-[#0A0C08]/80 line-clamp-1">
                          {post.excerpt}
                        </p>
                      </div>

                      <div className="hidden sm:flex sm:col-span-2 flex-col items-end font-mono-code text-[11px] font-bold text-[#0A0C08] tabular-nums">
                        <span>{post.date}</span>
                        <span className="text-[#0A0C08]/70">{post.readingTimeMinutes}M READ</span>
                      </div>

                      {/* Signature Poster Shaft Arrow Extending Horizontally */}
                      <div className="hidden sm:flex sm:col-span-2 items-center justify-end gap-0 pl-2">
                        <div className="h-[2px] flex-1 bg-[#0A0C08] group-hover:scale-x-105 origin-right transition-transform" />
                        <svg
                          viewBox="0 0 12 16"
                          className="w-3 h-4 text-[#0A0C08] shrink-0 -ml-[1px]"
                          fill="none"
                          aria-hidden="true"
                        >
                          <path
                            d="M2 1.5 L10 8 L2 14.5"
                            stroke="currentColor"
                            strokeWidth="2.2"
                            strokeLinecap="square"
                          />
                        </svg>
                      </div>
                    </button>
                  );
                })}
              </div>
            ) : (
              <div className="flex flex-col flex-1">
                <div className="px-5 py-3 border-b-2 border-[#0A0C08] flex items-center justify-between">
                  <span className="font-mono-code text-xs font-bold uppercase">
                    Horizontal Exhibition Wall · Scroll or Pan
                  </span>
                  <div className="flex items-center border-2 border-[#0A0C08]">
                    <button
                      type="button"
                      onClick={() => panSpines(-1)}
                      aria-label="Pan left"
                      className="p-2 hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer"
                    >
                      <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
                    </button>
                    <button
                      type="button"
                      onClick={() => panSpines(1)}
                      aria-label="Pan right"
                      className="p-2 border-l-2 border-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer"
                    >
                      <ArrowRight className="w-4 h-4 stroke-[2.5]" />
                    </button>
                  </div>
                </div>

                <div
                  ref={spineTrackRef}
                  className="flex-1 overflow-x-auto overflow-y-hidden flex items-stretch divide-x-2 divide-[#0A0C08]/25 scroll-smooth"
                  style={{ scrollbarColor: '#0A0C08 #F21B0D', scrollbarWidth: 'thin' }}
                >
                  {filteredPosts.map((post, idx) => {
                    const isActive = activePost?.id === post.id;
                    return (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onOpenPost(post)}
                        onMouseEnter={() => setActivePostId(post.id)}
                        onFocus={() => setActivePostId(post.id)}
                        className={`group shrink-0 w-[82px] sm:w-[98px] min-h-[540px] py-5 px-2 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                          isActive ? 'bg-[#0A0C08]/10' : 'hover:bg-[#0A0C08]/8'
                        }`}
                      >
                        <span className="font-mono-code text-[11px] font-bold tabular-nums">
                          {String(idx + 1).padStart(2, '0')}
                        </span>

                        <div
                          className="overflow-hidden max-h-[360px] py-2 select-none"
                          style={{ writingMode: 'vertical-rl' }}
                        >
                          <span
                            className="font-sans-ui font-black uppercase text-2xl sm:text-[34px] leading-none tracking-[-0.03em] block truncate"
                            style={
                              isActive
                                ? {
                                    color: 'transparent',
                                    WebkitTextStroke: '1.6px #0A0C08',
                                  }
                                : { color: '#0A0C08' }
                            }
                          >
                            {post.title}
                          </span>
                        </div>

                        <div className="flex-1 w-full flex flex-col items-center justify-end pt-2 min-h-[72px]">
                          <div className="w-[2px] flex-1 bg-[#0A0C08]" />
                          <svg
                            viewBox="0 0 18 14"
                            className="w-4 h-3.5 text-[#0A0C08] shrink-0 -mt-[1px]"
                            fill="none"
                            aria-hidden="true"
                          >
                            <path
                              d="M1.5 2 L9 12 L16.5 2"
                              stroke="currentColor"
                              strokeWidth="2.2"
                              strokeLinecap="square"
                            />
                          </svg>
                          <span className="font-mono-code text-[10px] font-bold tabular-nums pt-1 text-[#0A0C08]/80">
                            {post.year}
                          </span>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* BOTTOM INVERTED SWISS EXHIBITION STRIP */}
        <footer className="px-5 sm:px-10 py-4 bg-[#F21B0D] flex items-center justify-between gap-4 overflow-hidden select-none">
          <span className="font-sans-ui font-black uppercase text-[clamp(2rem,5.4vw,4.8rem)] leading-[0.84] tracking-[-0.045em] text-[#0A0C08] inline-block rotate-180">
            COMPLETE ARCHIVE · {posts.length}
          </span>
          <button
            type="button"
            onClick={onBackToStory}
            className="font-mono-code text-xs font-bold uppercase px-4 py-2 border-2 border-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            Return to Home
          </button>
        </footer>

        <div className="px-5 sm:px-10 py-5 bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
          <MockPoetExploreStrip compact />
        </div>
      </div>
    </motion.div>
  );
}
