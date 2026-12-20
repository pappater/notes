import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { type ReactNode, memo, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { BlogPost } from '../types/blog.ts';
import { buildShortPostUrl } from '../lib/shortCode.ts';
import { PostInkSketchArtwork } from './PostInkSketchPopup.tsx';
import { FlowProductionPackSection } from './FlowProductionPackSection.tsx';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';

interface DispatchDetailPageProps {
  post: BlogPost;
  allPosts: BlogPost[];
  backLabel: string;
  onBack: () => void;
  onOpenArchive: () => void;
  onOpenShortener?: () => void;
  onOpenQuickNotes?: () => void;
  onSelectPost: (post: BlogPost) => void;
}

type FontPair = 'editorial' | 'sans';
type BilingualView = 'parallel' | 'ta' | 'en' | 'flow';

function slugifyNodeText(children: ReactNode): string {
  const text = Array.isArray(children)
    ? children.map((c) => (typeof c === 'string' ? c : '')).join('')
    : typeof children === 'string'
      ? children
      : '';
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'section'
  );
}

const ASSET_BASE_PREFIX = (import.meta.env.BASE_URL || './').replace(/\/?$/, '/');

function resolveMediaUrl(url?: string): string {
  if (!url) return '';
  if (/^(https?:|data:|blob:)/i.test(url)) return url;
  if (url.startsWith('./')) return `${ASSET_BASE_PREFIX}${url.slice(2)}`;
  if (url.startsWith('/')) return `${ASSET_BASE_PREFIX}${url.slice(1)}`;
  return `${ASSET_BASE_PREFIX}${url}`;
}

const REMARK_PLUGINS = [remarkGfm];

