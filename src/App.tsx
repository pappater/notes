import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import { AnimatePresence } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArchiveLedger } from './components/ArchiveLedger.tsx';
import { DispatchDetailPage } from './components/DispatchDetailPage.tsx';
import { LandingPage } from './components/LandingPage.tsx';
import { getStaticBundledPosts } from './lib/markdownPosts.ts';
import { getAppBaseDir } from './lib/shortCode.ts';
import type { BlogPost, EssayShelf } from './types/blog.ts';

gsap.registerPlugin(ScrollTrigger);

interface RouteState {
  view: 'home' | 'archive';
  postId: string | null;
}

function readRouteFromUrl(posts: BlogPost[]): RouteState {
  const params = new URLSearchParams(window.location.search);
  const shortParam = params.get('p');
  const fullParam = params.get('post');
  const viewParam = params.get('view');

  let postId: string | null = null;
  if (shortParam) {
    postId = posts.find((p) => p.shortCode === shortParam)?.id ?? null;
  }
  if (!postId && fullParam) {
    postId = posts.find((p) => p.id === fullParam)?.id ?? null;
  }
  if (!postId) {
    const segments = window.location.pathname.replace(/\/index\.html$/i, '').split('/').filter(Boolean);
    const tail = segments[segments.length - 1];
    if (tail) {
      postId = posts.find((p) => p.shortCode === tail)?.id ?? null;
    }
  }

  return {
    view: viewParam === 'archive' ? 'archive' : 'home',
    postId,
  };
}

export default function App() {
  const posts = useMemo(() => getStaticBundledPosts().posts, []);
  const knownShortCodes = useMemo(() => new Set(posts.map((p) => p.shortCode)), [posts]);

  const initialRoute = useMemo(() => readRouteFromUrl(posts), [posts]);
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
      const next = readRouteFromUrl(posts);
      setActiveView(next.view);
      setOpenPostId(next.postId);
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, [posts]);

  const pushRoute = useCallback(
    (view: 'home' | 'archive', postId: string | null) => {
      const url = new URL(window.location.href);
      url.pathname = getAppBaseDir(knownShortCodes);
      if (view === 'archive') {
        url.searchParams.set('view', 'archive');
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
    [posts, knownShortCodes]
  );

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
    <div className="min-h-dvh w-full relative bg-[#FFFFFF] text-[#0A0C08] selection:bg-[#F21B0D] selection:text-[#FFFFFF]">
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
