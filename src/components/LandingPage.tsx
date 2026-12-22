import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { ArrowDown, ArrowRight, Link2, StickyNote } from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { ArchiveFilter, BlogPost } from '../types/blog.ts';
import {
  MOCKPOET_FEATURE_LINKS,
  MOCKPOET_HOME_URL,
  MOCKPOET_REPO_URL,
} from '../lib/mockpoetLinks.ts';
import { AllEssaysPosterSection } from './AllEssaysPosterSection.tsx';
import { MirrorPrintStage, type SharedRisoMotion } from './MirrorPrintStage.tsx';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';
import { type PerspectiveEntry, PerspectivesPosterSection } from './PerspectivesPosterSection.tsx';
import { SketchbookSpreadSection } from './SketchbookSpreadSection.tsx';
import { type SpotlightPosterItem, SpotlightPosterSection } from './SpotlightPosterSection.tsx';

gsap.registerPlugin(ScrollTrigger);

interface LandingPageProps {
  posts: BlogPost[];
  onOpenPost: (post: BlogPost) => void;
  onOpenArchive: (shelf?: ArchiveFilter) => void;
  onOpenShortener?: () => void;
  onOpenQuickNotes?: () => void;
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
  onOpenQuickNotes,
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

    const ep1 = findPostByHints(posts, ['the-blank-man-ep01']);
    const ep2 = findPostByHints(posts, ['the-blank-man-ep02']);
    const ep3 = findPostByHints(posts, ['the-blank-man-ep03']);
    const ep4 = findPostByHints(posts, ['the-blank-man-ep04']);

    const pearlPost = findPostByHints(posts, ['the-pearl-john-steinbeck']);
    const ammaVanthalPost = findPostByHints(posts, ['amma-vanthal']);
    const cluelessManPost = findPostByHints(posts, ['archive-of-a-clueless-man']);

    const greatFreedomPost = findPostByHints(posts, ['great-freedom']);
    const leclissePost = findPostByHints(posts, ['leclisse']);
    const butUglyPost = findPostByHints(posts, ['but-ugly']);
    const panrutiPost = findPostByHints(posts, ['panruti']);
    const sambarPost = findPostByHints(posts, ['sambar-sadham']);