const MARKDOWN_COMPONENTS: Components = {
  h1: ({ children }) => (
    <h2
      id={slugifyNodeText(children)}
      className="font-sans-ui font-black uppercase tracking-[-0.04em] text-2xl sm:text-4xl leading-[0.96] pt-4 pb-2 scroll-mt-20 text-[#0A0C08]"
    >
      {children}
    </h2>
  ),
  h2: ({ children }) => (
    <h2
      id={slugifyNodeText(children)}
      className="font-sans-ui font-black tracking-[-0.03em] text-2xl sm:text-3xl leading-[1.06] pt-3 pb-1 scroll-mt-20 text-[#0A0C08]"
    >
      {children}
    </h2>
  ),
  h3: ({ children }) => (
    <h3
      id={slugifyNodeText(children)}
      className="font-sans-ui font-black tracking-[-0.025em] text-xl sm:text-2xl pt-4 scroll-mt-20 text-[#0A0C08]"
    >
      {children}
    </h3>
  ),
  p: ({ children }) => <p className="leading-[inherit]">{children}</p>,
  img: ({ src, alt }) => {
    const resolved = resolveMediaUrl(src);
    return (
      <span className="block my-6">
        <img
          src={resolved}
          alt={alt || ''}
          loading="lazy"
          decoding="async"
          referrerPolicy="no-referrer"
          onError={(e) => {
            const target = e.currentTarget;
            if (target.dataset.fallbackApplied) return;
            target.dataset.fallbackApplied = '1';
            target.style.display = 'none';
            const next = target.nextElementSibling as HTMLElement | null;
            if (next && next.dataset.missingHint) {
              next.style.display = 'block';
            }
          }}
          className="w-full h-auto border-2 border-[#0A0C08] bg-[#F7F3EB] block"
        />
        <span
          data-missing-hint="1"
          style={{ display: 'none' }}
          className="border-2 border-dashed border-[#0A0C08]/30 bg-[#F7F3EB] px-4 py-6 font-mono-code text-xs text-[#0A0C08]/60"
        >
          Archival photograph preserved in original offline vault{alt ? ` · ${alt}` : ''}
        </span>
        {alt && (
          <span className="block mt-2 font-mono-code text-[11px] font-bold text-[#0A0C08]/65">
            {alt}
          </span>
        )}
      </span>
    );
  },
  a: ({ href, children }) => {
    if (href && /\.(mp3|m4a|wav|ogg)(\?.*)?$/i.test(href)) {
      const resolved = resolveMediaUrl(href);
      return (
        <span className="block my-5 border-2 border-[#0A0C08] bg-[#F7F3EB] p-4 space-y-2.5 not-italic">
          <span className="flex items-center justify-between gap-3 font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
            <span>{children}</span>
            <span className="text-[#F21B0D] shrink-0">AUDIO</span>
          </span>
          <audio
            controls
            preload="metadata"
            src={resolved}
            className="w-full h-10 block"
          />
        </span>
      );
    }
    if (href && /\.(mp4|webm|mov)(\?.*)?$/i.test(href)) {
      const resolved = resolveMediaUrl(href);
      return (
        <span className="block my-6 border-2 border-[#0A0C08] bg-[#0A0C08] p-2 space-y-2 not-italic">
          <video
            controls
            playsInline
            preload="metadata"
            src={resolved}
            className="w-full h-auto max-h-[540px] block bg-[#0A0C08]"
          />
          <span className="block px-1 pb-1 font-mono-code text-[11px] font-bold text-[#FFFFFF]/80">
            {children}
          </span>
        </span>
      );
    }
    return (
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="text-[#F21B0D] font-bold underline decoration-[#F21B0D]/45 underline-offset-4 hover:decoration-[#F21B0D] transition-colors"
      >
        {children}
      </a>
    );
  },
  blockquote: ({ children }) => (
    <blockquote className="my-8 p-5 sm:p-7 border-2 border-[#0A0C08] bg-[#F21B0D] font-display italic font-bold text-xl sm:text-3xl text-[#0A0C08] leading-snug">
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="list-disc pl-6 space-y-2.5 marker:text-[#F21B0D]">{children}</ul>
  ),
  ol: ({ children }) => (
    <ol className="list-decimal pl-6 space-y-2.5 marker:text-[#0A0C08] font-bold tabular-nums">
      {children}
    </ol>
  ),
  hr: () => <hr className="my-10 border-t-2 border-[#0A0C08]" />,
  code: ({ className, children, ...props }) => {
    const isBlock =
      Boolean(className?.includes('language-')) || String(children).includes('\n');
    if (isBlock) {
      return (
        <code
          className={`font-mono-code text-[13px] leading-relaxed ${className || ''}`}
          {...props}
        >
          {children}
        </code>
      );
    }
    return (
      <code
        className="font-mono-code text-[0.85em] px-1.5 py-0.5 bg-[#0A0C08]/8 text-[#F21B0D] border border-[#0A0C08]/25"
        {...props}
      >
        {children}
      </code>
    );
  },
  pre: ({ children }) => (
    <pre className="my-7 p-4 sm:p-5 overflow-x-auto bg-[#0A0C08] text-[#FFFFFF] border-2 border-[#0A0C08] text-sm">
      {children}
    </pre>
  ),
  table: ({ children }) => (
    <div className="my-8 overflow-x-auto border-2 border-[#0A0C08] bg-[#FFFFFF]">
      <table className="w-full border-collapse text-left font-sans-ui text-sm sm:text-[15px] leading-snug">
        {children}
      </table>
    </div>
  ),
  thead: ({ children }) => (
    <thead className="bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs uppercase font-bold">
      {children}
    </thead>
  ),
  tbody: ({ children }) => (
    <tbody className="divide-y divide-[#0A0C08]/20">{children}</tbody>
  ),
  tr: ({ children }) => <tr className="align-top">{children}</tr>,
  th: ({ children }) => (
    <th className="px-4 py-3 border-r border-[#FFFFFF]/15 last:border-r-0 whitespace-nowrap">
      {children}
    </th>
  ),
  td: ({ children }) => (
    <td className="px-4 py-3 border-r border-[#0A0C08]/12 last:border-r-0 text-[#0A0C08]/90 tabular-nums">
      {children}
    </td>
  ),
};

const MarkdownProseBlock = memo(function MarkdownProseBlock({
  markdown,
  bodyFontClass,
}: {
  markdown: string;
  bodyFontClass: string;
}) {
  return (
    <div className={`editorial-prose space-y-6 text-[#0A0C08]/92 ${bodyFontClass}`}>
      <ReactMarkdown remarkPlugins={REMARK_PLUGINS} components={MARKDOWN_COMPONENTS}>
        {markdown || '*This markdown file has no body text yet.*'}
      </ReactMarkdown>
    </div>
  );
});

