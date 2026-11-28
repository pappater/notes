import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, ArrowUpRight, Eye, EyeOff, Search, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost, EssayShelf } from '../types/blog.ts';
import { DispatchHorizonMotif, TransitSpectrumCanvas } from './StoryMotifs.tsx';
import { WebGLParticleWave } from './WebGLParticleWave.tsx';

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
  const [activeNote, setActiveNote] = useState(0);
  const [selectedShelf, setSelectedShelf] = useState<EssayShelf | 'All'>('All');
  const [inlineQuery, setInlineQuery] = useState('');
  const [observeScene, setObserveScene] = useState(false);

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
        y: 26,
        duration: 0.9,
        stagger: 0.08,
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
    <div ref={containerRef} className="relative z-10 w-full bg-[#06070B] text-[#F5F2EB]">
      {/* HERO STAGE: SYMMETRICAL 3D KINETIC CRYSTALLINE SCULPTURE */}
      <section className="relative w-full min-h-[95dvh] flex flex-col justify-between overflow-hidden">
        <WebGLParticleWave />

        <div className="relative z-10 flex-1 flex flex-col justify-between pt-24 pb-10 px-5 sm:px-10 max-w-[1440px] w-full mx-auto">
          <div
            className={`hero-rise flex items-center justify-between font-mono-code text-[11px] uppercase tracking-[0.26em] text-[#9DB4D0]/85 transition-opacity duration-300 ${
              observeScene ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <span>Monograph Series · Vol. IV</span>
            <span className="tabular-nums">{posts.length} Field Notes</span>
          </div>

          <div
            className={`my-auto py-10 text-center space-y-6 transition-all duration-300 ${
              observeScene ? 'opacity-0 scale-[0.98] pointer-events-none' : 'opacity-100 scale-100'
            }`}
            style={{
              background:
                'radial-gradient(ellipse at center, rgba(6, 7, 11, 0.62) 0%, rgba(6, 7, 11, 0.2) 52%, rgba(6, 7, 11, 0) 76%)',
            }}
          >
            <h1 className="leading-[0.86] select-none">
              <span className="hero-rise block font-mono-code text-xs sm:text-sm uppercase tracking-[0.38em] text-[#FF4D2E] mb-4">
                Cinema · Monsoon · Late Hours
              </span>
              <span className="hero-rise block font-sans-ui font-extrabold text-[clamp(3.2rem,9.5vw,9.2rem)] tracking-[-0.045em] uppercase text-[#F5F2EB]">
                IN TRANSIT
              </span>
              <span className="hero-rise block font-display italic text-[clamp(2.2rem,5.4vw,4.8rem)] leading-[0.95] text-[#9DB4D0] mt-2">
                Essays on Cinema, Monsoon &amp; Memory
              </span>
            </h1>

            <p className="hero-rise max-w-xl mx-auto font-sans-ui text-base sm:text-lg text-[#F5F2EB]/85 leading-relaxed pt-2">
              Midnight film reviews, rain-soaked street journals, Tamil observations, and hand-built tools collected between 2022 and 2026.
            </p>

            <div className="hero-rise pt-4 flex flex-wrap items-center justify-center gap-8 font-mono-code text-xs uppercase tracking-widest">
              <button
                type="button"
                onClick={() => scrollTo('featured-spotlight')}
                className="editorial-link gap-2 text-[#FF4D2E] cursor-pointer"
              >
                <span>Enter Dispatches</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>

              <button
                type="button"
                onClick={() => scrollTo('all-dispatches')}
                className="editorial-link gap-2 text-[#F5F2EB]/90 hover:text-[#9DB4D0] cursor-pointer"
              >
                <span>Browse All {posts.length}</span>
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="hero-rise flex flex-wrap items-center justify-between gap-4 pt-4 border-t border-[#F5F2EB]/12 font-mono-code text-[11px] uppercase tracking-[0.22em] text-[#9DB4D0]/75">
            <span>Move Cursor to Sculpt Wings · Click to Pulse Shockwave</span>
            <button
              type="button"
              onClick={() => setObserveScene((prev) => !prev)}
              className="inline-flex items-center gap-2 text-[#F5F2EB]/85 hover:text-[#FF4D2E] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              {observeScene ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
              <span>{observeScene ? 'Restore Title' : 'Observe Scene'}</span>
            </button>
          </div>
        </div>
      </section>

      {/* KINETIC SECTION RIBBON */}
      <div
        aria-hidden="true"
        className="marquee-band py-5 border-y border-[#F5F2EB]/12 overflow-hidden bg-[#0A0C12] select-none"
      >
        <div className="marquee-track whitespace-nowrap font-mono-code text-xs uppercase tracking-[0.28em] text-[#9DB4D0]/85">
          01 / Silver-Screen Criticism &nbsp;—&nbsp; 02 / Charminar &amp; Old Cities &nbsp;—&nbsp; 03 / Monsoon Nocturnes &nbsp;—&nbsp; 04 / Shell &amp; Git Tooling &nbsp;—&nbsp; 05 / Tamil Sketches &nbsp;—&nbsp; 01 / Silver-Screen Criticism
        </div>
      </div>

      {/* SPREAD A: SPOTLIGHT PASSAGES + INTERACTIVE WAVE SPECTRUM */}
      <section
        id="featured-spotlight"
        className="py-16 sm:py-24 px-5 sm:px-10 max-w-[1440px] mx-auto"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
          <div className="lg:col-span-7 space-y-7">
            <div className="flex items-center gap-3 font-mono-code text-[11px] uppercase tracking-[0.24em] text-[#FF4D2E]">
              <span>01</span>
              <span className="h-px w-8 bg-[#FF4D2E]/55" />
              <span>Spotlight Excerpts</span>
            </div>

            <div className="flex flex-wrap gap-x-6 gap-y-2 border-b border-[#F5F2EB]/15 pb-3 font-mono-code text-xs uppercase tracking-widest">
              {spotlights.map((item, idx) => {
                const active = activeNote === idx;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => setActiveNote(idx)}
                    className={`cursor-pointer pb-1 transition-colors ${
                      active
                        ? 'text-[#FF4D2E] border-b border-[#FF4D2E]'
                        : 'text-[#F5F2EB]/55 hover:text-[#9DB4D0]'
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
                  <blockquote className="font-display italic text-3xl sm:text-5xl leading-[1.08] text-[#F5F2EB]">
                    &ldquo;{currentSpotlight.quote}&rdquo;
                  </blockquote>
                  <p className="font-sans-ui text-base sm:text-lg text-[#9DB4D0]/90 max-w-xl leading-relaxed">
                    {currentSpotlight.caption}
                  </p>
                  {currentSpotlight.targetPost && (
                    <button
                      type="button"
                      onClick={() => onOpenPost(currentSpotlight.targetPost!)}
                      className="editorial-link gap-2 font-mono-code text-xs uppercase tracking-widest text-[#FF4D2E] cursor-pointer pt-1"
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
            <div className="relative h-[260px] sm:h-[340px] w-full bg-[#0A0C12] border border-[#F5F2EB]/12 overflow-hidden">
              <TransitSpectrumCanvas activeIndex={activeNote} />
              <div className="pointer-events-none absolute inset-x-4 bottom-3 flex items-center justify-between font-mono-code text-[10px] uppercase tracking-[0.2em] text-[#9DB4D0]/65">
                <span>Waveform · {currentSpotlight.label}</span>
                <span>Interactive Field</span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* SPREAD B: FOUR PERSPECTIVES */}
      <section className="py-14 sm:py-20 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[#F5F2EB]/12">
        <div className="flex flex-wrap items-end justify-between gap-4 mb-10">
          <div className="space-y-2">
            <span className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-[#9DB4D0]">
              02 · Curated Reading
            </span>
            <h2 className="font-sans-ui font-extrabold text-3xl sm:text-5xl tracking-tight text-[#F5F2EB]">
              Four Perspectives
            </h2>
          </div>
          <button
            type="button"
            onClick={() => scrollTo('all-dispatches')}
            className="editorial-link gap-2 font-mono-code text-xs uppercase tracking-widest text-[#F5F2EB]/75 hover:text-[#FF4D2E] cursor-pointer"
          >
            <span>Jump to Complete Index ({posts.length})</span>
            <ArrowDown className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          {curated.featureDispatches.map((item, idx) => (
            <button
              key={item.post.id}
              type="button"
              onClick={() => onOpenPost(item.post)}
              className="group text-left p-6 bg-[#0B0D14] border border-[#F5F2EB]/12 hover:border-[#FF4D2E]/65 transition-all duration-300 flex flex-col justify-between gap-6 cursor-pointer"
            >
              <div className="space-y-4">
                <div className="flex items-center justify-between font-mono-code text-[11px] uppercase tracking-wider text-[#9DB4D0]">
                  <span>0{idx + 1} · {item.tag}</span>
                  <ArrowUpRight className="w-4 h-4 text-[#FF4D2E] opacity-55 group-hover:opacity-100 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all" />
                </div>

                <DispatchHorizonMotif
                  variant={item.variant}
                  className="text-[#F5F2EB]/65 group-hover:text-[#9DB4D0] transition-colors"
                />

                <h3 className="font-display italic text-2xl sm:text-3xl leading-[1.08] text-[#F5F2EB] group-hover:text-[#FF4D2E] transition-colors">
                  {item.post.title}
                </h3>

                <p className="font-sans-ui text-sm text-[#F5F2EB]/68 line-clamp-3 leading-relaxed">
                  {item.post.excerpt}
                </p>
              </div>

              <div className="pt-4 border-t border-[#F5F2EB]/10 flex items-center justify-between font-mono-code text-[11px] text-[#9DB4D0]/75 tabular-nums">
                <span>{item.post.displayDate}</span>
                <span>{item.post.readingTimeMinutes} min read</span>
              </div>
            </button>
          ))}
        </div>
      </section>

      {/* COMPLETE INDEX: ALL 66 POSTS DIRECTLY RENDERED & GROUPED BY YEAR */}
      <section
        id="all-dispatches"
        className="py-16 sm:py-24 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[#F5F2EB]/12"
      >
        <div className="space-y-10">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-end border-b border-[#F5F2EB]/15 pb-8">
            <div className="lg:col-span-6 space-y-2">
              <span className="font-mono-code text-[11px] uppercase tracking-[0.24em] text-[#FF4D2E]">
                03 · Complete Index
              </span>
              <h2 className="font-sans-ui font-extrabold text-3xl sm:text-5xl tracking-tight text-[#F5F2EB]">
                All {posts.length} Essays
              </h2>
            </div>

            <div className="lg:col-span-6 space-y-4">
              <div className="flex items-center gap-2 border-b border-[#F5F2EB]/25 pb-2">
                <Search className="w-4 h-4 text-[#9DB4D0] shrink-0" />
                <input
                  type="search"
                  value={inlineQuery}
                  onChange={(e) => setInlineQuery(e.target.value)}
                  placeholder="Search essays by film, city, Tamil script, or code..."
                  aria-label="Filter essays"
                  className="w-full bg-transparent text-sm text-[#F5F2EB] placeholder:text-[#F5F2EB]/40 focus:outline-none"
                />
                {inlineQuery && (
                  <button
                    type="button"
                    onClick={() => setInlineQuery('')}
                    aria-label="Clear filter"
                    className="text-[#F5F2EB]/55 hover:text-[#F5F2EB] cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-x-5 gap-y-2 font-mono-code text-xs uppercase tracking-widest">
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
                      className={`cursor-pointer pb-0.5 tabular-nums transition-colors ${
                        active
                          ? 'text-[#FF4D2E] border-b border-[#FF4D2E] font-medium'
                          : 'text-[#F5F2EB]/55 hover:text-[#9DB4D0]'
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
              <p className="font-display italic text-3xl text-[#F5F2EB]/75">
                No essays matched your filter.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSelectedShelf('All');
                  setInlineQuery('');
                }}
                className="editorial-link font-mono-code text-xs uppercase tracking-widest text-[#FF4D2E] cursor-pointer"
              >
                Show All {posts.length} Essays
              </button>
            </div>
          ) : (
            <div className="space-y-14">
              {postsByYear.map(([year, yearPosts]) => (
                <div key={year} className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                  <div className="lg:col-span-3 lg:sticky lg:top-20 space-y-1 pb-2 lg:pb-0">
                    <div className="font-display italic text-5xl sm:text-6xl text-[#FF4D2E] tabular-nums leading-none">
                      {year}
                    </div>
                    <div className="font-mono-code text-[11px] uppercase tracking-[0.2em] text-[#9DB4D0]/75 tabular-nums">
                      {yearPosts.length} {yearPosts.length === 1 ? 'Essay' : 'Essays'}
                    </div>
                  </div>

                  <div className="lg:col-span-9 border-t border-[#F5F2EB]/15">
                    {yearPosts.map((post) => (
                      <button
                        key={post.id}
                        type="button"
                        onClick={() => onOpenPost(post)}
                        className="group w-full text-left py-4 sm:py-5 border-b border-[#F5F2EB]/12 grid grid-cols-12 gap-4 items-baseline hover:bg-[#0B0D14] hover:px-3 transition-all duration-200 cursor-pointer"
                      >
                        <div className="col-span-12 sm:col-span-7 space-y-1 min-w-0">
                          <h3 className="font-sans-ui font-semibold text-lg sm:text-xl tracking-tight text-[#F5F2EB] group-hover:text-[#FF4D2E] transition-colors">
                            {post.title}
                          </h3>
                          <p className="font-sans-ui text-sm text-[#F5F2EB]/60 line-clamp-1">
                            {post.excerpt}
                          </p>
                        </div>

                        <span className="hidden sm:block sm:col-span-2 font-mono-code text-[11px] uppercase tracking-wider text-[#9DB4D0]/85 truncate">
                          {post.shelf.split(' ')[0]}
                        </span>

                        <span className="col-span-8 sm:col-span-2 font-mono-code text-[11px] text-[#F5F2EB]/55 tabular-nums">
                          {post.date}
                        </span>

                        <span className="col-span-4 sm:col-span-1 flex justify-end items-center gap-1.5 font-mono-code text-[11px] text-[#F5F2EB]/55 tabular-nums">
                          <span>{post.readingTimeMinutes}m</span>
                          <ArrowUpRight className="w-3.5 h-3.5 text-[#FF4D2E] opacity-45 group-hover:opacity-100 transition-opacity" />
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

      {/* CLEAN FOOTER -> DEDICATED ARCHIVE LEDGER */}
      <footer className="py-12 sm:py-16 px-5 sm:px-10 max-w-[1440px] mx-auto border-t border-[#F5F2EB]/15 flex flex-wrap items-center justify-between gap-6">
        <div className="space-y-1">
          <p className="font-mono-code text-xs uppercase tracking-[0.24em] text-[#9DB4D0]/75">
            IN TRANSIT · Essays on Cinema, Monsoon &amp; Memory
          </p>
          <p className="font-display italic text-lg text-[#F5F2EB]/80">
            {posts.length} markdown essays collected from 2022 to 2026.
          </p>
        </div>

        <button
          type="button"
          onClick={() => onOpenArchive('All')}
          className="editorial-link gap-2 font-mono-code text-xs uppercase tracking-widest text-[#FF4D2E] cursor-pointer"
        >
          <span>Open Full-Screen Archive Ledger</span>
          <ArrowRight className="w-3.5 h-3.5" />
        </button>
      </footer>
    </div>
  );
}
