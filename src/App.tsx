import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AnimatePresence } from 'motion/react';
import { Suspense, lazy, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ErrorBoundary } from './components/ErrorBoundary.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { getStaticBundledPosts } from './lib/markdownPosts.ts';
import { RESERVED_CODES, getAppBaseDir } from './lib/shortCode.ts';
import {
  SHORT_CODE_PATTERN,
  type ResolvedShortLink,
  resolveExternalShortLink,
} from './lib/urlShortener.ts';
import type { ArchiveFilter, BlogPost } from './types/blog.ts';

const ArchiveLedger = lazy(() =>
  import('./components/ArchiveLedger.tsx').then((m) => ({ default: m.ArchiveLedger }))
);
const DispatchDetailPage = lazy(() =>
  import('./components/DispatchDetailPage.tsx').then((m) => ({ default: m.DispatchDetailPage }))
);
const QuickNotesPage = lazy(() =>
  import('./components/QuickNotesPage.tsx').then((m) => ({ default: m.QuickNotesPage }))
);
const UrlShortenerPage = lazy(() =>
  import('./components/UrlShortenerPage.tsx').then((m) => ({ default: m.UrlShortenerPage }))
);

gsap.registerPlugin(ScrollTrigger);

type AppView = 'home' | 'archive' | 'shortener' | 'notes';

interface RouteState {
  view: AppView;
  postId: string | null;
  externalCode: string | null;
}

function readRouteFromUrl(posts: BlogPost[]): RouteState {
  const params = new URLSearchParams(window.location.search);
  const shortParam = params.get('p');
  const fullParam = params.get('post');
  const viewParam = params.get('view');

  let postId: string | null = null;
  let candidateCode: string | null = null;

  if (shortParam) {
    postId = posts.find((p) => p.shortCode === shortParam)?.id ?? null;
    if (!postId) candidateCode = shortParam;
  }
  if (!postId && fullParam) {
    postId = posts.find((p) => p.id === fullParam)?.id ?? null;
  }
  if (!postId && !candidateCode) {
    const segments = window.location.pathname.replace(/\/index\.html$/i, '').split('/').filter(Boolean);
    const tail = segments[segments.length - 1];
    if (tail) {
      postId = posts.find((p) => p.shortCode === tail)?.id ?? null;
    }
  }

  const externalCode =
    !postId && candidateCode && SHORT_CODE_PATTERN.test(candidateCode) && !RESERVED_CODES.has(candidateCode.toLowerCase())
      ? candidateCode
      : null;

  const view: AppView =
    viewParam === 'archive'
      ? 'archive'
      : viewParam === 'shortener'
        ? 'shortener'
        : viewParam === 'notes'
          ? 'notes'
          : 'home';

  return {
    view,
    postId,
    externalCode,
  };
}