    const perspectives: PerspectiveEntry[] = [
      {
        id: 'blank-man-series',
        leftWord: 'blank',
        rightWord: 'man',
        micro: 'வெற்று மனிதன் · 4-part bilingual series',
        kicker: 'Original Tamil & English Fiction',
        headline: 'A 35-year-old seeing human rituals for the first time.',
        description:
          'Raised behind locked doors until age thirty-five, he follows seven paper fragments left inside a rusted biscuit tin—stepping into a mourning house, a government clinic corridor, a sub-registrar verandah, and a Panruti wedding dining hall.',
        primaryCta: 'Read Latest · Episode 04',
        post: ep4 || ep3 || ep1 || posts[0],
        works: [
          ...(ep1 ? [{ label: 'Ep. 01 · Death House', post: ep1 }] : []),
          ...(ep2 ? [{ label: 'Ep. 02 · Blue Slips', post: ep2 }] : []),
          ...(ep3 ? [{ label: 'Ep. 03 · 1994 Registry', post: ep3 }] : []),
          ...(ep4 ? [{ label: 'Ep. 04 · Dining Hall', post: ep4 }] : []),
        ],
      },
      {
        id: 'books-and-reading',
        leftWord: 'books',
        rightWord: 'pages',
        micro: '6 novels, email digests, bitmaps & word search',
        kicker: 'Books, Novels & Literary Reading Room',
        headline: 'Six original novels, Tamil classics & daily reading pages.',
        description:
          'Inside MockPoet live six full novels, daily Paper Lantern dispatches, Tamil verse, daily Email Digests, Bayer Bitmaps, Word Search puzzles, and Kindle downloads—alongside notes on John Steinbeck’s The Pearl and Th. Janakiraman’s Amma Vanthal.',
        primaryCta: 'Read About MockPoet',
        post: mockPoetPost || pearlPost || posts[1],
        works: [
          { label: 'MockPoet Novels', url: 'https://pappater.github.io/mockpoet/reader' },
          { label: 'Daily Email Digest', url: 'https://pappater.github.io/mockpoet/digest' },
          { label: 'Word Search Crossword', url: 'https://pappater.github.io/mockpoet/word-search' },
          ...(pearlPost ? [{ label: 'The Pearl (Steinbeck)', post: pearlPost }] : []),
          ...(ammaVanthalPost ? [{ label: 'Amma Vanthal', post: ammaVanthalPost }] : []),
          ...(cluelessManPost ? [{ label: 'Clueless Man Archive', post: cluelessManPost }] : []),
        ],
      },
      {
        id: 'web-apps-and-tools',
        leftWord: 'offline',
        rightWord: 'apps',
        micro: 'storesync, shopcast, cribwatch, ottraikal & notes',
        kicker: 'Independent Web Apps & Counter Software',
        headline: 'Calm, practical web apps built for counters, nurseries & reading.',
        description:
          'Software shaped for everyday life without cloud bloat: StoreSync offline retail POS and ledger sync, ShopCast counter displays, CribWatch private nursery monitoring, Ottraikal visual discovery, MockPoet, and Quick Notes.',
        primaryCta: 'Read StoreSync Story',
        post: storeSyncPost || shopCastPost || ottraikalPost || posts[2],
        works: [
          ...(storeSyncPost ? [{ label: 'StoreSync POS', post: storeSyncPost }] : []),
          ...(shopCastPost ? [{ label: 'ShopCast Signage', post: shopCastPost }] : []),
          ...(cribWatchPost ? [{ label: 'CribWatch Monitor', post: cribWatchPost }] : []),
          ...(ottraikalPost ? [{ label: 'Ottraikal Archive', post: ottraikalPost }] : []),
          ...(onOpenQuickNotes ? [{ label: 'Open Quick Notes', onAction: onOpenQuickNotes }] : []),
          ...(onOpenShortener ? [{ label: 'URL Shortener', onAction: onOpenShortener }] : []),
        ],
      },
      {
        id: 'cinema-and-streets',
        leftWord: 'street',
        rightWord: 'cinema',
        micro: 'panruti, chennai monsoon, l’eclisse & great freedom',
        kicker: 'Cinema Criticism & Town Notebooks',
        headline: 'Four years of monsoon roads, small-town mornings & slow film frames.',
        description:
          'Field notebooks across Panruti, Jawadhu Hills, Poondi Lake, and rainy Chennai intersections, paired with reflections on Sebastian Meise’s Great Freedom, Antonioni’s L’Eclisse, and Alain Resnais’s Hiroshima Mon Amour.',
        primaryCta: 'Read Great Freedom',
        post: greatFreedomPost || leclissePost || butUglyPost || posts[3],
        works: [
          ...(greatFreedomPost ? [{ label: 'Great Freedom (Film)', post: greatFreedomPost }] : []),
          ...(leclissePost ? [{ label: "L'Eclisse (Antonioni)", post: leclissePost }] : []),
          ...(butUglyPost ? [{ label: 'But UGLY (Monsoon)', post: butUglyPost }] : []),
          ...(panrutiPost ? [{ label: 'Panruti Notes', post: panrutiPost }] : []),
          ...(sambarPost ? [{ label: 'Sambar Sadham', post: sambarPost }] : []),
        ],
      },
    ];

