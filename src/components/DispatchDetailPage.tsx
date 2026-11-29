import { ArrowLeft, ArrowRight, ArrowUpRight, Check, Copy } from 'lucide-react';
import { motion } from 'motion/react';
import { type ReactNode, useEffect, useMemo, useState } from 'react';
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import type { BlogPost } from '../types/blog.ts';
import { PostInkSketchArtwork } from './PostInkSketchPopup.tsx';

interface DispatchDetailPageProps {
  post: BlogPost;
  allPosts: BlogPost[];
  backLabel: string;
  onBack: () => void;
  onOpenArchive: () => void;
  onSelectPost: (post: BlogPost) => void;
}

type FontPair = 'editorial' | 'sans';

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

export function DispatchDetailPage({
  post,
  allPosts,
  backLabel,
  onBack,
  onOpenArchive,
  onSelectPost,
}: DispatchDetailPageProps) {
  const [fontPair, setFontPair] = useState<FontPair>('editorial');
  const [copied, setCopied] = useState(false);
  const [scrollProgress, setScrollProgress] = useState(0);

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
    setScrollProgress(0);
  }, [post.id]);

  useEffect(() => {
    const onScroll = () => {
      const scrollable = document.documentElement.scrollHeight - window.innerHeight;
      setScrollProgress(
        scrollable <= 0 ? 1 : Math.min(1, Math.max(0, window.scrollY / scrollable))
      );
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

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard failure
    }
  };

  const titleClass =
    fontPair === 'sans'
      ? 'font-sans-ui font-bold tracking-[-0.03em]'
      : 'font-display tracking-tight';

  const bodyFontClass =
    fontPair === 'sans'
      ? 'font-sans-ui text-[17px] leading-[1.75]'
      : 'font-display text-[19px] sm:text-[20px] leading-[1.76]';

  return (
    <motion.div
      key={post.id}
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full relative bg-[#F7F3EB] text-[#0D2444]"
    >
      {/* Top Sticky Breadcrumb & Reading Progress */}
      <div className="sticky top-0 z-30 bg-[#F7F3EB]/95 backdrop-blur-sm border-b border-[#0D2444]/15">
        <div className="max-w-[1440px] mx-auto px-6 sm:px-10 h-12 flex items-center justify-between gap-4 font-mono-code text-xs">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBack}
              className="editorial-link inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer hover:text-[#C93322]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>{backLabel}</span>
            </button>

            <span aria-hidden="true" className="text-[#0D2444]/30 hidden sm:inline">
              /
            </span>

            <button
              type="button"
              onClick={onOpenArchive}
              className="hidden sm:inline-block text-[#0D4682] hover:text-[#C93322] whitespace-nowrap shrink-0 cursor-pointer transition-colors"
            >
              Archive ({allPosts.length})
            </button>
          </div>

          <div className="flex items-center gap-4 shrink-0 tabular-nums">
            <span className="text-[#0D2444]/65">
              {String(indexNum).padStart(2, '0')} / {String(allPosts.length).padStart(2, '0')}
            </span>
            {post.githubUrl && (
              <a
                href={post.githubUrl}
                target="_blank"
                rel="noreferrer"
                className="hidden md:inline-flex items-center gap-1 text-[#0D4682] hover:text-[#C93322] transition-colors"
              >
                <span>.md</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        <div aria-hidden="true" className="h-[2px] w-full bg-transparent">
          <div
            className="h-full bg-[#C93322] origin-left transition-transform duration-100 ease-out"
            style={{ transform: `scaleX(${scrollProgress})` }}
          />
        </div>
      </div>

      {/* HERO MONOGRAPH HEADER */}
      <header className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 pt-14 sm:pt-20 pb-12 sm:pb-16 border-b border-[#0D2444]/15 space-y-6">
        <div className="flex flex-wrap items-center gap-4">
          <span className="font-display italic text-4xl sm:text-5xl text-[#C93322] tabular-nums">
            {String(indexNum).padStart(2, '0')}
          </span>
          <div className="flex flex-wrap items-center gap-3 font-mono-code text-xs text-[#0D2444]/70 tabular-nums">
            <span className="text-[#0D4682]">{post.shelf}</span>
            <span aria-hidden="true">·</span>
            <span>{post.displayDate}</span>
            <span aria-hidden="true">·</span>
            <span>{post.readingTimeMinutes} min read</span>
          </div>
        </div>

        <h1
          className={`${titleClass} text-[clamp(2.8rem,6.5vw,5.4rem)] leading-[0.95] text-balance-head max-w-5xl text-[#0D2444]`}
        >
          {post.title}
        </h1>

        <p className="font-display italic text-xl sm:text-2xl text-[#0D4682] max-w-3xl leading-snug">
          {post.excerpt}
        </p>
      </header>

      {/* READING SPREAD */}
      <div className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <aside className="lg:col-span-4 lg:sticky lg:top-20 space-y-8 border-b lg:border-b-0 lg:border-r border-[#0D2444]/15 pb-8 lg:pb-0 lg:pr-8">
          <dl className="divide-y divide-[#0D2444]/12 font-mono-code text-xs">
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#0D2444]/60">Published</dt>
              <dd className="tabular-nums text-right">{post.displayDate}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#0D2444]/60">Collection</dt>
              <dd className="text-right text-[#0D4682]">{post.shelf}</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#0D2444]/60">Reading Time</dt>
              <dd className="tabular-nums text-right">{post.readingTimeMinutes} minutes</dd>
            </div>
            <div className="py-2.5 flex justify-between gap-4">
              <dt className="text-[#0D2444]/60">Word Count</dt>
              <dd className="tabular-nums text-right">{post.wordCount.toLocaleString()}</dd>
            </div>
          </dl>

          {post.headings.length > 0 && (
            <div className="space-y-3 pt-2">
              <p className="font-mono-code text-xs text-[#0D4682]">
                In This Dispatch
              </p>
              <nav aria-label="Essay sections" className="space-y-2 text-xs">
                {post.headings.slice(0, 10).map((h) => (
                  <a
                    key={h.id}
                    href={`#${h.id}`}
                    className={`block hover:text-[#C93322] transition-colors text-[#0D2444]/75 ${
                      h.level === 2 ? 'pl-3' : h.level === 3 ? 'pl-6' : ''
                    }`}
                  >
                    {h.text}
                  </a>
                ))}
              </nav>
            </div>
          )}

          <div className="border-2 border-[#0B0D08] bg-[#FFFFFF] shadow-[5px_5px_0px_#0B0D08]">
            <div className="border-b-2 border-[#0B0D08] px-3 py-1.5 flex items-center justify-between font-mono-code text-[10px] font-bold bg-[#C4F800] text-[#0B0D08]">
              <span>UNFILTERED INK NOTE</span>
              <span className="tabular-nums">#{String(indexNum).padStart(2, '0')}</span>
            </div>
            <div className="p-2 bg-[#FFFFFF]">
              <PostInkSketchArtwork post={post} />
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-2 font-mono-code text-xs">
            <button
              type="button"
              onClick={() => setFontPair((f) => (f === 'editorial' ? 'sans' : 'editorial'))}
              className="px-3.5 py-2 border border-[#0D2444]/20 bg-[#EFECE3] text-[#0D2444] hover:border-[#C93322] hover:text-[#C93322] transition-colors cursor-pointer"
            >
              Type: {fontPair === 'editorial' ? 'Serif' : 'Sans'}
            </button>

            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 border border-[#0D2444]/20 bg-[#EFECE3] text-[#0D2444] hover:border-[#C93322] hover:text-[#C93322] transition-colors cursor-pointer"
            >
              {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>
          </div>
        </aside>

        <article className="lg:col-span-8">
          <div className={`editorial-prose max-w-prose space-y-6 text-[#0D2444]/92 ${bodyFontClass}`}>
            <ReactMarkdown
              remarkPlugins={[remarkGfm]}
              components={{
                h1: ({ children }) => (
                  <h2
                    id={slugifyNodeText(children)}
                    className={`${titleClass} text-3xl sm:text-4xl pt-8 pb-2 scroll-mt-20 text-[#0D2444]`}
                  >
                    {children}
                  </h2>
                ),
                h2: ({ children }) => (
                  <h2
                    id={slugifyNodeText(children)}
                    className={`${titleClass} text-2xl sm:text-3xl pt-8 pb-1 scroll-mt-20 text-[#0D2444]`}
                  >
                    {children}
                  </h2>
                ),
                h3: ({ children }) => (
                  <h3
                    id={slugifyNodeText(children)}
                    className={`${titleClass} text-xl pt-6 scroll-mt-20 text-[#0D2444]`}
                  >
                    {children}
                  </h3>
                ),
                p: ({ children }) => <p className="leading-[inherit]">{children}</p>,
                a: ({ href, children }) => (
                  <a
                    href={href}
                    target="_blank"
                    rel="noreferrer"
                    className="text-[#C93322] underline decoration-[#C93322]/45 underline-offset-4 hover:decoration-[#C93322] transition-colors"
                  >
                    {children}
                  </a>
                ),
                blockquote: ({ children }) => (
                  <blockquote className="my-10 p-6 sm:p-8 border border-[#0D2444]/16 bg-[#EFECE3] font-display italic text-2xl sm:text-3xl text-[#0D4682] leading-snug">
                    {children}
                  </blockquote>
                ),
                ul: ({ children }) => (
                  <ul className="list-disc pl-6 space-y-2.5 marker:text-[#C93322]">
                    {children}
                  </ul>
                ),
                ol: ({ children }) => (
                  <ol className="list-decimal pl-6 space-y-2.5 marker:text-[#0D4682] tabular-nums">
                    {children}
                  </ol>
                ),
                hr: () => <hr className="my-12 border-[#0D2444]/15" />,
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
                      className="font-mono-code text-[0.85em] px-1.5 py-0.5 bg-[#EFECE3] text-[#C93322] border border-[#0D2444]/12"
                      {...props}
                    >
                      {children}
                    </code>
                  );
                },
                pre: ({ children }) => (
                  <pre className="my-7 p-4 sm:p-5 overflow-x-auto bg-[#0C192C] text-[#F7F3EB] border border-[#0D2444]/20 text-sm">
                    {children}
                  </pre>
                ),
              }}
            >
              {post.content || '*This markdown file has no body text yet.*'}
            </ReactMarkdown>
          </div>
        </article>
      </div>

      {/* PREV / NEXT CONTINUATION */}
      <section className="relative z-10 max-w-[1440px] mx-auto px-6 sm:px-10 py-14 border-t border-[#0D2444]/15 space-y-10">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {prevPost ? (
            <button
              type="button"
              onClick={() => onSelectPost(prevPost)}
              className="group text-left space-y-2 cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 font-mono-code text-xs text-[#0D4682] group-hover:text-[#0D2444]">
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Previous Essay</span>
              </span>
              <p className="font-display italic text-2xl sm:text-3xl text-[#0D2444] group-hover:text-[#C93322] transition-colors">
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
              <span className="inline-flex items-center md:justify-end gap-2 font-mono-code text-xs text-[#0D4682] group-hover:text-[#0D2444] w-full">
                <span>Next Essay</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </span>
              <p className="font-display italic text-2xl sm:text-3xl text-[#0D2444] group-hover:text-[#C93322] transition-colors">
                {nextPost.title}
              </p>
            </button>
          ) : (
            <div />
          )}
        </div>

        <div className="pt-8 border-t border-[#0D2444]/15 flex flex-wrap items-center justify-between gap-4 font-mono-code text-xs">
          <button type="button" onClick={onBack} className="editorial-link cursor-pointer hover:text-[#C93322]">
            <span>{backLabel}</span>
          </button>

          <button
            type="button"
            onClick={onOpenArchive}
            className="editorial-link text-[#C93322] hover:text-[#0D2444] cursor-pointer"
          >
            <span>Explore All {allPosts.length} Essays →</span>
          </button>
        </div>
      </section>
    </motion.div>
  );
}
