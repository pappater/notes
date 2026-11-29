import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveLedger } from './components/ArchiveLedger.tsx';
import { DispatchDetailPage } from './components/DispatchDetailPage.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { getStaticBundledPosts } from './lib/markdownPosts.ts';
import type { BlogPost, EssayShelf } from './types/blog.ts';

gsap.registerPlugin(ScrollTrigger);

interface RouteState {
  view: 'home' | 'archive';
  postId: string | null;
}

function readRouteFromUrl(): RouteState {
  const params = new URLSearchParams(window.location.search);
  const postId = params.get('post');
  const viewParam = params.get('view');
  return {
    view: viewParam === 'archive' ? 'archive' : 'home',
    postId,
  };
}

export default function App() {
  const posts = useMemo(() => getStaticBundledPosts().posts, []);

  const initialRoute = useMemo(() => readRouteFromUrl(), []);
  const [activeView, setActiveView] = useState<'home' | 'archive'>(initialRoute.view);
  const [archiveShelf, setArchiveShelf] = useState<EssayShelf | 'All'>('All');
  const [openPostId, setOpenPostId] = useState<string | null>(initialRoute.postId);

  const lenisRef = useRef<Lenis | null>(null);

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

  useEffect(() => {
    const onPopState = () => {
      const next = readRouteFromUrl();
      setActiveView(next.view);
      setOpenPostId(next.postId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const pushRoute = useCallback((view: 'home' | 'archive', postId: string | null) => {
    const url = new URL(window.location.href);
    if (view === 'archive') {
      url.searchParams.set('view', 'archive');
    } else {
      url.searchParams.delete('view');
    }
    if (postId) {
      url.searchParams.set('post', postId);
    } else {
      url.searchParams.delete('post');
    }
    window.history.pushState({ view, postId }, '', url.toString());
  }, []);

  const handleOpenPost = useCallback(
    (post: BlogPost) => {
      setOpenPostId(post.id);
      pushRoute(activeView, post.id);
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
    },
    [activeView, pushRoute]
  );

  const handleCloseDetail = useCallback(() => {
    setOpenPostId(null);
    pushRoute(activeView, null);
    if (lenisRef.current) {
      lenisRef.current.scrollTo(0, { immediate: true });
    } else {
      window.scrollTo({ top: 0, behavior: 'auto' });
    }
    setTimeout(() => ScrollTrigger.refresh(), 60);
  }, [activeView, pushRoute]);

  const handleNavigateView = useCallback(
    (view: 'home' | 'archive', shelf: EssayShelf | 'All' = 'All') => {
      if (view === 'archive') {
        setArchiveShelf(shelf);
      }
      setActiveView(view);
      setOpenPostId(null);
      pushRoute(view, null);
      if (lenisRef.current) {
        lenisRef.current.scrollTo(0, { immediate: true });
      } else {
        window.scrollTo({ top: 0, behavior: 'auto' });
      }
      setTimeout(() => ScrollTrigger.refresh(), 60);
    },
    [pushRoute]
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
      if (e.key === '/' && !openPostId && activeView !== 'archive') {
        e.preventDefault();
        handleNavigateView('archive', 'All');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [openPostId, activeView, handleNavigateView]);

  const openedPost = useMemo(() => {
    if (!openPostId) return null;
    return posts.find((p) => p.id === openPostId) || null;
  }, [posts, openPostId]);

  return (
    <div className="min-h-dvh w-full relative bg-[#F7F3EB] text-[#0D2444] selection:bg-[#E3C124] selection:text-[#0D2444]">
      {/* Refined Three-Zone Top Bar */}
      {!openedPost && (
        <header
          className={`fixed top-0 inset-x-0 z-30 backdrop-blur-md border-b border-[#0D2444]/12 ${
            activeView === 'home' ? 'bg-[#FFFFFF]/92' : 'bg-[#F7F3EB]/92'
          }`}
        >
          <div className="max-w-[1440px] mx-auto px-6 sm:px-10 h-16 flex items-center justify-between gap-8">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                handleNavigateView('home');
              }}
              className="font-sans-ui font-extrabold text-base tracking-tight text-[#0D2444] hover:text-[#C93322] transition-colors whitespace-nowrap shrink-0"
            >
              IN TRANSIT
            </a>

            <nav aria-label="Primary sections" className="hidden md:flex items-center gap-7 text-sm font-medium text-[#0D2444]/72">
              <button
                type="button"
                onClick={() => scrollToSection('featured-spotlight')}
                className="hover:text-[#C93322] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Spotlight
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('four-perspectives')}
                className="hover:text-[#C93322] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Perspectives
              </button>
              <button
                type="button"
                onClick={() => scrollToSection('all-dispatches')}
                className="hover:text-[#C93322] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                Essays
              </button>
              <button
                type="button"
                onClick={() => handleNavigateView('home')}
                className={`hover:text-[#C93322] hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  activeView === 'home' ? 'text-[#0D2444] font-semibold' : ''
                }`}
              >
                Journal
              </button>
            </nav>

            <div className="flex items-center shrink-0">
              <button
                type="button"
                onClick={() => handleNavigateView('archive', 'All')}
                className="px-4 py-2 text-xs font-mono-code font-bold tracking-wide bg-[#0D2444] text-[#F7F3EB] hover:bg-[#C93322] transition-colors whitespace-nowrap shrink-0 cursor-pointer tabular-nums"
              >
                Index ({posts.length})
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Main View Router */}
      <main className="relative z-10">
        <AnimatePresence mode="wait">
          {openedPost ? (
            <DispatchDetailPage
              key={`detail-${openedPost.id}`}
              post={openedPost}
              allPosts={posts}
              backLabel={activeView === 'archive' ? 'Back to Index' : 'Back to Home'}
              onBack={handleCloseDetail}
              onOpenArchive={() => handleNavigateView('archive', 'All')}
              onSelectPost={handleOpenPost}
            />
          ) : activeView === 'archive' ? (
            <ArchiveLedger
              key="archive-ledger"
              posts={posts}
              initialShelf={archiveShelf}
              onOpenPost={handleOpenPost}
              onBackToStory={() => handleNavigateView('home')}
            />
          ) : (
            <LandingPage
              key="landing-page"
              posts={posts}
              onOpenPost={handleOpenPost}
              onOpenArchive={(shelf = 'All') => handleNavigateView('archive', shelf)}
              onScrollToSection={scrollToSection}
            />
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}