    return {
      storeSyncPost,
      shopCastPost,
      ottraikalPost,
      cribWatchPost,
      mockPoetPost,
      perspectives,
    };
  }, [posts, onOpenQuickNotes, onOpenShortener]);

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
        halftoneIndex: 0,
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
        halftoneIndex: 1,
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
        halftoneIndex: 2,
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
        halftoneIndex: 3,
      },
      {
        id: 'mockpoet',
        label: 'MockPoet',
        quote:
          'Daily Email Digests, animated Bayer Bitmaps, Word Search Crosswords, live Stray Ink poems, novels, and Kindle editions—all in one quiet reading room.',
        caption:
          'Archival literary reading room with daily Email Digests, Daily Bitmaps, Word Search puzzles, Stray Ink, hourly Tumblr poems, and Kindle editions.',
        stackedWords: ['Mock', 'Poet', 'Studio'],
        footerScript: 'DIGEST · BITMAPS · CROSSWORD · POEMS',
        targetPost: curated.mockPoetPost || posts[4],
        repoUrl: MOCKPOET_REPO_URL,
        liveUrl: MOCKPOET_HOME_URL,
        featureLinks: MOCKPOET_FEATURE_LINKS,
        halftoneIndex: 4,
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
              <p className="max-w-[175px] font-bold">
                just keeping the raw notes
              </p>
              <span className="inline-block font-mono-code font-bold text-sm">(&larr;)</span>
            </div>

            <div className="text-right font-mono-code text-xs space-y-1">
              <p className="font-bold tabular-nums">2022 – 2026 · {posts.length} essays</p>
              <div className="flex flex-wrap items-center justify-end gap-x-4 gap-y-1">
                {onOpenQuickNotes && (
                  <button
                    type="button"
                    onClick={onOpenQuickNotes}
                    className="inline-flex items-center gap-1.5 text-[#111316] font-bold hover:text-[#C93322] hover:underline underline-offset-4 cursor-pointer whitespace-nowrap"
                  >
                    <StickyNote className="w-3.5 h-3.5" />
                    <span>quick notes</span>
                  </button>
                )}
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
              <h1 aria-label="Archive of a Clueless Man — Raw Notes, Tamil History & Fiction" className="select-none space-y-0.5 sm:space-y-1">
                <span className="hero-rise flex items-baseline justify-between gap-2 sm:gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(2.8rem,7.2vw,6.8rem)] text-[#111316]">
                    clueless
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#C93322] shrink-0">(01)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(2.8rem,7.2vw,6.8rem)] text-[#111316]">
                    man
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-between gap-2 sm:gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.3rem,8.4vw,7.8rem)] text-[#111316]">
                    ask
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60 shrink-0">(02)</span>
                  <span className="font-display italic font-black tracking-[-0.04em] leading-[0.86] text-[clamp(3.2rem,8.1vw,7.5rem)] text-[#C93322]">
                    deeper
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-between gap-2 sm:gap-4">
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.3rem,8.4vw,7.8rem)] text-[#111316]">
                    raw
                  </span>
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60 shrink-0">(03)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.3rem,8.4vw,7.8rem)] text-[#111316]">
                    notes
                  </span>
                </span>

                <span className="hero-rise flex items-baseline justify-end gap-4 sm:gap-8">
                  <span className="font-mono-code text-xs sm:text-sm font-bold text-[#111316]/60 shrink-0">(04)</span>
                  <span className="font-sans-ui font-black tracking-[-0.06em] leading-[0.84] text-[clamp(3.3rem,8.4vw,7.8rem)] text-[#111316]">
                    archive
                  </span>
                </span>
              </h1>

              {/* Lower-Left Condensed Editorial Lead + Direct Scroll Links */}
              <div className="hero-rise max-w-lg space-y-5 pt-2">
                <p className="font-sans-ui text-base sm:text-lg text-[#111316]/72 leading-[1.45] tracking-tight">
                  An expanding notebook of raw thoughts, deep Tamil history, hand-drawn line sketches, bilingual fiction, books, cinema notes, and small offline tools—kept here since 2022 as one clueless man keeps asking questions.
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

                  {onOpenQuickNotes && (
                    <button
                      type="button"
                      onClick={onOpenQuickNotes}
                      className="editorial-link gap-1.5 font-mono-code text-xs font-bold text-[#111316] hover:text-[#C93322] cursor-pointer whitespace-nowrap shrink-0"
                    >
                      <StickyNote className="w-3.5 h-3.5" />
                      <span>Quick Notes</span>
                    </button>
                  )}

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
        items={curated.perspectives}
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

      {/* CLEAN COLOPHON FOOTER + MOCKPOET FEATURE LINKS */}
      <footer className="w-full bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
        <div className="w-full max-w-[1600px] mx-auto py-12 sm:py-16 px-5 sm:px-10">
          <div className="flex flex-wrap items-center justify-between gap-6">
            <div className="space-y-1">
              <p className="font-sans-ui font-black text-2xl sm:text-4xl tracking-[-0.04em] uppercase text-[#FFFFFF]">
                ARCHIVE OF A CLUELESS MAN · 2022–2026
              </p>
              <p className="font-display italic text-lg text-[#FFFFFF]/80">
                {posts.length} raw notes, Tamil history, sketches, fiction &amp; quiet tools.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              {onOpenQuickNotes && (
                <button
                  type="button"
                  onClick={onOpenQuickNotes}
                  className="inline-flex items-center gap-2 px-5 py-3 border-2 border-[#FFFFFF] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#FFFFFF] hover:text-[#0A0C08] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <StickyNote className="w-4 h-4" />
                  <span>Quick Notes</span>
                </button>
              )}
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

          <MockPoetExploreStrip />
        </div>
      </footer>
    </div>
  );
}
