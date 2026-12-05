import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Link2 } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveFilter, BlogPost } from '../types/blog.ts';
import { AllEssaysPosterSection } from './AllEssaysPosterSection.tsx';
import { MirrorPrintStage, type SharedRisoMotion } from './MirrorPrintStage.tsx';
import { PerspectivesPosterSection } from './PerspectivesPosterSection.tsx';
import { SketchbookSpreadSection } from './SketchbookSpreadSection.tsx';
import { type SpotlightPosterItem, SpotlightPosterSection } from './SpotlightPosterSection.tsx';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
  onOpenArchive: (shelf?: ArchiveFilter) => void;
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
    const storeSyncPost = findPostByHints(posts, ['storesync']);
    const shopCastPost = findPostByHints(posts, ['shopcast']);
    const ottraikalPost = findPostByHints(posts, ['ottraikal']);
    const cribWatchPost = findPostByHints(posts, ['cribwatch-zero-node', 'cribwatch']);
    const mockPoetPost = findPostByHints(posts, ['mockpoet']);

    const muharramPost = findPostByHints(posts, ['muharram-at-charminar']);
    const uglyPost = findPostByHints(posts, ['but-ugly']);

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

    return {
      storeSyncPost,
      shopCastPost,
      ottraikalPost,
      cribWatchPost,
      mockPoetPost,
      featureDispatches,
    };
  }, [posts]);

  const spotlights: SpotlightPosterItem[] = useMemo(
    () => [
      {
        id: 'storesync',
        label: 'StoreSync',
        quote:
          'Why a local counter should never wait for the cloud—SQLite WAL, LAN WebSockets, Kadan Kanakku, and pendrive backups right beside the scale.',
        caption:
          'Offline-first Indian retail POS and Central Hub sync engine built so billing keeps moving even when outside internet cables drop.',
        stackedWords: ['Store', 'Sync', 'Counter'],
        footerScript: 'கடன் கணக்கு — STORESYNC POS',
        targetPost: curated.storeSyncPost || posts[0],
        repoUrl: 'https://github.com/pappater/StoreSync_One',
      },
      {
        id: 'shopcast',
        label: 'ShopCast',
        quote:
          'A counter screen should behave like a painted tea-shop signboard—legible from ten feet away, calm under harsh tube lights, and never frozen.',
        caption:
          'Zero-fuss in-store display and signage cast tool stripped of noisy dashboards so local shops stay steady all evening.',
        stackedWords: ['Shop', 'Cast', 'Display'],
        footerScript: 'COUNTER SIGNAGE — SHOPCAST',
        targetPost: curated.shopCastPost || posts[1],
        repoUrl: 'https://github.com/pappater/ShopCast',
      },
      {
        id: 'ottraikal',
        label: 'Ottraikal',
        quote:
          'A single carved stone standing upright without noise—sampling open museum vaults and scoring visual contrast in-browser at zero dollar cost.',
        caption:
          'Monolith autonomous visual discovery engine built in React + Node without paid APIs, deployed straight onto static GitHub Pages.',
        stackedWords: ['Ottrai', 'Kal', 'Monolith'],
        footerScript: 'ஒற்றைக்கல் — MONOLITH ARCHIVE',
        targetPost: curated.ottraikalPost || posts[2],
        repoUrl: 'https://github.com/pappater/ottraikal',
      },
      {
        id: 'cribwatch',
        label: 'CribWatch',
        quote:
          'Two spare phones watching a crib over direct Wi-Fi media—AES-GCM encrypted WebRTC handshakes riding over WSS without touching a Node server.',
        caption:
          'Installable PWA baby monitor using MQTT over TLS WebSockets and client-side Web Crypto for zero-server overnight nursery safety.',
        stackedWords: ['Crib', 'Watch', 'Zero-Node'],
        footerScript: 'WSS WEBRTC — CRIBWATCH',
        targetPost: curated.cribWatchPost || posts[3],
        repoUrl: 'https://github.com/pappater/CribWatch',
      },
      {
        id: 'mockpoet',
        label: 'MockPoet',
        quote:
          'Six completed novels, hundreds of short fictions, English & Tamil poetry, and Kindle editions—kept alive permanently on GitHub Gists and Pages.',
        caption:
          'Archival literary reading room with bilingual Tamil poetry, multi-act stage dramas, offline EPUB/PDF exports, and daily digests.',
        stackedWords: ['Mock', 'Poet', 'Library'],
        footerScript: 'காற்றில் கலந்த கவிதை — MOCKPOET',
        targetPost: curated.mockPoetPost || posts[4],
        repoUrl: 'https://github.com/pappater/mockpoet',
        liveUrl: 'https://pappater.github.io/mockpoet/',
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
