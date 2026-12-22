import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  Copy,
  Link2,
  LogIn,
  LogOut,
  Pencil,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useEffect, useMemo, useState } from 'react';
import { auth, googleProvider } from '../lib/firebase.ts';
import { buildShortPostUrl } from '../lib/shortCode.ts';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';
import {
  NOTE_MAX,
  SHORT_CODE_MAX,
  TARGET_URL_MAX,
  TITLE_MAX,
  type ShortLinkRecord,
  createShortLink,
  deleteShortLink,
  normalizeTargetUrl,
  subscribeUserShortLinks,
  updateShortLink,
  validateCustomCode,
  validateTargetUrl,
} from '../lib/urlShortener.ts';

interface UrlShortenerPageProps {
  totalEssays: number;
  knownPostCodes: Set<string>;
  onBackToHome: () => void;
  onOpenArchive: () => void;
}

function formatShortenerError(err: unknown, fallback: string): string {
  const msg = err instanceof Error ? err.message : String(err || '');
  if (msg.includes('Missing or insufficient permissions') || msg.trim().startsWith('{')) {
    return 'Unable to save right now. Please sign in again and try once more.';
  }
  return msg || fallback;
}

function formatShortDate(ms: number): string {
  try {
    return new Date(ms).toISOString().slice(0, 10);
  } catch {
    return '';
  }
}

function getHostname(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, '');
  } catch {
    return url;
  }
}

