import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { type ReactNode, memo, useEffect, useMemo, useRef, useState } from 'react';
import ReactMarkdown, { type Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { BlogPost } from '../types/blog.ts';
import { buildShortPostUrl } from '../lib/shortCode.ts';
import { PostInkSketchArtwork } from './PostInkSketchPopup.tsx';
import { FlowProductionPackSection } from './FlowProductionPackSection.tsx';
import { CoastalRouteMap } from './CoastalRouteMap.tsx';
import { CoastalPlaceNameGenerator } from './CoastalPlaceNameGenerator.tsx';

interface DispatchDetailPageProps {
  post: BlogPost;
  allPosts: BlogPost[];
  backLabel: string;
  onBack: () => void;
  onOpenArchive: () => void;
  onSelectPost: (post: BlogPost) => void;
}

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

function InsightTerm({ label, note }: { label: ReactNode; note: string }) {
  const [open, setOpen] = useState(false);

  return (
    <span
      className="relative inline-block"
      onMouseEnter={() => setOpen(true)}
      onMouseLeave={() => setOpen(false)}
    >
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        onFocus={() => setOpen(true)}
        onBlur={() => setOpen(false)}
        aria-expanded={open}
        className="inline font-semibold text-[#0A0C08] underline decoration-dotted decoration-[#C93322] decoration-2 underline-offset-4 hover:text-[#C93322] cursor-help transition-colors"
      >
        {label}
      </button>
      {open && (
        <span
          role="tooltip"
          className="absolute left-1/2 -translate-x-1/2 bottom-full mb-2 w-64 max-w-[82vw] z-40 border-2 border-[#0A0C08] bg-[#F8F6F0] px-3 py-2 text-left font-mono-code text-[11px] leading-snug font-normal text-[#0A0C08] shadow-[3px_3px_0_#0A0C08]"
        >
          {note}
        </span>
      )}
    </span>
  );
}

const TITLE_FONT_CLASS = 'font-sans-ui font-black uppercase tracking-[-0.045em]';
const BODY_FONT_CLASS = 'font-sans-ui text-[17px] sm:text-[18px] leading-[1.72]';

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
  a: ({ href, title, children }) => {
    if (href === '#insight' && title) {
      return <InsightTerm label={children} note={title} />;
    }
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
    <blockquote className="my-8 p-5 sm:p-7 border-2 border-[#0A0C08] bg-[#F21B0D] font-sans-ui font-bold text-lg sm:text-2xl text-[#0A0C08] leading-snug">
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

const MarkdownProseBlock = memo(function MarkdownProseBlock({ markdown }: { markdown: string }) {
  const segments = useMemo(() => {
    const raw = markdown || '*This post has no body text yet.*';
    return raw.split(/(<!--\s*(?:TRIP_ROUTE_MAP|PLACE_NAME_GENERATOR)\s*-->)/g);
  }, [markdown]);

  return (
    <div className={`editorial-prose space-y-6 text-[#0A0C08]/92 ${BODY_FONT_CLASS}`}>
      {segments.map((segment, idx) => {
        const trimmed = segment.trim();
        if (!trimmed) return null;
        if (/^<!--\s*TRIP_ROUTE_MAP\s*-->$/.test(trimmed)) {
          return <CoastalRouteMap key={`map-${idx}`} />;
        }
        if (/^<!--\s*PLACE_NAME_GENERATOR\s*-->$/.test(trimmed)) {
          return <CoastalPlaceNameGenerator key={`gen-${idx}`} />;
        }
        return (
          <ReactMarkdown
            key={`md-${idx}`}
            remarkPlugins={REMARK_PLUGINS}
            components={MARKDOWN_COMPONENTS}
          >
            {segment}
          </ReactMarkdown>
        );
      })}
    </div>
  );
});

export function DispatchDetailPage({
  post,
  allPosts,
  backLabel,
  onBack,
  onOpenArchive,
  onSelectPost,
}: DispatchDetailPageProps) {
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
      transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full relative bg-[#FFFFFF] text-[#0A0C08]"
    >
      {/* Focused Sticky Reading Bar */}
      <div className="sticky top-0 z-30 bg-[#FFFFFF]/95 backdrop-blur-sm border-b-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-10 h-12 flex items-center justify-between gap-4 font-mono-code text-xs font-bold">
          <button
            type="button"
            onClick={onBack}
            className="editorial-link inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F21B0D]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>{backLabel}</span>
          </button>

          <span className="text-[#0A0C08] tabular-nums shrink-0">
            {String(indexNum).padStart(2, '0')} / {String(allPosts.length).padStart(2, '0')}
          </span>
        </div>

        <div aria-hidden="true" className="h-[3px] w-full bg-transparent">
          <div
            ref={progressBarRef}
            className="h-full bg-[#F21B0D] origin-left transition-transform duration-100 ease-out"
            style={{ transform: 'scaleX(0)' }}
          />
        </div>
      </div>

      {/* HERO TITLE BAND (Collection & Title Only — Details Live Once in the Left Rail) */}
      <header className="w-full bg-[#F21B0D] text-[#0A0C08] border-b-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 pt-9 sm:pt-12 pb-9 sm:pb-12 space-y-5">
          <div className="flex flex-wrap items-center gap-4">
            <span
              className="font-sans-ui font-black text-5xl sm:text-7xl leading-none tabular-nums select-none"
              style={{ color: 'transparent', WebkitTextStroke: '2px #0A0C08' }}
            >
              {post.episode ? `E${String(post.episode).padStart(2, '0')}` : String(indexNum).padStart(2, '0')}
            </span>
            <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
              {post.series && (
                <span className="bg-[#0A0C08] text-[#FFFFFF] px-2.5 py-1">
                  {post.series}
                </span>
              )}
              <span className="bg-[#0A0C08] text-[#F21B0D] px-2.5 py-1">{post.shelf}</span>
            </div>
          </div>

          <h1
            className={`${TITLE_FONT_CLASS} text-[clamp(2.2rem,5.8vw,4.9rem)] leading-[0.92] text-balance-head text-[#0A0C08] max-w-5xl`}
          >
            {post.title}
          </h1>

          {post.excerpt && (
            <p className="font-sans-ui font-medium text-lg sm:text-xl text-[#0A0C08]/90 max-w-3xl leading-relaxed">
              {post.excerpt}
            </p>
          )}
        </div>
      </header>

      {/* SINGLE BILINGUAL SWITCH BAR (FOR BILINGUAL / SERIES POSTS ONLY) */}
      {hasBilingualScenes && (
        <div className="w-full bg-[#0A0C08] text-[#FFFFFF] border-b-2 border-[#0A0C08]">
          <div className="max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-3 flex flex-wrap items-center justify-between gap-3">
            <span className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
              {post.bilingualScenes!.length} Bilingual Scenes
            </span>

            <div
              className="flex flex-wrap items-center gap-2 font-mono-code text-xs font-bold"
              role="tablist"
              aria-label="Reading view"
            >
              {(
                [
                  { id: 'en', label: 'English' },
                  { id: 'parallel', label: 'தமிழ் ⇄ EN' },
                  { id: 'ta', label: 'தமிழ்' },
                  ...(post.flowPack
                    ? [{ id: 'flow', label: `Flow Pack (${post.flowPack.shots.length})` }]
                    : []),
                ] as { id: BilingualView; label: string }[]
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={bilingualView === tab.id}
                  onClick={() => setBilingualView(tab.id)}
                  className={`px-3.5 py-1.5 uppercase cursor-pointer whitespace-nowrap transition-colors ${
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
        <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-10 sm:py-14 space-y-10">
          {/* Compact Top Spread Metadata & Share */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center border-b-2 border-[#0A0C08] pb-8">
            <div className="lg:col-span-3 border-2 border-[#0A0C08] p-2.5 bg-[#FFFFFF]">
              <PostInkSketchArtwork post={post} />
            </div>

            <div className="lg:col-span-9 space-y-5">
              <dl className="grid grid-cols-2 sm:grid-cols-4 gap-4 border-y-2 border-[#0A0C08] py-3.5 font-mono-code text-xs font-bold">
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Published</dt>
                  <dd className="mt-1 tabular-nums">{post.displayDate}</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Scenes</dt>
                  <dd className="mt-1 tabular-nums text-[#F21B0D]">{post.bilingualScenes!.length}</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Reading Time</dt>
                  <dd className="mt-1 tabular-nums">{post.readingTimeMinutes} min</dd>
                </div>
                <div>
                  <dt className="text-[#0A0C08]/55 uppercase">Words</dt>
                  <dd className="mt-1 tabular-nums">{post.wordCount.toLocaleString()}</dd>
                </div>
              </dl>

              <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs font-bold">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
                >
                  {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
                </button>

                <a
                  href={xShareHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors uppercase whitespace-nowrap shrink-0"
                >
                  <span>Share on X</span>
                  <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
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
                <div className="lg:col-span-6 lg:pr-8 lg:border-r-2 lg:border-[#0A0C08]/20 space-y-4">
                  <div className="flex items-center justify-between font-mono-code text-[11px] font-bold uppercase text-[#F21B0D] border-b border-[#0A0C08]/15 pb-2">
                    <span>காட்சி {String(sIdx + 1).padStart(2, '0')} · தமிழ்</span>
                  </div>
                  <MarkdownProseBlock markdown={scene.ta} />
                </div>

                <div className="lg:col-span-6 space-y-4">
                  <div className="flex items-center justify-between font-mono-code text-[11px] font-bold uppercase text-[#0A0C08] border-b border-[#0A0C08]/15 pb-2">
                    <span>SCENE {String(sIdx + 1).padStart(2, '0')} · ENGLISH</span>
                  </div>
                  <MarkdownProseBlock markdown={scene.en} />
                </div>
              </section>
            ))}
          </div>
        </div>
      ) : (
        <div className="relative z-10 max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] px-5 sm:px-10 py-10 sm:py-14 grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-12 items-start">
          {/* Independently Scrollable Left Sidebar (data-lenis-prevent allows native wheel scrolling) */}
          <aside
            data-lenis-prevent
            className="lg:col-span-4 lg:sticky lg:top-16 lg:max-h-[calc(100dvh-4.5rem)] lg:overflow-y-auto overscroll-contain space-y-6 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] pb-8 lg:pb-6 lg:pr-8"
          >
            <div className="border-2 border-[#0A0C08] p-2.5 bg-[#FFFFFF]">
              <PostInkSketchArtwork post={post} />
            </div>

            <dl className="divide-y divide-[#0A0C08]/15 border-y-2 border-[#0A0C08] font-mono-code text-xs font-bold">
              {post.series && (
                <div className="py-2 flex justify-between gap-4">
                  <dt className="text-[#0A0C08]/60 uppercase">Series</dt>
                  <dd className="text-right text-[#0A0C08]">{post.series}</dd>
                </div>
              )}
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Published</dt>
                <dd className="tabular-nums text-right">{post.displayDate}</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Reading Time</dt>
                <dd className="tabular-nums text-right">{post.readingTimeMinutes} min</dd>
              </div>
              <div className="py-2 flex justify-between gap-4">
                <dt className="text-[#0A0C08]/60 uppercase">Words</dt>
                <dd className="tabular-nums text-right">{post.wordCount.toLocaleString()}</dd>
              </div>
            </dl>

            {singleColumnHeadings.length > 0 && (
              <div className="space-y-2.5">
                <p className="font-sans-ui font-black uppercase text-xs tracking-wide text-[#0A0C08]">
                  In This Post
                </p>
                <nav aria-label="Essay sections" className="space-y-2 text-xs font-mono-code font-bold">
                  {singleColumnHeadings.map((h) => (
                    <a
                      key={h.id}
                      href={`#${h.id}`}
                      className={`block hover:text-[#F21B0D] transition-colors text-[#0A0C08]/75 leading-snug ${
                        h.level === 2 ? 'pl-3' : h.level === 3 ? 'pl-6' : ''
                      }`}
                    >
                      {h.text}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs font-bold pt-1">
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#0A0C08] bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D] transition-colors cursor-pointer uppercase whitespace-nowrap shrink-0"
              >
                {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copied ? 'Link Copied' : 'Copy Link'}</span>
              </button>

              <a
                href={xShareHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-4 py-2 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors uppercase whitespace-nowrap shrink-0"
              >
                <span>Share on X</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            </div>
          </aside>

          <article className="lg:col-span-8">
            <div className="max-w-[760px]">
              <MarkdownProseBlock markdown={singleColumnContent} />
            </div>
          </article>
        </div>
      )}

      {/* PREV / NEXT CONTINUATION BAND */}
      <section className="w-full bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
        <div className="max-w-[1600px] mx-auto px-5 sm:px-10 py-12 space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            {prevPost ? (
              <button
                type="button"
                onClick={() => onSelectPost(prevPost)}
                className="group text-left space-y-2 cursor-pointer"
              >
                <span className="inline-flex items-center gap-2 font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Previous</span>
                </span>
                <p className="font-sans-ui font-black uppercase tracking-[-0.035em] leading-[0.95] text-2xl sm:text-4xl text-[#FFFFFF] group-hover:text-[#F21B0D] transition-colors">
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
                  <span>Next</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </span>
                <p className="font-sans-ui font-black uppercase tracking-[-0.035em] leading-[0.95] text-2xl sm:text-4xl text-[#FFFFFF] group-hover:text-[#F21B0D] transition-colors">
                  {nextPost.title}
                </p>
              </button>
            ) : (
              <div />
            )}
          </div>

          <div className="pt-6 border-t border-[#FFFFFF]/20 flex flex-wrap items-center justify-between gap-4 font-mono-code text-xs font-bold uppercase">
            <button type="button" onClick={onBack} className="editorial-link cursor-pointer hover:text-[#F21B0D]">
              <span>{backLabel}</span>
            </button>

            <button
              type="button"
              onClick={onOpenArchive}
              className="px-4 py-2 bg-[#F21B0D] text-[#0A0C08] hover:bg-[#FFFFFF] transition-colors cursor-pointer"
            >
              <span>All {allPosts.length} Posts &rarr;</span>
            </button>
          </div>
        </div>
      </section>
    </motion.div>
  );
}