export default function App() {
  const [posts] = useState<BlogPost[]>(() => getStaticBundledPosts().posts);
  const knownShortCodes = useMemo(() => new Set(posts.map((p) => p.shortCode)), [posts]);

  const initialRoute = useMemo(() => readRouteFromUrl(posts), [posts]);
  const [activeView, setActiveView] = useState<AppView>(initialRoute.view);
  const [archiveShelf, setArchiveShelf] = useState<ArchiveFilter>('All');
  const [openPostId, setOpenPostId] = useState<string | null>(initialRoute.postId);
  const [externalCode, setExternalCode] = useState<string | null>(initialRoute.externalCode);
  const [externalState, setExternalState] = useState<{
    status: 'idle' | 'loading' | 'found' | 'not-found' | 'error';
    link: ResolvedShortLink | null;
    errorMessage?: string;
  }>({ status: initialRoute.externalCode ? 'loading' : 'idle', link: null });

  const lenisRef = useRef<Lenis | null>(null);
  const savedScrollRef = useRef<Record<AppView, number>>({
    home: 0,
    archive: 0,
    shortener: 0,
    notes: 0,
  });
  const pendingScrollRestoreRef = useRef<number | null>(null);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    const lenis = new Lenis({
      duration: 1.15,
      easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
      smoothWheel: true,
    });
    lenisRef.current = lenis;

    lenis.on('scroll', () => {
      ScrollTrigger.update();
    });

    const onTick = (time: number) => {
      lenis.raf(time * 1000);
    };
    gsap.ticker.add(onTick);
    gsap.ticker.lagSmoothing(0);

    return () => {
      gsap.ticker.remove(onTick);
      lenis.destroy();
      lenisRef.current = null;
    };
  }, []);

  const getCurrentScrollY = useCallback(() => {
    return lenisRef.current ? lenisRef.current.scroll : window.scrollY;
  }, []);

  const applyScrollY = useCallback((y: number) => {
    if (lenisRef.current) {
      lenisRef.current.scrollTo(y, { immediate: true, force: true });
    }
    window.scrollTo({ top: y, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromUrl(posts);
      if (next.postId && !openPostId) {
        savedScrollRef.current[activeView] = getCurrentScrollY();
      } else if (!next.postId && openPostId) {
        pendingScrollRestoreRef.current = savedScrollRef.current[next.view] ?? 0;
      }
      setActiveView(next.view);
      setOpenPostId(next.postId);
      setExternalCode(next.externalCode);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [posts, openPostId, activeView, getCurrentScrollY]);

  useEffect(() => {
    if (!externalCode) {
      setExternalState({ status: 'idle', link: null });
      return;
    }

    let cancelled = false;
    setExternalState({ status: 'loading', link: null });

    resolveExternalShortLink(externalCode)
      .then((resolved) => {
        if (cancelled) return;
        if (resolved) {
          setExternalState({ status: 'found', link: resolved });
          window.location.replace(resolved.targetUrl);
        } else {
          setExternalState({ status: 'not-found', link: null });
        }
      })
      .catch((err) => {
        if (cancelled) return;
        setExternalState({
          status: 'error',
          link: null,
          errorMessage: err instanceof Error ? err.message : 'Unable to resolve short link.',
        });
      });

    return () => {
      cancelled = true;
    };
  }, [externalCode]);

  const pushRoute = useCallback(
    (view: AppView, postId: string | null) => {
      const url = new URL(window.location.href);
      const codes = new Set(knownShortCodes);
      if (externalCode) codes.add(externalCode);
      url.pathname = getAppBaseDir(codes);
      if (view === 'archive' || view === 'shortener' || view === 'notes') {
        url.searchParams.set('view', view);
      } else {
        url.searchParams.delete('view');
      }
      url.searchParams.delete('post');
      const matched = postId ? posts.find((p) => p.id === postId) : null;
      if (matched) {
        url.searchParams.set('p', matched.shortCode);
      } else {
        url.searchParams.delete('p');
      }
      window.history.pushState({ view, postId }, '', url.toString());
    },
    [posts, knownShortCodes, externalCode]
  );

  const handleOpenPost = useCallback(
    (post: BlogPost) => {
      if (!openPostId) {
        savedScrollRef.current[activeView] = getCurrentScrollY();
      }
      setExternalCode(null);
      setOpenPostId(post.id);
      const nextView = activeView === 'shortener' || activeView === 'notes' ? 'home' : activeView;
      pushRoute(nextView, post.id);
      applyScrollY(0);
    },
    [activeView, openPostId, pushRoute, getCurrentScrollY, applyScrollY]
  );

  const handleCloseDetail = useCallback(() => {
    const nextView = activeView === 'shortener' || activeView === 'notes' ? 'home' : activeView;
    pendingScrollRestoreRef.current = savedScrollRef.current[nextView] ?? 0;
    setOpenPostId(null);
    pushRoute(nextView, null);
  }, [activeView, pushRoute]);

  useEffect(() => {
    if (openPostId !== null || pendingScrollRestoreRef.current === null) return;
    const targetY = pendingScrollRestoreRef.current;
    pendingScrollRestoreRef.current = null;
    let raf2 = 0;
    const raf1 = window.requestAnimationFrame(() => {
      lenisRef.current?.resize();
      applyScrollY(targetY);
      raf2 = window.requestAnimationFrame(() => {
        ScrollTrigger.refresh();
        lenisRef.current?.resize();
        applyScrollY(targetY);
      });
    });
    return () => {
      window.cancelAnimationFrame(raf1);
      if (raf2) window.cancelAnimationFrame(raf2);
    };
  }, [openPostId, applyScrollY]);

  const handleNavigateView = useCallback(
    (view: AppView, shelf: ArchiveFilter = 'All') => {
      if (view === 'archive') {
        setArchiveShelf(shelf);
      }
      pendingScrollRestoreRef.current = null;
      setExternalCode(null);
      setActiveView(view);
      setOpenPostId(null);
      pushRoute(view, null);
      applyScrollY(0);
      setTimeout(() => ScrollTrigger.refresh(), 60);
    },
    [pushRoute, applyScrollY]
  );

  const scrollToSection = useCallback(
    (id: string) => {
      const scroll = () => {
        const target = document.getElementById(id);
        if (!target) return;
        if (lenisRef.current) {
          lenisRef.current.scrollTo(target, { duration: 1.1, offset: -64 });
        } else {
          target.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
      };

      if (activeView !== 'home') {
        handleNavigateView('home');
        window.setTimeout(scroll, 120);
      } else {
        scroll();
      }
    },
    [activeView, handleNavigateView]
  );

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === '/' && !openPostId && activeView === 'home' && !externalCode) {
        e.preventDefault();
        handleNavigateView('archive', 'All');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPostId, activeView, externalCode, handleNavigateView]);

  const openedPost = useMemo(() => {
    if (!openPostId) return null;
    return posts.find((p) => p.id === openPostId) || null;
  }, [posts, openPostId]);

  return (
    <ErrorBoundary onReset={() => handleNavigateView('home')}>
      <div className="min-h-dvh w-full relative bg-[#FFFFFF] text-[#0A0C08] selection:bg-[#F21B0D] selection:text-[#FFFFFF]">
        {/* Main View Router */}
        <main className="relative z-10">
          <Suspense
            fallback={
              <div className="min-h-dvh w-full bg-[#FFFFFF] text-[#0A0C08] flex items-center justify-center font-mono-code text-xs uppercase font-bold">
                Loading page...
              </div>
            }
          >
            {!externalCode && activeView === 'home' && (
              <div className={openedPost ? 'hidden' : ''} aria-hidden={Boolean(openedPost)}>
                <LandingPage
                  key="landing-page"
                  posts={posts}
                  onOpenPost={handleOpenPost}
                  onOpenArchive={(shelf = 'All') => handleNavigateView('archive', shelf)}
                  onOpenShortener={() => handleNavigateView('shortener')}
                  onOpenQuickNotes={() => handleNavigateView('notes')}
                  onScrollToSection={scrollToSection}
                />
              </div>
            )}

            {!externalCode && activeView === 'archive' && (
              <div className={openedPost ? 'hidden' : ''} aria-hidden={Boolean(openedPost)}>
                <ArchiveLedger
                  key="archive-ledger"
                  posts={posts}
                  initialShelf={archiveShelf}
                  onOpenPost={handleOpenPost}
                  onBackToStory={() => handleNavigateView('home')}
                />
              </div>
            )}

            <AnimatePresence mode="wait">
              {externalCode ? (
                <div
                  key={`redirect-${externalCode}`}
                  className="min-h-dvh w-full bg-[#FFFFFF] text-[#0A0C08] flex items-center justify-center p-6"
                >
                  <div className="max-w-lg w-full border-2 border-[#0A0C08] p-6 sm:p-10 space-y-5 bg-[#FFFFFF]">
                    <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                      Short Link Redirect · /{externalCode}
                    </p>

                    {externalState.status === 'loading' && (
                      <>
                        <h1 className="font-sans-ui font-black text-3xl text-[#0A0C08]">
                          Resolving destination link...
                        </h1>
                        <p className="font-mono-code text-xs text-[#0A0C08]/70">
                          You will be forwarded automatically.
                        </p>
                      </>
                    )}

                    {externalState.status === 'found' && externalState.link && (
                      <>
                        <h1 className="font-sans-ui font-black text-3xl text-[#0A0C08]">
                          {externalState.link.title || 'Opening destination website...'}
                        </h1>
                        <p className="font-mono-code text-xs text-[#0A0C08]/75 break-all">
                          {externalState.link.targetUrl}
                        </p>
                        <a
                          href={externalState.link.targetUrl}
                          rel="noopener noreferrer"
                          className="inline-block px-5 py-2.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors"
                        >
                          Continue to Website
                        </a>
                      </>
                    )}

                    {(externalState.status === 'not-found' || externalState.status === 'error') && (
                      <>
                        <h1 className="font-sans-ui font-black text-3xl text-[#0A0C08]">
                          {externalState.status === 'error'
                            ? 'Unable to open this short link.'
                            : 'Short link not found.'}
                        </h1>
                        <p className="font-sans-ui text-sm text-[#0A0C08]/75">
                          {externalState.errorMessage ||
                            'No essay or saved destination matches this short code.'}
                        </p>
                        <div className="flex flex-wrap items-center gap-3 pt-1">
                          <button
                            type="button"
                            onClick={() => handleNavigateView('home')}
                            className="px-4 py-2.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer"
                          >
                            Return to Home
                          </button>
                          <button
                            type="button"
                            onClick={() => handleNavigateView('shortener')}
                            className="px-4 py-2.5 border-2 border-[#0A0C08] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                          >
                            Open URL Shortener
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              ) : openedPost ? (
                <DispatchDetailPage
                  key={`detail-${openedPost.id}`}
                  post={openedPost}
                  allPosts={posts}
                  backLabel={activeView === 'archive' ? 'Back to Index' : 'Back to Home'}
                  onBack={handleCloseDetail}
                  onOpenArchive={() => handleNavigateView('archive', 'All')}
                  onSelectPost={handleOpenPost}
                />
              ) : activeView === 'notes' ? (
                <QuickNotesPage
                  key="quick-notes"
                  totalEssays={posts.length}
                  onBackToHome={() => handleNavigateView('home')}
                  onOpenArchive={() => handleNavigateView('archive', 'All')}
                />
              ) : activeView === 'shortener' ? (
                <UrlShortenerPage
                  key="url-shortener"
                  totalEssays={posts.length}
                  knownPostCodes={knownShortCodes}
                  onBackToHome={() => handleNavigateView('home')}
                  onOpenArchive={() => handleNavigateView('archive', 'All')}
                />
              ) : null}
            </AnimatePresence>
          </Suspense>
        </main>
      </div>
    </ErrorBoundary>
  );
}