export function DispatchDetailPage({
  post,
  allPosts,
  backLabel,
  onBack,
  onOpenArchive,
  onOpenShortener,
  onOpenQuickNotes,
  onSelectPost,
}: DispatchDetailPageProps) {
  const [fontPair, setFontPair] = useState<FontPair>('editorial');
  const [bilingualView, setBilingualView] = useState<BilingualView>('en');
  const [copied, setCopied] = useState(false);
  const progressBarRef = useRef<HTMLDivElement>(null);

  const hasBilingualScenes = Boolean(post.bilingualScenes && post.bilingualScenes.length > 0);

  const { indexNum, prevPost, nextPost } = useMemo(() => {
    const idx = allPosts.findIndex((p) => p.id === post.id);
    return {
      indexNum: idx >= 0 ? idx + 1 : 1,
      prevPost: idx > 0 ? allPosts[idx - 1] : null,
      nextPost: idx >= 0 && idx < allPosts.length - 1 ? allPosts[idx + 1] : null,
    };
  }, [allPosts, post.id]);

  useEffect(() => {
    window.scrollTo({ top: 0, behavior: 'auto' });
    if (progressBarRef.current) {
      progressBarRef.current.style.transform = 'scaleX(0)';
    }
    setBilingualView('en');
  }, [post.id]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      const ratio = scrollable <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / scrollable));
      if (progressBarRef.current) {
        progressBarRef.current.style.transform = `scaleX(${ratio})`;
      }
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener('scroll', onScroll);
  }, [post.id]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement) return;
      if (e.key === 'Escape') {
        onBack();
      } else if (e.key === 'ArrowLeft' && prevPost) {
        onSelectPost(prevPost);
      } else if (e.key === 'ArrowRight' && nextPost) {
        onSelectPost(nextPost);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onBack, onSelectPost, prevPost, nextPost]);

  const knownCodes = useMemo(() => new Set(allPosts.map((p) => p.shortCode)), [allPosts]);
  const shortUrl = useMemo(
    () => buildShortPostUrl(post.shortCode, knownCodes),
    [post.shortCode, knownCodes]
  );
  const xShareHref = useMemo(
    () =>
      `https://x.com/intent/tweet?text=${encodeURIComponent(post.title)}&url=${encodeURIComponent(shortUrl)}`,
    [post.title, shortUrl]
  );

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2400);
    } catch {
      // Ignore clipboard failure
    }
  };

  const titleClass =
    fontPair === 'sans'
      ? 'font-sans-ui font-black uppercase tracking-[-0.055em]'
      : 'font-display italic font-black tracking-[-0.03em]';

  const bodyFontClass =
    fontPair === 'sans'
      ? 'font-sans-ui text-[17px] sm:text-[18px] leading-[1.72]'
      : 'font-display text-[19px] sm:text-[21px] leading-[1.78]';

  const singleColumnContent = useMemo(() => {
    if (!hasBilingualScenes) return post.content;
    if (bilingualView === 'ta' && post.tamilContent) return post.tamilContent;
    if (bilingualView === 'en' && post.englishContent) return post.englishContent;
    return post.content;
  }, [hasBilingualScenes, bilingualView, post]);

  const singleColumnHeadings = useMemo(() => {
    if (!hasBilingualScenes) return post.headings;
    return post.headings.filter((h) => {
      const hasTamil = /[\u0B80-\u0BFF]/.test(h.text);
      if (bilingualView === 'ta') return hasTamil;
      if (bilingualView === 'en') return !hasTamil;
      return true;
    });
  }, [hasBilingualScenes, bilingualView, post.headings]);

  return (
    <motion.div
      key={post.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full relative bg-[#FFFFFF] text-[#0A0C08]"
    >
      {/* Top Sticky Breadcrumb & Reading Progress */}
      <div className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-10 h-12 flex items-center justify-between gap-4 font-mono-code text-xs font-bold">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="editorial-link inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F21B0D]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>

            <span aria-hidden="true" className="text-[#0A0C08]/35 hidden sm:inline">
              /
            </span>

            <button
              type="button"
              onClick={onOpenArchive}
              className="hidden sm:inline-block text-[#0A0C08] hover:text-[#F21B0D] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Archive ({allPosts.length})
            </button>

            {onOpenShortener && (
              <>
                <span aria-hidden="true" className="text-[#0A0C08]/35 hidden sm:inline">
                  /
                </span>
                <button
                  type="button"
                  onClick={onOpenShortener}
                  className="hidden sm:inline-block text-[#0A0C08] hover:text-[#F21B0D] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Shortener
                </button>
              </>
            )}

            {onOpenQuickNotes && (
              <>
                <span aria-hidden="true" className="text-[#0A0C08]/35 hidden sm:inline">
                  /
                </span>
                <button
                  type="button"
                  onClick={onOpenQuickNotes}
                  className="hidden sm:inline-block text-[#0A0C08] hover:text-[#F21B0D] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
                >
                  Quick Notes
                </button>
              </>
            )}
          </div>

          <div className="flex items-center gap-4 shrink-0 tabular-nums">
            {hasBilingualScenes && (
              <div
                className="hidden md:inline-flex border border-[#0A0C08] font-mono-code text-[11px]"
                role="tablist"
                aria-label="Translation layout"
              >
                {(
                  [
                    { id: 'en', label: 'English' },
                    { id: 'parallel', label: 'Tamil ⇄ English' },
                    { id: 'ta', label: 'தமிழ்' },
                  ] as const
                ).map((tab, idx) => (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={bilingualView === tab.id}
                    onClick={() => setBilingualView(tab.id)}
                    className={`px-2.5 py-1 uppercase font-bold cursor-pointer whitespace-nowrap transition-colors ${
                      idx > 0 ? 'border-l border-[#0A0C08]' : ''
                    } ${
                      bilingualView === tab.id
                        ? 'bg-[#0A0C08] text-[#FFFFFF]'
                        : 'bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#0A0C08]/8'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            )}

            <span className="text-[#0A0C08]">
              {String(indexNum).padStart(2, '0')} / {String(allPosts.length).padStart(2, '0')}
            </span>
            {post.githubUrl && (
              <a
                href={post.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1 text-[#0A0C08] hover:text-[#F21B0D] transition-colors"
              >
                <span>.md</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div aria-hidden="true" className="h-[3px] w-full bg-transparent">
          <div
            ref={progressBarRef}
            className="h-full bg-[#F21B0D] origin-left transition-transform duration-100 ease-out"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>

      {/* HERO SWISS POSTER HEADER */}
      <header className="w-full bg-[#F21B0D] text-[#0A0C08] border-b-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 pt-10 sm:pt-14 pb-10 sm:pb-14 grid grid-cols-1 lg:grid-cols-12 gap-8 items-end">
          <div className="lg:col-span-10 space-y-6">
            <div className="flex flex-wrap items-center gap-5">
              <span
                className="font-sans-ui font-black text-6xl sm:text-8xl leading-none tabular-nums select-none"
                style={{ color: 'transparent', WebkitTextStroke: '2px #0A0C08' }}
              >
                {post.episode ? `E${String(post.episode).padStart(2, '0')}` : String(indexNum).padStart(2, '0')}
              </span>
              <div className="flex flex-wrap items-center gap-3 font-mono-code text-xs font-bold uppercase text-[#0A0C08] tabular-nums">
                {post.series && (
                  <span className="bg-[#0A0C08] text-[#FFFFFF] px-2.5 py-1">
                    Series · {post.series}
                  </span>
                )}
                <span className="bg-[#0A0C08] text-[#F21B0D] px-2.5 py-1">{post.shelf}</span>
                <span>{post.displayDate}</span>
                <span aria-hidden="true">·</span>
                <span>{post.readingTimeMinutes} min read</span>
                <span aria-hidden="true">·</span>
                <span>{post.wordCount.toLocaleString()} words</span>
              </div>
            </div>

            <h1
              className={`${titleClass} text-[clamp(2.6rem,6.6vw,5.8rem)] leading-[0.88] text-balance-head text-[#0A0C08]`}
            >
              {post.title}
            </h1>

            <p className="font-display italic font-bold text-2xl sm:text-3xl text-[#0A0C08]/90 max-w-4xl leading-snug">
              {post.excerpt}
            </p>
          </div>

          {/* Vertical Rotated Date Spine + Downward Arrow Shaft */}
          <div className="hidden lg:flex lg:col-span-2 flex-col items-end justify-between h-full min-h-[210px]">
            <span
              className="font-sans-ui font-black uppercase text-xl tracking-[-0.02em] text-[#0A0C08] select-none"
              style={{ writingMode: 'vertical-rl' }}
            >
              {post.date}
            </span>
            <div className="flex flex-col items-center pr-2 flex-1 pt-4">
              <div className="w-[2px] flex-1 bg-[#0A0C08]" />
              <svg viewBox="0 0 18 14" className="w-4 h-3.5 text-[#0A0C08] -mt-[1px]" fill="none" aria-hidden="true">
                <path d="M1.5 2 L9 12 L16.5 2" stroke="currentColor" strokeWidth="2.2" />
              </svg>
            </div>
          </div>
        </div>
      </header>

      {/* BILINGUAL TRANSLATION BAR (VISIBLE ON ALL SCREENS FOR SERIES / BILINGUAL ESSAYS) */}
      {hasBilingualScenes && (
        <div className="w-full bg-[#0A0C08] text-[#FFFFFF] border-b-2 border-[#0A0C08]">
          <div className="max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-4 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-0.5">
              <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                Bilingual Scene-by-Scene Edition · {post.bilingualScenes!.length} Scenes
              </p>
              <p className="font-sans-ui text-xs sm:text-sm text-[#FFFFFF]/80">
                Read Pure Tamil and English translation side-by-side scene by scene, or switch to a single language.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 font-mono-code text-xs font-bold">
              {(
                [
                  { id: 'en', label: 'English Only' },
                  { id: 'parallel', label: 'Side by Side (தமிழ் ⇄ EN)' },
                  { id: 'ta', label: 'தமிழ் மட்டும்' },
                  ...(post.flowPack
                    ? [{ id: 'flow', label: `Flow 9:16 Pack (${post.flowPack.shots.length})` }]
                    : []),
                ] as { id: BilingualView; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setBilingualView(tab.id)}
                  className={`px-3.5 py-2 uppercase cursor-pointer whitespace-nowrap transition-colors ${
                    bilingualView === tab.id
                      ? 'bg-[#F21B0D] text-[#0A0C08]'
                      : 'border border-[#FFFFFF]/35 text-[#FFFFFF] hover:border-[#FFFFFF]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* READING SPREAD */}
      {post.flowPack && bilingualView === 'flow' ? (
        <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-10 sm:py-14">
          <FlowProductionPackSection pack={post.flowPack} episode={post.episode} />
        </div>
      ) : hasBilingualScenes && bilingualView === 'parallel' ? (
        <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-10 sm:py-14 space-y-12">
          {/* Compact Top Spread Metadata + Ink Note */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b-2 border-[#0A0C08] pb-10">
            <div className="lg:col-span-4 border-2 border-[#0A0C08] bg-[#FFFFFF]">
              <div className="border-b-2 border-[#0A0C08] px-3 py-2 flex items-center justify-between font-mono-code text-[11px] font-bold bg-[#0A0C08] text-[#FFFFFF]">
                <span>UNFILTERED INK NOTE</span>
                <span className="tabular-nums">
                  {post.episode ? `EPISODE ${String(post.episode).padStart(2, '0')}` : `#${String(indexNum).padStart(2, '0')}`}
                </span>
              </div>
              <div className="p-3 bg-[#FFFFFF]">
                <PostInkSketchArtwork post={post} />
              </div>
            </div>

            <div className="lg:col-span-8 space-y-6">
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y-2 border-[#0A0C08] py-4 font-mono-code text-xs font-bold">
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Series</dt>
                  <dd className="mt-1 text-[#0A0C08]">{post.series || 'Standalone'}</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Published</dt>
                  <dd className="mt-1 tabular-nums">{post.displayDate}</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Scenes</dt>
                  <dd className="mt-1 tabular-nums text-[#F21B0D]">{post.bilingualScenes!.length} Scenes</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Reading Time</dt>
                  <dd className="mt-1 tabular-nums">{post.readingTimeMinutes} min</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs font-bold">
                  <button
                    type="button"
                    onClick={() => setFontPair((f) => (f === 'editorial' ? 'sans' : 'editorial'))}
                    className="px-4 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
                  >
                    Type: {fontPair === 'editorial' ? 'Serif' : 'Sans'}
                  </button>

                  <button
                    type="button"
                    onClick={handleCopy}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Short Link Copied' : 'Share Short Link'}</span>
                  </button>

                  <a
                    href={xShareHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors uppercase whitespace-nowrap shrink-0"
                  >
                    <span>Post on X</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>
                </div>

                <div className="font-mono-code text-xs font-bold text-[#0A0C08]/75 select-all truncate max-w-full">
                  {shortUrl}
                </div>
              </div>
            </div>
          </div>

          {/* Synchronized Scene-by-Scene Parallel Tamil / English Rows */}
          <div className="divide-y-2 divide-[#0A0C08]">
            {post.bilingualScenes!.map((scene, sIdx) => (
              <section
                key={`scene-${sIdx}`}
                className="py-10 first:pt-2 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start"
              >
                {/* Left Column: Pure Tamil */}
                <div className="lg:col-span-6 lg:pr-8 lg:border-r-2 lg:border-[#0A0C08]/20 space-y-4">
                  <div className="flex items-center justify-between font-mono-code text-[11px] font-bold uppercase text-[#F21B0D] border-b border-[#0A0C08]/15 pb-2">
                    <span>காட்சி {String(sIdx + 1).padStart(2, '0')} · தூய தமிழ்</span>
                    <span className="text-[#0A0C08]/50">TAMIL ORIGINAL</span>
                  </div>
                  <MarkdownProseBlock markdown={scene.ta} bodyFontClass={bodyFontClass} />
                </div>

                {/* Right Column: English Translation */}
                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between font-mono-code text-[11px] font-bold uppercase text-[#0A0C08] border-b border-[#0A0C08]/15 pb-2">
                    <span>SCENE {String(sIdx + 1).padStart(2, '0')} · ENGLISH</span>
                    <span className="text-[#0A0C08]/50">TRANSLATION</span>
                  </div>
                  <MarkdownProseBlock markdown={scene.en} bodyFontClass={bodyFontClass} />
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
          <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-8 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] pb-8 lg:pb-0 lg:pr-8">
            <div className="border-2 border-[#0A0C08] bg-[#FFFFFF]">
              <div className="border-b-2 border-[#0A0C08] px-3 py-2 flex items-center justify-between font-mono-code text-[11px] font-bold bg-[#0A0C08] text-[#FFFFFF]">
                <span>UNFILTERED INK NOTE</span>
                <span className="tabular-nums">#{String(indexNum).padStart(2, '0')}</span>
              </div>
              <div className="p-3 bg-[#FFFFFF]">
                <PostInkSketchArtwork post={post} />
              </div>
            </div>

            <dl className="divide-y-2 divide-[#0A0C08]/15 border-y-2 border-[#0A0C08] font-mono-code text-xs font-bold">
              {post.series && (
                <div className="py-2.5 flex justify-between gap-4">
                  <dt className="text-[#0A0C08]/60 uppercase">Series</dt>
                  <dd className="text-right text-[#0A0C08]">{post.series}</dd>
                </div>
              )}
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Published</dt>
                <dd className="tabular-nums text-right">{post.displayDate}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Collection</dt>
                <dd className="text-right text-[#F21B0D]">{post.shelf}</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Reading Time</dt>
                <dd className="tabular-nums text-right">{post.readingTimeMinutes} minutes</dd>
              </div>
              <div className="py-2.5 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Word Count</dt>
                <dd className="tabular-nums text-right">{post.wordCount.toLocaleString()}</dd>
              </div>
            </dl>

            {singleColumnHeadings.length > 0 && (
              <div className="space-y-3 pt-1">
                <p className="font-sans-ui font-black uppercase text-sm tracking-tight text-[#0A0C08]">
                  In This Dispatch
                </p>
                <nav aria-label="Essay sections" className="space-y-2 text-xs font-mono-code font-bold">
                  {singleColumnHeadings.slice(0, 12).map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={`block hover:text-[#F21B0D] transition-colors text-[#0A0C08]/75 ${
                        h.level === 2 ? 'pl-3' : h.level === 3 ? 'pl-6' : ''
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            <div className="space-y-3 pt-2">
              <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs font-bold">
                <button
                  type="button"
                  onClick={() => setFontPair((f) => (f === 'editorial' ? 'sans' : 'editorial'))}
                  className="px-4 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
                >
                  Type: {fontPair === 'editorial' ? 'Serif' : 'Sans'}
                </button>

                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Short Link Copied' : 'Share Short Link'}</span>
                </button>

                <a
                  href={xShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors uppercase whitespace-nowrap shrink-0"
                >
                  <span>Post on X</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              <p className="font-mono-code text-[11px] font-bold text-[#0A0C08]/65 select-all truncate">
                {shortUrl}
              </p>
            </div>
          </aside>

          <article className="lg:col-span-8 space-y-12">
            <div className="max-w-[760px]">
              <MarkdownProseBlock markdown={singleColumnContent} bodyFontClass={bodyFontClass} />
            </div>

            {post.flowPack && (
              <div className="max-w-prose border-2 border-[#0A0C08] bg-[#F5F5F0] p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <p className="font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                    Embedded Production Blueprint
                  </p>
                  <p className="font-sans-ui font-bold text-sm sm:text-base text-[#0A0C08]">
                    9:16 Google Flow Art-Cinema Pack ({post.flowPack.shots.length} Shots + Voiceover)
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setBilingualView('flow');
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="px-4 py-2.5 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] font-mono-code text-xs font-bold uppercase cursor-pointer transition-colors"
                >
                  Open Flow Pack →
                </button>
              </div>
            )}
          </article>
        </div>
      )}

      {/* PREV / NEXT MONUMENTAL CONTINUATION BAND */}
      <section className="w-full bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-10 py-14 space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {prevPost ? (
              <button
                type="button"
                onClick={() => onSelectPost(prevPost)}
                className="group text-left space-y-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous Essay</span>
                </span>
                <p className="font-sans-ui font-black uppercase tracking-[-0.04em] leading-[0.92] text-3xl sm:text-5xl text-[#FFFFFF] group-hover:text-[#F21B0D] transition-colors">
                  {prevPost.title}
                </p>
              </button>
            ) : (
              <div />
            )}

            {nextPost ? (
              <button
                type="button"
                onClick={() => onSelectPost(nextPost)}
                className="group text-left md:text-right space-y-2 cursor-pointer"
              >
                <span className="inline-flex items-center md:justify-end gap-2 font-mono-code text-xs font-bold uppercase text-[#F21B0D] w-full">
                  <span>Next Essay</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <p className="font-sans-ui font-black uppercase tracking-[-0.04em] leading-[0.92] text-3xl sm:text-5xl text-[#FFFFFF] group-hover:text-[#F21B0D] transition-colors">
                  {nextPost.title}
                </p>
              </button>
            ) : (
              <div />
            )}
          </div>

          <div className="pt-8 border-t border-[#FFFFFF]/20 flex flex-wrap items-center justify-between gap-4 font-mono-code text-xs font-bold uppercase">
            <button type="button" onClick={onBack} className="editorial-link cursor-pointer hover:text-[#F21B0D]">
              <span>{backLabel}</span>
            </button>

            <button
              type="button"
              onClick={onOpenArchive}
              className="px-4 py-2 bg-[#F21B0D] text-[#0A0C08] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
            >
              <span>Explore All {allPosts.length} Essays &rarr;</span>
            </button>
          </div>

          <MockPoetExploreStrip compact />
        </div>
      </section>
    </motion.div>
  );
}
