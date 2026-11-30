import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Link2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { BlogPost } from '../types/blog.ts';
import { AllEssaysPosterSection } from './AllEssaysPosterSection.tsx';
import { MirrorPrintStage, type SharedRisoMotion } from './MirrorPrintStage.tsx';
import { PerspectivesPosterSection } from './PerspectivesPosterSection.tsx';
import { SketchbookSpreadSection } from './SketchbookSpreadSection.tsx';
import { type SpotlightPosterItem, SpotlightPosterSection } from './SpotlightPosterSection.tsx';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
  onOpenArchive: (shelf?: BlogPost['shelf'] | 'All') => void;
  onOpenShortener?: () => void;
  onScrollToSection?: (id: string) => void;
}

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
  onOpenShortener,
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

  const spotlights: SpotlightPosterItem[] = useMemo(
    () => [
      {
        id: 'black-white',
        label: 'Black & White',
        quote:
          'Nothing can be created or destroyed; it has been in transit for millions of years. For the white is powerless without the black.',
        caption: 'Notes on contrast, quiet patience, and how HTML and CSS keep their plain backing across decades.',
        stackedWords: ['Contrast', 'Memory', 'Transit'],
        footerScript: 'வெள்ளையும் கருப்பும் — IN TRANSIT',
        targetPost: curated.blackWhitePost || posts[0],
      },
      {
        id: 'charminar',
        label: 'Charminar Memory',
        quote:
          'It didn’t feel like pain. It felt like memory refusing to be forgotten—stand for what is right, even if you must stand alone.',
        caption: 'Walking stone alleys at dusk as Muharram processions turn quiet streets into living metaphor.',
        stackedWords: ['Charminar', 'Alleyway', 'Twilight'],
        footerScript: 'நினைவுகளின் நகரம் — CHARMINAR',
        targetPost: curated.muharramPost || posts[1],
      },
      {
        id: 'monsoon-moths',
        label: 'Monsoon Moths',
        quote:
          'Thousands get high on the white light and dance in the rain until sunrise—only once a year can you witness such an orchestra.',
        caption: 'Rain clouds, spilled coconut oil, Dostoevsky, and watching swarms gather beneath a dim porch bulb.',
        stackedWords: ['Monsoon', 'Nocturne', 'Swarms'],
        footerScript: 'மழைக்கால இரவு — MONSOON',
        targetPost: curated.uglyPost || posts[2],
      },
      {
        id: 'needle-film',
        label: 'The Girl with the Needle',
        quote:
          'The world is a horrible place. But we need to believe it is not so.',
        caption: 'High-contrast silver frames, post-war ghosts, and why sparse sound design cuts deeper than dialogue.',
        stackedWords: ['Silver', 'Projector', 'Frame'],
        footerScript: 'நிழலும் ஒளியும் — CINEMA',
        targetPost: curated.needlePost || posts[3],
      },
    ],
    [curated, posts]
  );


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
    <div ref={containerRef} className="relative z-10 w-full bg-[#FFFFFF] text-[#111316]">
      {/* FRONT SPREAD: SWISS-GRID TYPOGRAPHIC POSTER + SEAMLESS MIRROR LADY */}
      <section className="relative w-full bg-[#FFFFFF] text-[#111316] border-b-2 border-[#111316] overflow-hidden">
        {/* Continuous Architectural Square Grid Overlay */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-65"
          style={{
            backgroundImage:
              'linear-gradient(to right, rgba(17,19,22,0.13) 1px, transparent 1px), linear-gradient(to bottom, rgba(17,19,22,0.13) 1px, transparent 1px)',
            backgroundSize: 'clamp(76px, 11vw, 138px) clamp(76px, 11vw, 138px)',
          }}
        />

        <div className="relative z-10 w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#111316] px-5 sm:px-10 pt-6 sm:pt-10 pb-8">
          {/* Corner Micro-Annotations Directly on the Poster Grid (No Header Bar) */}
          <div className="hero-rise flex items-start justify-between gap-4 font-sans-ui text-xs text-[#111316]/85 leading-tight mb-4 sm:mb-6">
            <div className="space-y-1">
              <p className="max-w-[165px] font-bold">
                put your thoughts before the ink
              </p>
              <span className="inline-block font-mono-code font-bold text-sm">(&larr;)</span>
            </div>

            <div className="text-right font-mono-code text-xs space-y-1">
              <p className="font-bold tabular-nums">2022 – 2026 · {posts.length} essays</p>
              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                {onOpenShortener && (
                  <button
                    type="button"
                    onClick={onOpenShortener}
                    className="inline-flex items-center gap-1.5 text-[#111316] font-bold hover:text-[#C93322] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    <Link2 className="w-3.5 h-3.5" />
                    <span>url shortener</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => onOpenArchive('All')}
                  className="inline-flex items-center gap-1.5 text-[#C93322] font-bold hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                >
                  <span>open archive ledger</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>

          {/* Giant Lowercase Tight-Tracked Poster Rows + Transparent Living Mirror Stage */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-7 flex flex-col justify-between gap-8">
              <h1 aria-label="IN TRANSIT — Essays on Cinema, Monsoon & Memory" className="select-none space-y-0.5 sm:space-y-1">
                <span className="hero-rise flex items-baseline justify-between gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    in
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#C93322]">(01)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    transit
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-between gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    watch
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60">(02)</span>
                  <span className="font-display italic font-black tracking-[-0.04em] leading-[0.86] text-[clamp(3.4rem,8.4vw,7.8rem)] text-[#C93322]">
                    closer
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-between gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    rain
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60">(03)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    notes
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-end gap-4 sm:gap-8">
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60">(04)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.82] text-[clamp(3.6rem,9.2vw,8.4rem)] text-[#111316]">
                    memory
                  </span>
                </span>
              </h1>

              {/* Lower-Left Condensed Editorial Lead + Direct Scroll Links */}
              <div className="hero-rise max-w-lg space-y-5 pt-2">
                <p className="font-sans-ui text-base sm:text-lg text-[#111316]/72 leading-[1.45] tracking-tight">
                  Midnight film reviews, rain-soaked street journals, Tamil reflections, and quiet code notebooks. Every essay lives in transit between memory, print ink, and the next rainy corner.
                </p>

                <div className="flex flex-wrap items-center gap-5">
                  <button
                    type="button"
                    onClick={() => scrollTo('featured-spotlight')}
                    className="inline-flex items-center gap-2.5 px-5 py-3 bg-[#111316] text-[#FFFFFF] font-mono-code text-xs font-bold tracking-wide hover:bg-[#C93322] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Read Spotlight</span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollTo('ink-notes')}
                    className="editorial-link gap-1.5 font-mono-code text-xs font-bold text-[#111316] hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>Ink Generator</span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={() => scrollTo('all-dispatches')}
                    className="editorial-link gap-1.5 font-mono-code text-xs font-bold text-[#0D4682] hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <span>All {posts.length} Essays</span>
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>

                  {onOpenShortener && (
                    <button
                      type="button"
                      onClick={onOpenShortener}
                      className="editorial-link gap-1.5 font-mono-code text-xs font-bold text-[#111316] hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <Link2 className="w-3.5 h-3.5" />
                      <span>Shorten Any URL</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {/* Right Column: Transparent Hand-Drawn Mirror Lady Floating Directly on the Swiss Grid */}
            <div className="lg:col-span-5 flex items-end justify-center relative">
              <MirrorPrintStage
                syncPulse={syncPulse}
                sharedMotionRef={sharedMotionRef}
                onPulse={triggerSync}
                className="lg:h-[580px]"
              />
            </div>
          </div>
        </div>
      </section>

      {/* FULL-BLEED KINETIC PAVEMENT TICKER STITCHING HERO TO SPOTLIGHT */}
      <div
        aria-hidden="true"
        className="marquee-band py-4 border-b-2 border-[#0A0C08] overflow-hidden bg-[#0A0C08] text-[#FFFFFF] select-none"
      >
        <div className="marquee-track whitespace-nowrap font-sans-ui font-black text-xl sm:text-3xl tracking-[-0.03em] uppercase">
          01 SILVER SCREEN &nbsp;&bull;&nbsp; 02 CHARMINAR DUSK &nbsp;&bull;&nbsp; 03 MONSOON MOTHS &nbsp;&bull;&nbsp; 04 GIT HOOKS &nbsp;&bull;&nbsp; 05 தமிழ் NOTES &nbsp;&bull;&nbsp; 01 SILVER SCREEN
        </div>
      </div>

      {/* SPREAD 01: MONOCHROME BLACK & WHITE ZINE POSTER SPOTLIGHT (EDGE-TO-EDGE) */}
      <SpotlightPosterSection
        spotlights={spotlights}
        activeNote={activeNote}
        onSelectNote={setActiveNote}
        onOpenPost={onOpenPost}
        printMode="observant"
        syncPulse={syncPulse}
        sharedMotionRef={sharedMotionRef}
        onPulse={triggerSync}
      />

      {/* SPREAD 02: SWISS GRID PERSPECTIVES POSTER (EDGE-TO-EDGE) */}
      <PerspectivesPosterSection
        items={curated.featureDispatches}
        totalCount={posts.length}
        onOpenPost={onOpenPost}
        onScrollToIndex={() => scrollTo('all-dispatches')}
      />

      {/* SPREAD 03: NEO-EXPRESSIONIST INK WALL & PASTE-TO-IMAGE GENERATOR (EDGE-TO-EDGE) */}
      <SketchbookSpreadSection posts={posts} onOpenPost={onOpenPost} />

      {/* SPREAD 04: SWISS EXHIBITION POSTER — HORIZONTAL SCROLL OF VERTICAL TITLES */}
      <AllEssaysPosterSection
        posts={posts}
        onOpenPost={onOpenPost}
        onOpenArchive={onOpenArchive}
      />

      {/* CLEAN COLOPHON FOOTER */}
      <footer className="w-full bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
        <div className="w-full max-w-[1600px] mx-auto py-12 sm:py-16 px-5 sm:px-10 flex flex-wrap items-center justify-between gap-6">
          <div className="space-y-1">
            <p className="font-sans-ui font-black text-2xl sm:text-4xl tracking-[-0.04em] uppercase text-[#FFFFFF]">
              IN TRANSIT · 2022–2026
            </p>
            <p className="font-display italic text-lg text-[#FFFFFF]/80">
              {posts.length} markdown essays on cinema, monsoon &amp; memory.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {onOpenShortener && (
              <button
                type="button"
                onClick={onOpenShortener}
                className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#FFFFFF] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Link2 className="w-4 h-4" />
                <span>URL Shortener Studio</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => onOpenArchive('All')}
              className="inline-flex items-center gap-2 px-5 py-3 bg-[#F21B0D] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <span>Open Full-Screen Archive Ledger</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}
