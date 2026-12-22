import { ArrowLeft, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveFilter, BlogPost } from '../types/blog.ts';
import { matchesArchiveFilter } from '../lib/markdownPosts.ts';
import { PostInkSketchArtwork } from './PostInkSketchPopup.tsx';

const SHELF_FILTERS: { id: ArchiveFilter; label: string }[] = [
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

export function AllEssaysPosterSection({
  posts,
  onOpenPost,
  onOpenArchive,
}: {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
  onOpenArchive: (shelf?: ArchiveFilter) => void;
}) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [selectedShelf, setSelectedShelf] = useState<ArchiveFilter>('All');
  const [inlineQuery, setInlineQuery] = useState('');
  const [activePostId, setActivePostId] = useState<string>(posts[0]?.id || '');

  const filteredPosts = useMemo(() => {
    const q = inlineQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (!matchesArchiveFilter(post, selectedShelf)) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.filename.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedShelf, inlineQuery]);

  useEffect(() => {
    if (filteredPosts.length > 0 && !filteredPosts.some((p) => p.id === activePostId)) {
      setActivePostId(filteredPosts[0].id);
    }
  }, [filteredPosts, activePostId]);

  const activePost = useMemo(() => {
    return filteredPosts.find((p) => p.id === activePostId) || filteredPosts[0] || posts[0];
  }, [filteredPosts, activePostId, posts]);

  const panTrack = (dir: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    el.scrollBy({ left: dir * Math.max(320, el.clientWidth * 0.65), behavior: 'smooth' });
  };

  return (
    <section
      id="all-dispatches"
      className="w-full bg-[#F21B0D] text-[#0A0C08] border-b-2 border-[#0A0C08] overflow-hidden"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08]">
        {/* TOP FULL-WIDTH SWISS EXHIBITION BANNER */}
        <div className="px-5 sm:px-10 pt-8 pb-4 border-b-2 border-[#0A0C08]">
          <h2 className="font-sans-ui font-black uppercase text-[clamp(2.8rem,7.2vw,6.8rem)] leading-[0.82] tracking-[-0.045em] text-[#0A0C08]">
            ALL {posts.length} ESSAYS · 2022–2026
          </h2>
        </div>

        {/* FILTER, SEARCH & HORIZONTAL NAVIGATION STRIP */}
        <div className="px-5 sm:px-10 py-3.5 border-b-2 border-[#0A0C08] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs">
            {SHELF_FILTERS.map((shelf) => {
              const active = selectedShelf === shelf.id;
              const count = posts.filter((p) => matchesArchiveFilter(p, shelf.id)).length;
              return (
                <button
                  key={shelf.id}
                  type="button"
                  onClick={() => setSelectedShelf(shelf.id)}
                  className={`cursor-pointer pb-0.5 tabular-nums transition-all whitespace-nowrap shrink-0 uppercase ${
                    active
                      ? 'bg-[#0A0C08] text-[#F21B0D] px-2 py-0.5 font-bold'
                      : 'text-[#0A0C08] font-bold hover:underline underline-offset-4'
                  }`}
                >
                  {shelf.label} ({count})
                </button>
              );
            })}
          </div>

          <div className="flex flex-wrap items-center gap-3 w-full sm:w-auto">
            <div className="flex items-center gap-2 border-b-2 border-[#0A0C08] pb-1 flex-1 sm:w-64">
              <Search className="w-3.5 h-3.5 text-[#0A0C08] shrink-0" />
              <input
                type="search"
                value={inlineQuery}
                onChange={(e) => setInlineQuery(e.target.value)}
                placeholder="Filter essay titles..."
                aria-label="Filter essay titles"
                className="w-full bg-transparent text-xs font-mono-code font-bold text-[#0A0C08] placeholder:text-[#0A0C08]/60 focus:outline-none"
              />
              {inlineQuery && (
                <button
                  type="button"
                  onClick={() => setInlineQuery('')}
                  aria-label="Clear filter"
                  className="text-[#0A0C08] hover:opacity-70 cursor-pointer"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>

            <div className="flex items-center border-2 border-[#0A0C08]">
              <button
                type="button"
                onClick={() => panTrack(-1)}
                aria-label="Scroll essays left"
                className="p-2 hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              </button>
              <button
                type="button"
                onClick={() => panTrack(1)}
                aria-label="Scroll essays right"
                className="p-2 border-l-2 border-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer"
              >
                <ArrowRight className="w-4 h-4 stroke-[2.5]" />
              </button>
            </div>
          </div>
        </div>

        {/* POSTER SPLIT: LEFT MONOCHROME LIVE PREVIEW + ROTATED COLOPHON / RIGHT HORIZONTAL VERTICAL-SPINE TRACK */}
        <div className="grid grid-cols-1 lg:grid-cols-12 border-b-2 border-[#0A0C08]">
          {/* LEFT STAGE: Monochrome Ink Artwork Frame + Active Essay Summary + Vertical Exhibition Specs */}
          <div className="lg:col-span-5 p-5 sm:p-8 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] flex flex-col justify-between gap-6">
            {activePost && (
              <div className="space-y-4">
                <div className="bg-[#FFFFFF] border-2 border-[#0A0C08] p-3">
                  <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] font-bold pb-2 border-b border-[#0A0C08]/20 text-[#0A0C08]">
                    <span className="truncate">
                      {activePost.series
                        ? `SERIES · ${activePost.series.toUpperCase()}${activePost.episode ? ` · EP ${String(activePost.episode).padStart(2, '0')}` : ''}`
                        : activePost.shelf.toUpperCase()}
                    </span>
                    <span className="tabular-nums shrink-0">{activePost.date} · {activePost.readingTimeMinutes}M</span>
                  </div>
                  <div className="py-2">
                    <PostInkSketchArtwork post={activePost} />
                  </div>
                </div>

                <div className="space-y-3">
                  <h3 className="font-display italic font-black text-3xl sm:text-5xl leading-[0.94] tracking-tight text-[#0A0C08]">
                    {activePost.title}
                  </h3>
                  <p className="font-sans-ui font-bold text-sm sm:text-base text-[#0A0C08]/85 leading-snug line-clamp-3">
                    {activePost.excerpt}
                  </p>
                  <div className="flex flex-wrap items-center gap-3 pt-1">
                    <button
                      type="button"
                      onClick={() => onOpenPost(activePost)}
                      className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0C08] text-[#F21B0D] font-sans-ui text-xs font-black uppercase tracking-wider hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer"
                    >
                      <span>Open Essay</span>
                      <ArrowUpRight className="w-4 h-4 stroke-[2.5]" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onOpenArchive(selectedShelf)}
                      className="px-4 py-2.5 border-2 border-[#0A0C08] font-mono-code text-xs font-bold uppercase text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#F21B0D] transition-colors cursor-pointer"
                    >
                      Full Table ({filteredPosts.length})
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* Rotated Sideways Exhibition Metadata (Matches Bottom-Left Corner of Reference Poster) */}
            <div className="pt-4 border-t-2 border-[#0A0C08] flex items-end justify-between gap-4">
              <div
                className="font-sans-ui font-black text-xs sm:text-sm uppercase leading-[1.15] tracking-tight text-[#0A0C08] select-none"
                style={{ writingMode: 'vertical-rl', transform: 'rotate(180deg)' }}
              >
                <span className="block">CLUELESS MAN ARCHIVE</span>
                <span className="block">2022 — 2026</span>
                <span className="block">ENGLISH &amp; தமிழ்</span>
                <span className="block">{filteredPosts.length} DISPATCHES</span>
              </div>

              <div className="font-mono-code text-xs font-bold uppercase text-right space-y-1">
                <p>SCROLL HORIZONTALLY &rarr;</p>
                <p className="text-[#0A0C08]/75">HOVER TITLE TO INSPECT INK · CLICK TO READ</p>
              </div>
            </div>
          </div>

          {/* RIGHT STAGE: HORIZONTAL SCROLLING VERTICAL TITLE COLUMNS WITH ARROW SHAFTS */}
          <div className="lg:col-span-7 flex flex-col min-w-0">
            {filteredPosts.length === 0 ? (
              <div className="flex-1 min-h-[420px] flex flex-col items-center justify-center p-8 text-center space-y-4">
                <p className="font-display italic font-black text-4xl text-[#0A0C08]">
                  No essays matched your filter.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedShelf('All');
                    setInlineQuery('');
                  }}
                  className="px-4 py-2 bg-[#0A0C08] text-[#F21B0D] font-mono-code text-xs font-bold uppercase cursor-pointer"
                >
                  Show All {posts.length} Essays
                </button>
              </div>
            ) : (
              <div
                ref={trackRef}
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
                      className={`group shrink-0 w-[76px] sm:w-[94px] h-[520px] sm:h-[620px] py-5 px-2 flex flex-col items-center justify-between transition-colors cursor-pointer ${
                        isActive ? 'bg-[#0A0C08]/10' : 'hover:bg-[#0A0C08]/8'
                      }`}
                    >
                      {/* Index Tag */}
                      <span className="font-mono-code text-[11px] font-bold tabular-nums text-[#0A0C08]">
                        {String(idx + 1).padStart(2, '0')}
                      </span>

                      {/* Vertical Rotated Towering Title */}
                      <div
                        className="overflow-hidden max-h-[340px] sm:max-h-[410px] py-2 select-none"
                        style={{ writingMode: 'vertical-rl' }}
                      >
                        <span
                          className="font-sans-ui font-black uppercase text-2xl sm:text-[34px] leading-none tracking-[-0.03em] block truncate transition-all"
                          style={
                            isActive
                              ? {
                                  color: 'transparent',
                                  WebkitTextStroke: '1.6px #0A0C08',
                                }
                              : {
                                  color: '#0A0C08',
                                }
                          }
                        >
                          {post.title}
                        </span>
                      </div>

                      {/* Signature Long Vertical Shaft + Arrowhead (Matches Reference Poster Right Columns) */}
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
            )}
          </div>
        </div>

        {/* BOTTOM INVERTED MONUMENTAL DISPLAY STRIP (Matches Inverted L'ART MODERNE 2017) */}
        <div
          aria-hidden="true"
          className="px-5 sm:px-10 py-4 bg-[#F21B0D] select-none overflow-hidden flex items-center justify-between gap-6"
        >
          <span
            className="font-sans-ui font-black uppercase text-[clamp(2.4rem,6vw,5.4rem)] leading-[0.84] tracking-[-0.045em] text-[#0A0C08] inline-block rotate-180"
          >
            CLUELESS MAN ARCHIVE {posts.length}
          </span>
          <span className="hidden md:inline font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
            {filteredPosts.length} / {posts.length} TITLES IN VIEW
          </span>
        </div>
      </div>
    </section>
  );
}