export function UrlShortenerPage({
  totalEssays,
  knownPostCodes,
  onBackToHome,
  onOpenArchive,
}: UrlShortenerPageProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [links, setLinks] = useState<ShortLinkRecord[]>([]);
  const [linksLoading, setLinksLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const [rawUrl, setRawUrl] = useState('');
  const [customCode, setCustomCode] = useState('');
  const [title, setTitle] = useState('');
  const [note, setNote] = useState('');
  const [creating, setCreating] = useState(false);

  const [latestCreated, setLatestCreated] = useState<ShortLinkRecord | null>(null);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');

  const [editingCode, setEditingCode] = useState<string | null>(null);
  const [editUrl, setEditUrl] = useState('');
  const [editTitle, setEditTitle] = useState('');
  const [editNote, setEditNote] = useState('');
  const [savingEdit, setSavingEdit] = useState(false);

  const [confirmDeleteCode, setConfirmDeleteCode] = useState<string | null>(null);
  const [deletingCode, setDeletingCode] = useState<string | null>(null);

  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!authReady || !user) {
      setLinks([]);
      setLinksLoading(false);
      return;
    }

    setLinksLoading(true);
    const unsub = subscribeUserShortLinks(
      user.uid,
      (records) => {
        setLinks(records);
        setLinksLoading(false);
      },
      (err) => {
        setLinksLoading(false);
        setErrorMsg(formatShortenerError(err, 'Unable to load saved short links.'));
      }
    );
    return () => unsub();
  }, [authReady, user]);

  const allKnownCodes = useMemo(() => {
    const set = new Set<string>(knownPostCodes);
    for (const item of links) set.add(item.code);
    if (latestCreated) set.add(latestCreated.code);
    return set;
  }, [knownPostCodes, links, latestCreated]);

  const handleSignIn = async () => {
    setErrorMsg(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      console.error('Google sign-in failed:', err);
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        const host = typeof window !== 'undefined' ? window.location.hostname : 'this domain';
        setErrorMsg(
          `Sign-in is not enabled for ${host} in Firebase Authentication authorized domains yet.`
        );
      } else if (code === 'auth/popup-blocked') {
        setErrorMsg(
          'Your browser blocked the sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/operation-not-allowed') {
        setErrorMsg('Google sign-in is not enabled in Firebase Authentication for this project.');
      } else if (code === 'auth/network-request-failed') {
        setErrorMsg('Network error during sign-in. Please check your connection and try again.');
      } else if (code !== 'auth/popup-closed-by-user' && code !== 'auth/cancelled-popup-request') {
        setErrorMsg(
          code ? `Unable to sign in (${code}). Please try again.` : 'Unable to sign in right now. Please try again.'
        );
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    setErrorMsg(null);
    setLatestCreated(null);
    await signOut(auth);
  };

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!user) {
      await handleSignIn();
      return;
    }

    const normalized = normalizeTargetUrl(rawUrl);
    const urlErr = validateTargetUrl(normalized);
    if (urlErr) {
      setErrorMsg(urlErr);
      return;
    }

    const slugErr = validateCustomCode(customCode.trim(), knownPostCodes);
    if (slugErr) {
      setErrorMsg(slugErr);
      return;
    }

    setCreating(true);
    try {
      const created = await createShortLink({
        rawUrl: normalized,
        customCode: customCode.trim() || undefined,
        title: title.trim(),
        note: note.trim(),
        knownPostCodes,
      });
      setLatestCreated(created);
      setRawUrl('');
      setCustomCode('');
      setTitle('');
      setNote('');

      try {
        const shortUrl = buildShortPostUrl(created.code, allKnownCodes);
        await navigator.clipboard.writeText(shortUrl);
        setCopiedCode(created.code);
        window.setTimeout(() => {
          setCopiedCode((curr) => (curr === created.code ? null : curr));
        }, 2500);
      } catch {
        // Clipboard copy is optional
      }
    } catch (err) {
      setErrorMsg(formatShortenerError(err, 'Could not create short link.'));
    } finally {
      setCreating(false);
    }
  };

  const handleCopy = async (code: string) => {
    const shortUrl = buildShortPostUrl(code, allKnownCodes);
    try {
      await navigator.clipboard.writeText(shortUrl);
      setCopiedCode(code);
      window.setTimeout(() => {
        setCopiedCode((curr) => (curr === code ? null : curr));
      }, 2400);
    } catch {
      // Ignore clipboard failure
    }
  };

  const startEdit = (item: ShortLinkRecord) => {
    setErrorMsg(null);
    setEditingCode(item.code);
    setEditUrl(item.targetUrl);
    setEditTitle(item.title);
    setEditNote(item.note);
  };

  const handleSaveEdit = async (e: FormEvent, code: string) => {
    e.preventDefault();
    setErrorMsg(null);
    const normalized = normalizeTargetUrl(editUrl);
    const urlErr = validateTargetUrl(normalized);
    if (urlErr) {
      setErrorMsg(urlErr);
      return;
    }

    setSavingEdit(true);
    try {
      await updateShortLink({
        code,
        rawUrl: normalized,
        title: editTitle.trim(),
        note: editNote.trim(),
      });
      setEditingCode(null);
    } catch (err) {
      setErrorMsg(formatShortenerError(err, 'Could not update short link.'));
    } finally {
      setSavingEdit(false);
    }
  };

  const handleDelete = async (code: string) => {
    setErrorMsg(null);
    setDeletingCode(code);
    try {
      await deleteShortLink(code);
      if (latestCreated?.code === code) setLatestCreated(null);
      setConfirmDeleteCode(null);
    } catch (err) {
      setErrorMsg(formatShortenerError(err, 'Could not delete short link.'));
    } finally {
      setDeletingCode(null);
    }
  };

  const filteredLinks = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return links;
    return links.filter(
      (item) =>
        item.code.toLowerCase().includes(q) ||
        item.targetUrl.toLowerCase().includes(q) ||
        item.title.toLowerCase().includes(q) ||
        item.note.toLowerCase().includes(q)
    );
  }, [links, searchQuery]);

  const previewSlug = customCode.trim() || 'xxxx';
  const previewShortUrl = buildShortPostUrl(previewSlug, allKnownCodes);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full bg-[#FFFFFF] text-[#0A0C08] flex flex-col justify-between"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] flex-1 flex flex-col">
        {/* TOP NAVIGATION BAR */}
        <header className="px-5 sm:px-10 h-14 border-b-2 border-[#0A0C08] flex items-center justify-between gap-4 font-mono-code text-xs font-bold">
          <div className="flex items-center gap-4 min-w-0">
            <button
              type="button"
              onClick={onBackToHome}
              className="editorial-link inline-flex items-center gap-1.5 uppercase whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F21B0D]"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Back to Home</span>
            </button>

            <span aria-hidden="true" className="text-[#0A0C08]/35 hidden sm:inline">
              /
            </span>

            <button
              type="button"
              onClick={onOpenArchive}
              className="hidden sm:inline-block uppercase whitespace-nowrap shrink-0 cursor-pointer hover:text-[#F21B0D] transition-colors"
            >
              Archive ({totalEssays})
            </button>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {authReady && user ? (
              <div className="flex items-center gap-3">
                <span className="hidden md:inline text-[#0A0C08]/75 truncate max-w-[180px]">
                  {user.displayName || user.email}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border border-[#0A0C08] uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span>Sign Out</span>
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleSignIn}
                disabled={authBusy}
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 bg-[#0A0C08] text-[#FFFFFF] uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer whitespace-nowrap shrink-0 disabled:opacity-60"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authBusy ? 'Signing In...' : 'Sign In with Google'}</span>
              </button>
            )}
          </div>
        </header>

        {/* VERMILION SWISS MASTHEAD */}
        <section className="px-5 sm:px-10 py-8 sm:py-10 bg-[#F21B0D] text-[#0A0C08] border-b-2 border-[#0A0C08]">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-end">
            <div className="lg:col-span-8 space-y-2">
              <p className="font-mono-code text-xs font-bold uppercase tracking-wide text-[#0A0C08]/80">
                External Link Dispatch · Built for X.com &amp; GitHub Pages
              </p>
              <h1 className="leading-[0.86] select-none">
                <span className="block font-sans-ui font-black uppercase text-[clamp(2.8rem,7vw,6.2rem)] tracking-[-0.055em] text-[#0A0C08]">
                  SHORT LINKS
                </span>
                <span className="block font-display italic font-black text-[clamp(2rem,4.4vw,3.8rem)] tracking-tight text-[#0A0C08] mt-1">
                  shorten any website URL
                </span>
              </h1>
            </div>

            <div className="lg:col-span-4 font-sans-ui text-sm sm:text-base font-bold leading-snug text-[#0A0C08]/90">
              Paste any external blog post, essay, or reference URL to mint a permanent short link under this domain. Anyone clicking the short link gets redirected straight to the destination.
            </div>
          </div>
        </section>

        {/* SPLIT WORKSPACE: LEFT CREATE FORM + RIGHT SAVED LEDGER */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1 border-b-2 border-[#0A0C08]">
          {/* LEFT: CREATE SHORT LINK */}
          <section className="lg:col-span-5 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] p-5 sm:p-8 flex flex-col gap-6 bg-[#FFFFFF]">
            <div className="space-y-1">
              <h2 className="font-sans-ui font-black uppercase text-xl sm:text-2xl tracking-[-0.03em]">
                Create Short Link
              </h2>
              <p className="font-mono-code text-xs text-[#0A0C08]/70">
                Leave custom slug blank for an automatic 4-character code.
              </p>
            </div>

            {errorMsg && (
              <div
                role="alert"
                className="p-3.5 border-2 border-[#F21B0D] bg-[#F21B0D]/8 text-[#0A0C08] font-mono-code text-xs leading-relaxed flex items-start justify-between gap-3"
              >
                <span>{errorMsg}</span>
                <button
                  type="button"
                  onClick={() => setErrorMsg(null)}
                  aria-label="Dismiss error"
                  className="shrink-0 cursor-pointer hover:text-[#F21B0D]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            )}

            <form onSubmit={handleCreate} className="space-y-5">
              <div className="space-y-1.5">
                <label
                  htmlFor="shortener-target-url"
                  className="block font-mono-code text-xs font-bold uppercase"
                >
                  Destination Website URL *
                </label>
                <input
                  id="shortener-target-url"
                  type="text"
                  required
                  maxLength={TARGET_URL_MAX}
                  value={rawUrl}
                  onChange={(e) => setRawUrl(e.target.value)}
                  placeholder="https://anotherblog.com/2026/11/long-essay-title"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] font-mono-code text-xs sm:text-sm text-[#0A0C08] placeholder:text-[#0A0C08]/45 focus:outline-none focus:border-[#F21B0D]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="shortener-custom-slug"
                  className="block font-mono-code text-xs font-bold uppercase"
                >
                  Custom Slug (Optional)
                </label>
                <input
                  id="shortener-custom-slug"
                  type="text"
                  maxLength={SHORT_CODE_MAX}
                  value={customCode}
                  onChange={(e) => setCustomCode(e.target.value.replace(/\s+/g, '-'))}
                  placeholder="e.g. blank-man or leave empty"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] font-mono-code text-xs sm:text-sm text-[#0A0C08] placeholder:text-[#0A0C08]/45 focus:outline-none focus:border-[#F21B0D]"
                />
                <p className="font-mono-code text-[11px] text-[#0A0C08]/65 break-all">
                  Output format: {previewShortUrl}
                </p>
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="shortener-title"
                  className="block font-mono-code text-xs font-bold uppercase"
                >
                  Title / Label (Optional)
                </label>
                <input
                  id="shortener-title"
                  type="text"
                  maxLength={TITLE_MAX}
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="e.g. Essay from external blog"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] font-sans-ui text-sm text-[#0A0C08] placeholder:text-[#0A0C08]/45 focus:outline-none focus:border-[#F21B0D]"
                />
              </div>

              <div className="space-y-1.5">
                <label
                  htmlFor="shortener-note"
                  className="block font-mono-code text-xs font-bold uppercase"
                >
                  Note for Yourself (Optional)
                </label>
                <input
                  id="shortener-note"
                  type="text"
                  maxLength={NOTE_MAX}
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  placeholder="Optional reminder about this link"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0A0C08] bg-[#FFFFFF] font-sans-ui text-sm text-[#0A0C08] placeholder:text-[#0A0C08]/45 focus:outline-none focus:border-[#F21B0D]"
                />
              </div>

              {user ? (
                <button
                  type="submit"
                  disabled={creating}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <Link2 className="w-4 h-4" />
                  <span>{creating ? 'Creating Short Link...' : 'Create Short Link'}</span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 bg-[#F21B0D] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#0A0C08] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap shrink-0"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{authBusy ? 'Connecting...' : 'Sign In with Google to Save Links'}</span>
                </button>
              )}
            </form>

            {/* NEWLY MINTED LINK RESULT */}
            {latestCreated && (
              <div className="mt-2 p-4 border-2 border-[#0A0C08] bg-[#FFFFFF] space-y-3">
                <div className="flex items-center justify-between gap-2 font-mono-code text-[11px] font-bold uppercase text-[#F21B0D]">
                  <span>Short Link Ready</span>
                  <span className="text-[#0A0C08]/60">{getHostname(latestCreated.targetUrl)}</span>
                </div>

                <p className="font-mono-code text-sm sm:text-base font-bold text-[#0A0C08] break-all select-all">
                  {buildShortPostUrl(latestCreated.code, allKnownCodes)}
                </p>

                <div className="flex flex-wrap items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => handleCopy(latestCreated.code)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    {copiedCode === latestCreated.code ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Copied</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy Short Link</span>
                      </>
                    )}
                  </button>

                  <a
                    href={`https://x.com/intent/tweet?text=${encodeURIComponent(
                      latestCreated.title || getHostname(latestCreated.targetUrl)
                    )}&url=${encodeURIComponent(buildShortPostUrl(latestCreated.code, allKnownCodes))}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 border-2 border-[#0A0C08] font-mono-code text-xs font-bold uppercase text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                  >
                    <span>Post on X</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </a>

                  <a
                    href={latestCreated.targetUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-mono-code text-xs font-bold text-[#0A0C08]/75 hover:text-[#F21B0D] underline underline-offset-4 px-2 py-2 whitespace-nowrap shrink-0"
                  >
                    Test Destination
                  </a>
                </div>
              </div>
            )}
          </section>

          {/* RIGHT: SAVED LINKS LEDGER */}
          <section className="lg:col-span-7 flex flex-col min-w-0 bg-[#FFFFFF]">
            <div className="px-5 sm:px-8 py-4 border-b-2 border-[#0A0C08] flex flex-wrap items-center justify-between gap-4">
              <div className="font-mono-code text-xs font-bold uppercase tabular-nums">
                Saved Short Links ({filteredLinks.length})
              </div>

              <div className="flex items-center gap-2 border-b-2 border-[#0A0C08] pb-1 w-full sm:w-64">
                <Search className="w-3.5 h-3.5 text-[#0A0C08] shrink-0" />
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Filter saved links..."
                  aria-label="Filter saved short links"
                  className="w-full bg-transparent text-xs font-mono-code font-bold text-[#0A0C08] focus:outline-none placeholder:text-[#0A0C08]/45"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    aria-label="Clear search"
                    className="cursor-pointer hover:text-[#F21B0D]"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>
            </div>

            {!user ? (
              <div className="flex-1 flex flex-col items-start justify-center p-8 sm:p-12 space-y-4">
                <p className="font-display italic font-black text-3xl sm:text-4xl text-[#0A0C08]">
                  Sign in once to create and manage your short links.
                </p>
                <p className="font-sans-ui text-sm sm:text-base text-[#0A0C08]/75 max-w-lg leading-relaxed">
                  Anyone clicking your shortened X.com links gets redirected automatically with no sign-in required. Signing in protects your link slugs so only you can create, edit, or delete them.
                </p>
                <button
                  type="button"
                  onClick={handleSignIn}
                  disabled={authBusy}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer"
                >
                  <LogIn className="w-4 h-4" />
                  <span>{authBusy ? 'Signing In...' : 'Sign In with Google'}</span>
                </button>
              </div>
            ) : linksLoading ? (
              <div className="flex-1 flex items-center justify-center p-12 font-mono-code text-xs uppercase text-[#0A0C08]/65">
                Loading your saved short links...
              </div>
            ) : filteredLinks.length === 0 ? (
              <div className="flex-1 flex flex-col items-start justify-center p-8 sm:p-12 space-y-3">
                <p className="font-display italic font-black text-3xl text-[#0A0C08]">
                  {links.length === 0
                    ? 'No external short links created yet.'
                    : 'No links matched your search.'}
                </p>
                <p className="font-sans-ui text-sm text-[#0A0C08]/70">
                  {links.length === 0
                    ? 'Paste any blog post or article URL on the left to mint your first short link.'
                    : 'Clear the search filter to view all your saved links.'}
                </p>
              </div>
            ) : (
              <div className="divide-y-2 divide-[#0A0C08]/18">
                {filteredLinks.map((item, idx) => {
                  const shortUrl = buildShortPostUrl(item.code, allKnownCodes);
                  const isEditing = editingCode === item.code;
                  const isConfirmDelete = confirmDeleteCode === item.code;
                  const xHref = `https://x.com/intent/tweet?text=${encodeURIComponent(
                    item.title || getHostname(item.targetUrl)
                  )}&url=${encodeURIComponent(shortUrl)}`;

                  return (
                    <div key={item.code} className="px-5 sm:px-8 py-5 space-y-3">
                      <div className="flex flex-wrap items-start justify-between gap-4">
                        <div className="min-w-0 flex-1 space-y-1.5">
                          <div className="flex items-baseline gap-3">
                            <span className="font-mono-code text-xs font-bold text-[#F21B0D] tabular-nums shrink-0">
                              {String(idx + 1).padStart(2, '0')}
                            </span>
                            <h3 className="font-sans-ui font-black text-base sm:text-lg tracking-[-0.02em] text-[#0A0C08] truncate">
                              {item.title || getHostname(item.targetUrl)}
                            </h3>
                          </div>

                          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono-code text-xs text-[#0A0C08]/80">
                            <span className="font-bold text-[#0A0C08] select-all break-all">
                              {shortUrl}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="tabular-nums text-[#0A0C08]/60">
                              {formatShortDate(item.createdAtMs)}
                            </span>
                          </div>

                          <p className="font-mono-code text-[11px] text-[#0A0C08]/60 break-all line-clamp-1">
                            &rarr; {item.targetUrl}
                          </p>

                          {item.note && (
                            <p className="font-sans-ui text-xs text-[#0A0C08]/75 pt-0.5">
                              {item.note}
                            </p>
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleCopy(item.code)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-[11px] font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                          >
                            {copiedCode === item.code ? (
                              <>
                                <Check className="w-3 h-3" />
                                <span>Copied</span>
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                <span>Copy</span>
                              </>
                            )}
                          </button>

                          <a
                            href={xHref}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 px-3 py-1.5 border border-[#0A0C08] font-mono-code text-[11px] font-bold uppercase text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors whitespace-nowrap shrink-0"
                          >
                            <span>Post on X</span>
                            <ArrowUpRight className="w-3 h-3" />
                          </a>

                          <button
                            type="button"
                            onClick={() => (isEditing ? setEditingCode(null) : startEdit(item))}
                            aria-label={`Edit ${item.code}`}
                            className="p-1.5 border border-[#0A0C08]/35 text-[#0A0C08] hover:border-[#0A0C08] hover:bg-[#0A0C08]/5 transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                          </button>

                          {!isConfirmDelete ? (
                            <button
                              type="button"
                              onClick={() => setConfirmDeleteCode(item.code)}
                              aria-label={`Delete ${item.code}`}
                              className="p-1.5 border border-[#0A0C08]/35 text-[#0A0C08] hover:border-[#F21B0D] hover:text-[#F21B0D] transition-colors cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                disabled={deletingCode === item.code}
                                onClick={() => handleDelete(item.code)}
                                className="px-2.5 py-1 bg-[#F21B0D] text-[#FFFFFF] font-mono-code text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap"
                              >
                                {deletingCode === item.code ? 'Deleting...' : 'Confirm'}
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteCode(null)}
                                className="px-2 py-1 border border-[#0A0C08] font-mono-code text-[11px] font-bold uppercase cursor-pointer whitespace-nowrap"
                              >
                                Cancel
                              </button>
                            </div>
                          )}
                        </div>
                      </div>

                      {isEditing && (
                        <form
                          onSubmit={(e) => handleSaveEdit(e, item.code)}
                          className="pt-3 border-t border-[#0A0C08]/20 grid grid-cols-1 sm:grid-cols-12 gap-3"
                        >
                          <div className="sm:col-span-6">
                            <input
                              type="text"
                              required
                              maxLength={TARGET_URL_MAX}
                              value={editUrl}
                              onChange={(e) => setEditUrl(e.target.value)}
                              aria-label="Edit destination URL"
                              className="w-full px-3 py-1.5 border border-[#0A0C08] font-mono-code text-xs"
                            />
                          </div>
                          <div className="sm:col-span-3">
                            <input
                              type="text"
                              maxLength={TITLE_MAX}
                              value={editTitle}
                              onChange={(e) => setEditTitle(e.target.value)}
                              placeholder="Title"
                              aria-label="Edit title"
                              className="w-full px-3 py-1.5 border border-[#0A0C08] font-sans-ui text-xs"
                            />
                          </div>
                          <div className="sm:col-span-3 flex items-center gap-2">
                            <button
                              type="submit"
                              disabled={savingEdit}
                              className="flex-1 px-3 py-1.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-[11px] font-bold uppercase cursor-pointer hover:bg-[#F21B0D] whitespace-nowrap"
                            >
                              {savingEdit ? 'Saving...' : 'Save'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setEditingCode(null)}
                              className="px-2.5 py-1.5 border border-[#0A0C08] font-mono-code text-[11px] font-bold uppercase cursor-pointer"
                            >
                              Cancel
                            </button>
                          </div>
                        </form>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* BOTTOM STRIP */}
        <footer className="px-5 sm:px-10 py-5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="uppercase font-bold">
              CLUELESS MAN · SHORT LINK STUDIO
            </span>
            <button
              type="button"
              onClick={onBackToHome}
              className="uppercase font-bold hover:text-[#F21B0D] transition-colors cursor-pointer"
            >
              Return to Home
            </button>
          </div>
          <MockPoetExploreStrip compact />
        </footer>
      </div>
    </motion.div>
  );
}
