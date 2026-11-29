import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost, EssayShelf } from '../types/blog.ts';
import { type MirrorPrintMode, MirrorPrintStage, type SharedRisoMotion } from './MirrorPrintStage.tsx';
import { DispatchHorizonMotif, TransitSpectrumCanvas } from './StoryMotifs.tsx';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
  onOpenArchive: (shelf?: BlogPost['shelf'] | 'All') => void;
  onScrollToSection?: (id: string) => void;
}

interface SpotlightNote {
  id: string;
  label: string;
  quote: string;
  caption: string;
  targetPost?: BlogPost;
}

const SHELF_FILTERS: { id: EssayShelf | 'All'; label: string }[] = [
  { id: 'All', label: 'All' },
  { id: 'Life & Reflections', label: 'Life' },
  { id: 'Travel & Places', label: 'Travel' },
  { id: 'Code & Craft', label: 'Code' },
  { id: 'Tamil', label: 'Tamil' },
];

const PRINT_MODES: { id: MirrorPrintMode; label: string; inkColor: string }[] = [
  { id: 'observant', label: 'Observant', inkColor: '#0D4682' },
  { id: 'misprint', label: 'Misprint', inkColor: '#C93322' },
  { id: 'reverie', label: 'Reverie', inkColor: '#E3C124' },
  { id: 'boil', label: 'Ink Boil', inkColor: '#0D2444' },
];

function findPostByHints(posts: BlogPost[], hints: string[]): BlogPost | undefined {
  for (const hint of hints) {
    const lower = hint.toLowerCase();
    const match = posts.find(
      (p) => p.id.toLowerCase().includes(lower) || p.title.toLowerCase().includes(lower)
    );
    if (match) return match;
  }
  return undefined;
}

export function LandingPage({
  posts,
  onOpenPost,
  onOpenArchive,
  onScrollToSection,
}: LandingPageProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const sharedMotionRef = useRef<SharedRisoMotion>({
    blinkAmt: 0,
    lookX: 0,
    lookY: 0,
    elapsed: 0,
  });

  const [activeNote, setActiveNote] = useState(0);
  const [selectedShelf, setSelectedShelf] = useState<EssayShelf | 'All'>('All');
  const [inlineQuery, setInlineQuery] = useState('');
  const [printMode, setPrintMode] = useState<MirrorPrintMode>('observant');
  const [syncPulse, setSyncPulse] = useState(0);

  const triggerSync = () => setSyncPulse((n) => n + 1);

  const curated = useMemo(() => {
    const blackWhitePost = findPostByHints(posts, ['black-and-white']);
    const muharramPost = findPostByHints(posts, ['muharram-at-charminar']);
    const uglyPost = findPostByHints(posts, ['but-ugly']);
    const needlePost = findPostByHints(posts, ['girl-with-the-needle']);

    const featureDispatches: {
      post: BlogPost;
      variant: 'cinema' | 'city' | 'monsoon' | 'code';
      tag: string;
    }[] = [
      {
        post: findPostByHints(posts, ['great-freedom']) || posts[0],
        variant: 'cinema' as const,
        tag: 'Cinema Critique',
      },
      {
        post: muharramPost || posts[1],
        variant: 'city' as const,
        tag: 'Old City Dusk',
      },
      {
        post: uglyPost || posts[2],
        variant: 'monsoon' as const,
        tag: 'Nocturne Prose',
      },
      {
        post: findPostByHints(posts, ['automating-with-git-hooks']) || posts[3],
        variant: 'code' as const,
        tag: 'Shell & Git Craft',
      },
    ].filter(
      (item): item is { post: BlogPost; variant: 'cinema' | 'city' | 'monsoon' | 'code'; tag: string } =>
        Boolean(item.post)
    );

    return { blackWhitePost, muharramPost, uglyPost, needlePost, featureDispatches };
  }, [posts]);

  const spotlights: SpotlightNote[] = useMemo(
    () => [
      {
        id: 'black-white',
        label: 'Black & White',
        quote:
          'Nothing can be created or destroyed; it has been in transit for millions of years. For the white is powerless without the black.',
        caption: 'Notes on contrast, quiet patience, and how HTML and CSS keep their plain backing across decades.',
        targetPost: curated.blackWhitePost || posts[0],
      },
      {
        id: 'charminar',
        label: 'Charminar Memory',
        quote:
          'It didn’t feel like pain. It felt like memory refusing to be forgotten—stand for what is right, even if you must stand alone.',
        caption: 'Walking stone alleys at dusk as Muharram processions turn quiet streets into living metaphor.',
        targetPost: curated.muharramPost || posts[1],
      },
      {
        id: 'monsoon-moths',
        label: 'Monsoon Moths',
        quote:
          'Thousands get high on the white light and dance in the rain until sunrise—only once a year can you witness such an orchestra.',
        caption: 'Rain clouds, spilled coconut oil, Dostoevsky, and watching swarms gather beneath a dim porch bulb.',
        targetPost: curated.uglyPost || posts[2],
      },
      {
        id: 'needle-film',
        label: 'The Girl with the Needle',
        quote:
          'The world is a horrible place. But we need to believe it is not so.',
        caption: 'High-contrast silver frames, post-war ghosts, and why sparse sound design cuts deeper than dialogue.',
        targetPost: curated.needlePost || posts[3],
      },
    ],
    [curated, posts]
  );

  const currentSpotlight = spotlights[activeNote] || spotlights[0];

  const filteredPosts = useMemo(() => {
    const q = inlineQuery.trim().toLowerCase();
    return posts.filter((post) => {
      if (selectedShelf !== 'All' && post.shelf !== selectedShelf) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.filename.toLowerCase().includes(q)
      );
    });
  }, [posts, selectedShelf, inlineQuery]);

  const postsByYear = useMemo(() => {
    const map = new Map<number, BlogPost[]>();
    for (const post of filteredPosts) {
      const list = map.get(post.year) || [];
      list.push(post);
      map.set(post.year, list);
    }
    return Array.from(map.entries()).sort((a, b) => b[0] - a[0]);
  }, [filteredPosts]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const ctx = gsap.context(() => {
      gsap.from('.hero-rise', {
        y: 18,
        opacity: 0,
        duration: 0.72,
        stagger: 0.06,
        ease: 'power3.out',
      });

      gsap.fromTo(
        '.marquee-track',
        { xPercent: -4 },
        {
          xPercent: 4,
          ease: 'none',
          scrollTrigger: {
            trigger: '.marquee-band',
            start: 'top bottom',
            end: 'bottom top',
            scrub: 1,
          },
        }
      );
    }, containerRef);

    const timer = window.setTimeout(() => ScrollTrigger.refresh(), 250);
    return () => {
      window.clearTimeout(timer);
      ctx.revert();
    };
  }, []);

  const scrollTo = (id: string) => {
    if (onScrollToSection) {
      onScrollToSection(id);
    } else {
      document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <div ref={containerRef} className="relative z-10 w-full bg-[#F7F3EB] text-[#0D2444]">
      {/* HERO FOLIO: ASYMMETRIC PRINTMAKER'S SPREAD */}
      <section className="relative pt-24 pb-12 sm:pb-16 px-6 sm:px-10 max-w-[1440px] mx-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
          {/* Left Column: Gallery Typography & Printmaker's Ink Registration Bar */}
          <div className="lg:col-span-5 flex flex-col justify-between gap-10 py-2">
            <div className="space-y-6">
              <div className="hero-rise flex items-center justify-between font-mono-code text-xs text-[#0D4682] border-b border-[#0D2444]/15 pb-3">
                <span>Monograph Edition · Vol. IV</span>
                <span className="tabular-nums">{posts.length} Essays · 2022–2026</span>
              </div>

              <h1 className="text-balance-head">
                <span className="hero-rise block font-sans-ui font-extrabold text-[clamp(3.2rem,6.4vw,5.6rem)] leading-[0.86] tracking-[-0.045em] text-[#0D2444]">
                  IN TRANSIT
                </span>
                <span className="hero-rise block font-display italic text-[clamp(1.75rem,3vw,2.75rem)] leading-[1.08] text-[#C93322] mt-3">
                  Essays on Cinema, Monsoon &amp; Memory
                </span>
              </h1>

              <p className="hero-rise font-sans-ui text-base sm:text-lg text-[#0D2444]/78 leading-relaxed max-w-lg">
                Midnight film reviews, rain-soaked street journals, Tamil reflections, and hand-built tools—paired with a living risograph print stage.
              </p>

              <div className="hero-rise pt-2 flex flex-wrap items-center gap-6">
                <button
                  type="button"
                  onClick={() => scrollTo('featured-spotlight')}
                  className="inline-flex items-center gap-2.5 px-5 py-2.5 bg-[#C93322] text-[#F7F3EB] font-mono-code text-xs font-bold tracking-wide hover:bg-[#0D2444] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Read Spotlight</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>

                <button
                  type="button"
                  onClick={() => scrollTo('all-dispatches')}
                  className="editorial-link gap-2 font-mono-code text-xs text-[#0D4682] hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
                >
                  <span>Explore Complete Index ({posts.length})</span>
                  <ArrowDown className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>

            {/* Printmaker's Ink Registration Control + Unboxed Folio Index */}
            <div className="hero-rise space-y-6">
              <div className="p-4 bg-[#EFECE3] border border-[#0D2444]/14 space-y-3">
                <div className="flex items-center justify-between font-mono-code text-xs text-[#0D2444]">
                  <span className="font-bold">Print Plate State</span>
                  <span className="text-[#0D2444]/60">Synced across page</span>
                </div>

                <div
                  role="group"
                  aria-label="Print Plate State"
                  className="grid grid-cols-2 sm:grid-cols-4 gap-1.5"
                >
                  {PRINT_MODES.map((item) => {
                    const active = printMode === item.id;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => {
                          setPrintMode(item.id);
                          triggerSync();
                        }}
                        className={`flex items-center justify-center gap-2 px-2.5 py-2 font-mono-code text-xs transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          active
                            ? 'bg-[#0D2444] text-[#F7F3EB] font-bold'
                            : 'bg-[#F7F3EB] text-[#0D2444]/75 hover:text-[#C93322] border border-[#0D2444]/10'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-2 h-2 rounded-full shrink-0"
                          style={{ backgroundColor: item.inkColor }}
                        />
                        <span>{item.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-x-6 gap-y-2 font-mono-code text-xs text-[#0D2444]/65 border-t border-[#0D2444]/12 pt-4 tabular-nums">
                <span>4 Curated Shelves</span>
                <span aria-hidden="true">·</span>
                <span>English &amp; தமிழ்</span>
                <span aria-hidden="true">·</span>
                <span>2022–2026 Archive</span>
              </div>
            </div>
          </div>

          {/* Right Column: Gallery-Matted Living Hand-Drawn Risograph Artwork */}
          <div className="lg:col-span-7 flex flex-col gap-3">
            <div className="flex-1 p-2.5 sm:p-3 bg-[#E7E3D9] border border-[#0D2444]/15 shadow-sm flex">
              <MirrorPrintStage
                mode={printMode}
                syncPulse={syncPulse}
                sharedMotionRef={sharedMotionRef}
                onPulse={triggerSync}
                className="lg:h-full"
              />
            </div>
            <div className="flex items-center justify-between font-mono-code text-[11px] text-[#0D2444]/65 px-1">
              <span>Plate IV — Self-Inspection in Cobalt, Cadmium &amp; Cinnabar</span>
              <span>Move pointer or tap plate</span>
            </div>
          </div>
        </div>
      </section>

      {/* REFINED EDITORIAL FOLIO RIBBON */}
      <div
        aria-hidden="true"
        className="marquee-band py-3.5 border-y border-[#0D2444]/14 overflow-hidden bg-[#EFECE3] text-[#0D2444] select-none"
      >
        <div className="marquee-track whitespace-nowrap font-mono-code text-xs tracking-[0.22em]">
          01 · Silver-Screen Criticism &nbsp;◆&nbsp; 02 · Charminar &amp; Old Cities &nbsp;◆&nbsp; 03 · Monsoon Nocturnes &nbsp;◆&nbsp; 04 · Shell &amp; Git Tooling &nbsp;◆&nbsp; 05 · Tamil Sketches &nbsp;◆&nbsp; 01 · Silver-Screen Criticism
        </div>
      </div>

      {/* SPREAD 01: DEEP PRUSSIAN MIDNIGHT GALLERY — SPOTLIGHT EXCERPTS */}
      <section
        id="featured-spotlight"
        className="w-full bg-[#0C192C] text-[#F7F3EB] py-16 sm:py-24 px-6 sm:px-10"
      >
        <div className="max-w-[1440px] mx-auto grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7">
            <div className="flex items-center gap-3 font-mono-code text-xs tracking-[0.18em] text-[#E3C124]">
              <span>01. Spotlight Excerpts</span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-[#F7F3EB]/16 pb-3 font-mono-code text-xs">
              {spotlights.map((item, idx) => {
                const active = activeNote === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveNote(idx);
                      triggerSync();
                    }}
                    className={`cursor-pointer pb-1 transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'text-[#E3C124] border-b-2 border-[#E3C124] font-bold'
                        : 'text-[#F7F3EB]/60 hover:text-[#9AB5D6]'
                    }`}
                  >
                    0{idx + 1}. {item.label}
                  </button>
                );
              })}
            </div>

            <div className="min-h-[195px]">
              <AnimatePresence mode="wait">
                <motion.div
                  key={currentSpotlight.id}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -8 }}
                  transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
                  className="space-y-5"
                >
                  <blockquote className="font-display italic text-3xl sm:text-5xl leading-[1.08] text-[#F7F3EB]">
                    &ldquo;{currentSpotlight.quote}&rdquo;
                  </blockquote>
                  <p className="font-sans-ui text-base sm:text-lg text-[#9AB5D6] max-w-xl leading-relaxed">
                    {currentSpotlight.caption}
                  </p>
                  {currentSpotlight.targetPost && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(currentSpotlight.targetPost!)}
                      className="editorial-link gap-2 font-mono-code text-xs text-[#E3C124] hover:text-[#F7F3EB] cursor-pointer pt-1"
                    >
                      <span>Open &ldquo;{currentSpotlight.targetPost.title}&rdquo;</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </button>
                  )}
                </motion.div>
              </AnimatePresence>
            </div>
          </div>

          <div className="lg:col-span-5">
            <div className="p-2.5 bg-[#E7E3D9] border border-[#F7F3EB]/15">
              <div className="relative h-[280px] sm:h-[360px] w-full bg-[#ECE9E0] overflow-hidden">
                <TransitSpectrumCanvas
                  activeIndex={activeNote}
                  printMode={printMode}
                  syncPulse={syncPulse}
                  sharedMotionRef={sharedMotionRef}
                  onPulse={triggerSync}
                />
                <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono-code text-[11px] text-[#0D2444]/80">
                  <span>Etching · {currentSpotlight.label}</span>
                  <span>Synced · {PRINT_MODES.find((m) => m.id === printMode)?.label}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPREAD 02: FOUR PERSPECTIVES ON ALABASTER PAPER */}
      <section
        id="four-perspectives"
        className="py-16 sm:py-24 px-6 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <span className="font-mono-code text-xs tracking-[0.18em] text-[#C93322]">
              02. Curated Reading
            </span>
            <h2 className="font-sans-ui font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0D2444]">
              Four Perspectives
            </h2>
          </div>
          <button
            type="button"
            onClick={() => scrollTo('all-dispatches')}
            className="editorial-link gap-2 font-mono-code text-xs text-[#0D2444]/80 hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
          >
            <span>Jump to Complete Index ({posts.length})</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {curated.featureDispatches.map((item, idx) => (
            <button
              key={item.post.id}
              type="button"
              onClick={() => onOpenPost(item.post)}
              className="group text-left p-5 bg-[#EFECE3] border border-[#0D2444]/15 hover:border-[#C93322] transition-colors duration-200 flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono-code text-xs text-[#0D4682]">
                  <span>0{idx + 1} · {item.tag}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#C93322] opacity-70 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>

                <div className="p-2 bg-[#F7F3EB] border border-[#0D2444]/10">
                  <DispatchHorizonMotif
                    variant={item.variant}
                    printMode={printMode}
                    syncPulse={syncPulse}
                  />
                </div>

                <h3 className="font-display italic text-2xl sm:text-3xl leading-[1.08] text-[#0D2444] group-hover:text-[#C93322] transition-colors">
                  {item.post.title}
                </h3>

                <p className="font-sans-ui text-sm text-[#0D2444]/72 line-clamp-3 leading-relaxed">
                  {item.post.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-[#0D2444]/12 flex items-center justify-between font-mono-code text-xs text-[#0D2444]/65 tabular-nums">
                <span>{item.post.displayDate}</span>
                <span>{item.post.readingTimeMinutes} min read</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* COMPLETE INDEX: ALL POSTS GROUPED BY YEAR */}
      <section
        id="all-dispatches"
        className="py-16 sm:py-24 px-6 sm:px-10 max-w-[1440px] mx-auto border-t border-[#0D2444]/15"
      >
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#0D2444]/15 pb-8">
            <div className="lg:col-span-6 space-y-2">
              <span className="font-mono-code text-xs tracking-[0.18em] text-[#C93322]">
                03. Complete Index
              </span>
              <h2 className="font-sans-ui font-extrabold text-3xl sm:text-5xl tracking-tight text-[#0D2444]">
                All {posts.length} Essays
              </h2>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#0D2444]/25 pb-2">
                <Search className="w-4 h-4 text-[#0D4682] shrink-0" />
                <input
                  type="search"
                  value={inlineQuery}
                  onChange={(e) => setInlineQuery(e.target.value)}
                  placeholder="Search essays by film, city, Tamil script, or code..."
                  aria-label="Filter essays"
                  className="w-full bg-transparent text-sm text-[#0D2444] placeholder:text-[#0D2444]/45 focus:outline-none"
                />
                {inlineQuery && (
                  <button
                    type="button"
                    onClick={() => setInlineQuery('')}
                    aria-label="Clear filter"
                    className="text-[#0D2444]/60 hover:text-[#C93322] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs">
                {SHELF_FILTERS.map((shelf) => {
                  const active = selectedShelf === shelf.id;
                  const count =
                    shelf.id === 'All'
                      ? posts.length
                      : posts.filter((p) => p.shelf === shelf.id).length;
                  return (
                    <button
                      key={shelf.id}
                      type="button"
                      onClick={() => setSelectedShelf(shelf.id)}
                      className={`cursor-pointer pb-0.5 tabular-nums transition-colors whitespace-nowrap shrink-0 ${
                        active
                          ? 'text-[#C93322] border-b-2 border-[#C93322] font-bold'
                          : 'text-[#0D2444]/65 hover:text-[#0D4682]'
                      }`}
                    >
                      {shelf.label} ({count})
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {postsByYear.length === 0 ? (
            <div className="py-16 text-center space-y-4">
              <p className="font-display italic text-3xl text-[#0D2444]/75">
                No essays matched your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedShelf('All');
                  setInlineQuery('');
                }}
                className="editorial-link font-mono-code text-xs text-[#C93322] cursor-pointer"
              >
                Show All {posts.length} Essays
              </button>
            </div>
          ) : (
            <div className="space-y-14">
              {postsByYear.map(([year, yearPosts]) => (
                <div key={year} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-3 lg:sticky lg:top-24 space-y-1 pb-2 lg:pb-0">
                    <div className="font-display italic text-5xl sm:text-6xl text-[#C93322] tabular-nums leading-none">
                      {year}
                    </div>
                    <div className="font-mono-code text-xs text-[#0D4682] tabular-nums">
                      {yearPosts.length} {yearPosts.length === 1 ? 'Essay' : 'Essays'}
                    </div>
                  </div>

                  <div className="lg:col-span-9 border-t border-[#0D2444]/15">
                    {yearPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="group w-full text-left py-4 sm:py-5 border-b border-[#0D2444]/12 grid grid-cols-12 gap-4 items-baseline hover:bg-[#EFECE3] hover:px-3 transition-all duration-200 cursor-pointer"
                      >
                        <div className="col-span-12 sm:col-span-7 space-y-1 min-w-0">
                          <h3 className="font-sans-ui font-semibold text-lg sm:text-xl tracking-tight text-[#0D2444] group-hover:text-[#C93322] transition-colors">
                            {post.title}
                          </h3>
                          <p className="font-sans-ui text-sm text-[#0D2444]/65 line-clamp-1">
                            {post.excerpt}
                          </p>
                        </div>

                        <span className="hidden sm:block sm:col-span-2 font-mono-code text-xs text-[#0D4682] truncate">
                          {post.shelf.split(' ')[0]}
                        </span>

                        <span className="col-span-8 sm:col-span-2 font-mono-code text-xs text-[#0D2444]/60 tabular-nums">
                          {post.date}
                        </span>

                        <span className="col-span-4 sm:col-span-1 flex justify-end items-center gap-1.5 font-mono-code text-xs text-[#0D2444]/60 tabular-nums">
                          <span>{post.readingTimeMinutes}m</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#C93322] opacity-60 group-hover:opacity-100 transition-opacity" />
                        </span>
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* CLEAN COLOPHON FOOTER */}
      <footer className="py-12 sm:py-16 px-6 sm:px-10 max-w-[1440px] mx-auto border-t border-[#0D2444]/15 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="font-mono-code text-xs text-[#0D4682]">
            IN TRANSIT · Essays on Cinema, Monsoon &amp; Memory
          </p>
          <p className="font-display italic text-lg text-[#0D2444]/80">
            {posts.length} markdown essays collected from 2022 to 2026.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenArchive('All')}
          className="editorial-link gap-2 font-mono-code text-xs text-[#C93322] hover:text-[#0D2444] cursor-pointer"
        >
          <span>Open Full-Screen Archive Ledger</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </footer>
    </div>
  );
}
