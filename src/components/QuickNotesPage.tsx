import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  Check,
  Cloud,
  Eraser,
  FilePlus2,
  LogIn,
  LogOut,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { auth, googleProvider } from '../lib/firebase.ts';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';
import {
  QUICK_NOTE_BODY_MAX,
  QUICK_NOTE_TITLE_MAX,
  type QuickNoteItem,
  createQuickNoteId,
  deleteCloudQuickNote,
  eraseAllCloudQuickNotes,
  loadLocalQuickNotes,
  saveCloudQuickNote,
  saveLocalQuickNotes,
  subscribeUserQuickNotes,
} from '../lib/quickNotes.ts';

interface QuickNotesPageProps {
  totalEssays: number;
  onBackToHome: () => void;
  onOpenArchive: () => void;
}

function formatNoteTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString(undefined, {
      month: 'short',
      day: '2-digit',
      hour: '2-digit',
      minute: '2-digit',
    });
  } catch {
    return iso.slice(0, 16);
  }
}

export function QuickNotesPage({
  totalEssays,
  onBackToHome,
  onOpenArchive,
}: QuickNotesPageProps) {
  const [user, setUser] = useState<User | null>(auth.currentUser);
  const [authReady, setAuthReady] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);

  const [notes, setNotes] = useState<QuickNoteItem[]>(() => loadLocalQuickNotes(auth.currentUser));
  const [activeId, setActiveId] = useState<string>(() => {
    const initial = loadLocalQuickNotes(auth.currentUser);
    return initial[0]?.id || createQuickNoteId();
  });
  const [draftTitle, setDraftTitle] = useState<string>(() => {
    const initial = loadLocalQuickNotes(auth.currentUser);
    return initial[0]?.title || '';
  });
  const [draftBody, setDraftBody] = useState<string>(() => {
    const initial = loadLocalQuickNotes(auth.currentUser);
    return initial[0]?.body || '';
  });

  const [syncState, setSyncState] = useState<'local' | 'typing' | 'saving' | 'synced' | 'error'>(
    auth.currentUser ? 'saving' : 'local'
  );
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [confirmEraseAll, setConfirmEraseAll] = useState(false);

  // Track which IDs already exist in cloud and guard active typing from snapshot overwrites
  const cloudIdsRef = useRef<Set<string>>(new Set());
  const dirtyNoteRef = useRef<{ id: string; title: string; body: string } | null>(null);
  const saveTimerRef = useRef<number | null>(null);
  const migratedGuestRef = useRef(false);

  const flushCloudWrite = useCallback(
    async (payload: { id: string; title: string; body: string }) => {
      const cleanTitle = payload.title.slice(0, QUICK_NOTE_TITLE_MAX);
      const cleanBody = payload.body.slice(0, QUICK_NOTE_BODY_MAX);

      if (!user || !user.emailVerified) {
        setSyncState('local');
        dirtyNoteRef.current = null;
        return;
      }

      if (!cleanTitle.trim() && !cleanBody.trim()) {
        dirtyNoteRef.current = null;
        setSyncState('synced');
        return;
      }

      setSyncState('saving');
      setErrorMsg(null);
      try {
        const isExisting = cloudIdsRef.current.has(payload.id);
        await saveCloudQuickNote({
          id: payload.id,
          title: cleanTitle,
          body: cleanBody,
          isExistingCloudDoc: isExisting,
        });
        cloudIdsRef.current.add(payload.id);
        dirtyNoteRef.current = null;
        setSyncState('synced');
      } catch {
        setSyncState('error');
        setErrorMsg('Saved on this device, but cloud sync ran into a temporary issue.');
      }
    },
    [user]
  );

  // Track auth state seamlessly
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      cloudIdsRef.current = new Set();
      dirtyNoteRef.current = null;
      migratedGuestRef.current = false;

      setUser(nextUser);
      setAuthReady(true);

      const localForUser = loadLocalQuickNotes(nextUser);
      setNotes(localForUser);
      if (localForUser.length > 0) {
        setActiveId(localForUser[0].id);
        setDraftTitle(localForUser[0].title);
        setDraftBody(localForUser[0].body);
      } else {
        setActiveId(createQuickNoteId());
        setDraftTitle('');
        setDraftBody('');
      }
      setErrorMsg(null);
      setSyncState(nextUser ? 'saving' : 'local');
    });
    return () => unsub();
  }, []);

  // Automatically subscribe & sync user notes once signed in (zero manual setup)
  useEffect(() => {
    if (!authReady || !user) {
      setSyncState('local');
      return;
    }

    setSyncState('saving');
    const unsub = subscribeUserQuickNotes(
      user.uid,
      (cloudNotes) => {
        const nextCloudIds = new Set(cloudNotes.map((n) => n.id));
        cloudIdsRef.current = nextCloudIds;

        // One-time seamless migration of guest scratchpad notes written right before sign-in
        if (!migratedGuestRef.current) {
          migratedGuestRef.current = true;
          const guestNotes = loadLocalQuickNotes(null);
          const toMigrate = guestNotes.filter(
            (gn) => (gn.title.trim() || gn.body.trim()) && !nextCloudIds.has(gn.id)
          );
          if (toMigrate.length > 0) {
            void Promise.all(
              toMigrate.slice(0, 15).map((gn) =>
                saveCloudQuickNote({
                  id: gn.id,
                  title: gn.title,
                  body: gn.body,
                  isExistingCloudDoc: false,
                })
              )
            )
              .then(() => {
                saveLocalQuickNotes(null, []);
              })
              .catch(() => {
                // Keep local copy safely intact on transient network failure
              });
          }
        }

        // Preserve any local unsaved edits if actively typing
        const pending = dirtyNoteRef.current;
        const merged = [...cloudNotes];
        if (pending && (pending.title.trim() || pending.body.trim())) {
          const idx = merged.findIndex((n) => n.id === pending.id);
          const nowIso = new Date().toISOString();
          if (idx >= 0) {
            merged[idx] = {
              ...merged[idx],
              title: pending.title,
              body: pending.body,
              updatedAt: nowIso,
            };
          } else {
            merged.unshift({
              id: pending.id,
              title: pending.title,
              body: pending.body,
              createdAt: nowIso,
              updatedAt: nowIso,
              synced: false,
            });
          }
        }

        setNotes(merged);
        saveLocalQuickNotes(user, merged);

        if (!pending) {
          setSyncState('synced');
          if (merged.length > 0 && !draftTitle.trim() && !draftBody.trim() && !merged.some((n) => n.id === activeId)) {
            setActiveId(merged[0].id);
            setDraftTitle(merged[0].title);
            setDraftBody(merged[0].body);
          }
        }
      },
      () => {
        setSyncState('error');
        setErrorMsg('Unable to connect to your cloud notes right now.');
      }
    );

    return () => unsub();
  }, [authReady, user]);

  // Flush pending live draft if tab hides or component unmounts
  useEffect(() => {
    const flushIfPending = () => {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      if (dirtyNoteRef.current) {
        void flushCloudWrite(dirtyNoteRef.current);
      }
    };

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') flushIfPending();
    };
    window.addEventListener('pagehide', flushIfPending);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', flushIfPending);
      document.removeEventListener('visibilitychange', onVisibility);
      flushIfPending();
    };
  }, [flushCloudWrite]);

  // Google-Doc live edit handler — auto-updates local list + schedules cloud sync
  const handleLiveEdit = (nextTitle: string, nextBody: string) => {
    const cleanTitle = nextTitle.slice(0, QUICK_NOTE_TITLE_MAX);
    const cleanBody = nextBody.slice(0, QUICK_NOTE_BODY_MAX);

    setDraftTitle(cleanTitle);
    setDraftBody(cleanBody);
    setErrorMsg(null);

    const nowIso = new Date().toISOString();
    const hasContent = Boolean(cleanTitle.trim() || cleanBody.trim());

    setNotes((prev) => {
      const idx = prev.findIndex((n) => n.id === activeId);
      let updatedList: QuickNoteItem[];
      if (!hasContent) {
        updatedList = prev.filter((n) => n.id !== activeId);
      } else if (idx >= 0) {
        const currentItem = prev[idx];
        const nextItem: QuickNoteItem = {
          ...currentItem,
          title: cleanTitle,
          body: cleanBody,
          updatedAt: nowIso,
          synced: false,
        };
        updatedList = [nextItem, ...prev.filter((n) => n.id !== activeId)];
      } else {
        const created: QuickNoteItem = {
          id: activeId,
          title: cleanTitle,
          body: cleanBody,
          createdAt: nowIso,
          updatedAt: nowIso,
          synced: false,
        };
        updatedList = [created, ...prev];
      }
      saveLocalQuickNotes(user, updatedList);
      return updatedList;
    });

    if (!user || !user.emailVerified) {
      setSyncState('local');
      dirtyNoteRef.current = null;
      return;
    }

    if (!hasContent) {
      if (saveTimerRef.current) {
        window.clearTimeout(saveTimerRef.current);
        saveTimerRef.current = null;
      }
      dirtyNoteRef.current = null;
      if (cloudIdsRef.current.has(activeId)) {
        cloudIdsRef.current.delete(activeId);
        void deleteCloudQuickNote(activeId).catch(() => {
          setSyncState('error');
        });
      }
      setSyncState('synced');
      return;
    }

    dirtyNoteRef.current = { id: activeId, title: cleanTitle, body: cleanBody };
    setSyncState('typing');

    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
    }
    const targetPayload = { id: activeId, title: cleanTitle, body: cleanBody };
    saveTimerRef.current = window.setTimeout(() => {
      saveTimerRef.current = null;
      void flushCloudWrite(targetPayload);
    }, 1000);
  };

  const handleSignIn = async () => {
    setErrorMsg(null);
    setAuthBusy(true);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const code = (err as { code?: string })?.code || '';
      if (code === 'auth/unauthorized-domain') {
        setErrorMsg('Sign-in is not enabled on this web address yet.');
      } else if (code !== 'auth/popup-closed-by-user') {
        setErrorMsg('Unable to sign in right now. Please try again.');
      }
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyNoteRef.current) {
      await flushCloudWrite(dirtyNoteRef.current);
    }
    setErrorMsg(null);
    await signOut(auth);
  };

  const handleSelectNote = async (item: QuickNoteItem) => {
    if (item.id === activeId) return;
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyNoteRef.current) {
      await flushCloudWrite(dirtyNoteRef.current);
    }
    setActiveId(item.id);
    setDraftTitle(item.title);
    setDraftBody(item.body);
    setErrorMsg(null);
  };

  const handleNewPage = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    if (dirtyNoteRef.current) {
      await flushCloudWrite(dirtyNoteRef.current);
    }
    setActiveId(createQuickNoteId());
    setDraftTitle('');
    setDraftBody('');
    setErrorMsg(null);
  };

  const handleDeleteNote = async (id: string) => {
    if (id === activeId && saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
      dirtyNoteRef.current = null;
    }

    const nextNotes = notes.filter((n) => n.id !== id);
    setNotes(nextNotes);
    saveLocalQuickNotes(user, nextNotes);

    if (id === activeId) {
      if (nextNotes.length > 0) {
        setActiveId(nextNotes[0].id);
        setDraftTitle(nextNotes[0].title);
        setDraftBody(nextNotes[0].body);
      } else {
        setActiveId(createQuickNoteId());
        setDraftTitle('');
        setDraftBody('');
      }
    }

    if (user && user.emailVerified && cloudIdsRef.current.has(id)) {
      cloudIdsRef.current.delete(id);
      setSyncState('saving');
      try {
        await deleteCloudQuickNote(id);
        setSyncState('synced');
      } catch {
        setSyncState('error');
        setErrorMsg('Removed on this device, but could not finish cloud delete.');
      }
    }
  };

  const handleEraseAllNotes = async () => {
    if (saveTimerRef.current) {
      window.clearTimeout(saveTimerRef.current);
      saveTimerRef.current = null;
    }
    dirtyNoteRef.current = null;
    setConfirmEraseAll(false);

    const existingCloudIds = Array.from(cloudIdsRef.current);
    cloudIdsRef.current.clear();
    setNotes([]);
    saveLocalQuickNotes(user, []);
    setActiveId(createQuickNoteId());
    setDraftTitle('');
    setDraftBody('');

    if (user && user.emailVerified && existingCloudIds.length > 0) {
      setSyncState('saving');
      try {
        await eraseAllCloudQuickNotes(existingCloudIds);
        setSyncState('synced');
      } catch {
        setSyncState('error');
        setErrorMsg('Cleared on this device, but cloud sync could not finish.');
      }
    }
  };

  const wordCount = useMemo(() => {
    const clean = `${draftTitle} ${draftBody}`.trim();
    return clean ? clean.split(/\s+/).length : 0;
  }, [draftTitle, draftBody]);

  const statusLabel = !user
    ? 'Saved on this device'
    : syncState === 'typing'
      ? 'Auto-saving...'
      : syncState === 'saving'
        ? 'Saving...'
        : syncState === 'error'
          ? 'Sync issue — saved locally'
          : 'All changes saved';

  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -8 }}
      transition={{ duration: 0.28, ease: [0.22, 1, 0.36, 1] }}
      className="min-h-dvh w-full bg-[#FFFFFF] text-[#0A0C08] flex flex-col justify-between"
    >
      <div className="w-full max-w-[1600px] mx-auto border-x-0 xl:border-x-2 border-[#0A0C08] flex-1 flex flex-col">
        {/* TOP HEADER BAR */}
        <header className="px-5 sm:px-10 py-4 border-b-2 border-[#0A0C08] flex flex-wrap items-center justify-between gap-4 bg-[#FFFFFF]">
          <div className="flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={onBackToHome}
              className="inline-flex items-center gap-2 font-mono-code text-xs font-bold uppercase text-[#0A0C08] hover:text-[#F21B0D] cursor-pointer whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-4 h-4 stroke-[2.5]" />
              <span>Back to Home</span>
            </button>

            <span aria-hidden="true" className="text-[#0A0C08]/30 hidden sm:inline">
              /
            </span>

            <button
              type="button"
              onClick={onOpenArchive}
              className="font-mono-code text-xs font-bold uppercase text-[#0A0C08]/75 hover:text-[#F21B0D] cursor-pointer whitespace-nowrap shrink-0"
            >
              Archive ({totalEssays} Essays)
            </button>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {user ? (
              <div className="flex flex-wrap items-center gap-2.5 font-mono-code text-xs">
                <span className="px-3 py-1.5 border-2 border-[#0A0C08] bg-[#F7F3EB] text-[#0A0C08] font-bold">
                  {user.displayName || user.email || 'Signed In'}
                </span>
                <button
                  type="button"
                  onClick={handleSignOut}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer whitespace-nowrap"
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
                className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
              >
                <LogIn className="w-3.5 h-3.5" />
                <span>{authBusy ? 'Signing In...' : 'Sign In to Sync'}</span>
              </button>
            )}
          </div>
        </header>

        {/* HERO BAND */}
        <section className="px-5 sm:px-10 py-7 sm:py-9 border-b-2 border-[#0A0C08] bg-[#F7F3EB] flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
              Quick Notes · Live Scratchpad
            </p>
            <h1 className="font-sans-ui font-black uppercase text-4xl sm:text-6xl tracking-[-0.055em] leading-[0.88] text-[#0A0C08]">
              Write, Erase &amp; Rewrite
            </h1>
            <p className="font-sans-ui text-sm sm:text-base text-[#0A0C08]/75 leading-relaxed">
              Every word saves automatically as you type—just start writing. Sign in once to keep all your notes synced automatically across sessions without any extra setup.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex items-center gap-2 px-3.5 py-2 border-2 border-[#0A0C08] bg-[#FFFFFF] font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
              {user && syncState === 'synced' ? (
                <Check className="w-3.5 h-3.5 text-[#0D4682]" />
              ) : (
                <Cloud className="w-3.5 h-3.5 text-[#F21B0D]" />
              )}
              <span>{statusLabel}</span>
            </div>

            <button
              type="button"
              onClick={() => void handleNewPage()}
              className="inline-flex items-center gap-2 px-4 py-2 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer whitespace-nowrap"
            >
              <FilePlus2 className="w-3.5 h-3.5" />
              <span>New Page</span>
            </button>
          </div>
        </section>

        {errorMsg && (
          <div className="px-5 sm:px-10 py-3 border-b-2 border-[#0A0C08] bg-[#F21B0D] text-[#FFFFFF] font-mono-code text-xs font-bold flex items-center justify-between gap-4">
            <span>{errorMsg}</span>
            <button
              type="button"
              onClick={() => setErrorMsg(null)}
              className="p-1 hover:opacity-75 cursor-pointer"
              aria-label="Dismiss message"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* MAIN SPLIT: LIVE DOCUMENT EDITOR + NOTE PAGES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1">
          {/* Left: Clean Google-Doc-Style Live Paper */}
          <section className="lg:col-span-7 p-5 sm:p-8 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] bg-[#FFFFFF] flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b-2 border-[#0A0C08] pb-3 mb-4">
              <span className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                Live Page · Auto-Saving
              </span>
              <div className="flex items-center gap-4 font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]/60 tabular-nums">
                <span>{wordCount} {wordCount === 1 ? 'word' : 'words'}</span>
                {(draftTitle || draftBody) && (
                  <button
                    type="button"
                    onClick={() => void handleDeleteNote(activeId)}
                    className="inline-flex items-center gap-1 text-[#F21B0D] hover:underline cursor-pointer"
                  >
                    <Eraser className="w-3 h-3" />
                    <span>Erase Page</span>
                  </button>
                )}
              </div>
            </div>

            <div className="space-y-4 flex-1 flex flex-col">
              <input
                id="quick-note-title"
                aria-label="Page title"
                type="text"
                maxLength={QUICK_NOTE_TITLE_MAX}
                value={draftTitle}
                onChange={(e) => handleLiveEdit(e.target.value, draftBody)}
                placeholder="Untitled page..."
                className="w-full px-1 py-2 border-b-2 border-[#0A0C08]/15 font-display italic font-bold text-2xl sm:text-3xl bg-transparent text-[#0A0C08] placeholder:text-[#0A0C08]/35 focus:outline-none focus:border-[#F21B0D]"
              />

              <textarea
                id="quick-note-body"
                aria-label="Page content"
                rows={15}
                maxLength={QUICK_NOTE_BODY_MAX}
                value={draftBody}
                onChange={(e) => handleLiveEdit(draftTitle, e.target.value)}
                onBlur={() => {
                  if (saveTimerRef.current) {
                    window.clearTimeout(saveTimerRef.current);
                    saveTimerRef.current = null;
                  }
                  if (dirtyNoteRef.current) {
                    void flushCloudWrite(dirtyNoteRef.current);
                  }
                }}
                placeholder="Start writing here. Every pause automatically saves and syncs..."
                className="w-full flex-1 min-h-[340px] px-1 py-2 font-serif-editorial text-lg leading-relaxed bg-transparent text-[#0A0C08] placeholder:text-[#0A0C08]/35 focus:outline-none resize-y"
              />
            </div>
          </section>

          {/* Right: Saved Pages Switcher */}
          <section className="lg:col-span-5 p-5 sm:p-8 bg-[#FFFFFF] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0A0C08] pb-3">
              <div className="font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
                Saved Pages · {notes.length}
              </div>

              {notes.length > 0 && (
                confirmEraseAll ? (
                  <div className="flex items-center gap-2 font-mono-code text-[11px] font-bold">
                    <button
                      type="button"
                      onClick={() => void handleEraseAllNotes()}
                      className="px-2.5 py-1 bg-[#F21B0D] text-[#FFFFFF] uppercase cursor-pointer"
                    >
                      Confirm Erase All
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmEraseAll(false)}
                      className="px-2.5 py-1 border border-[#0A0C08] text-[#0A0C08] uppercase cursor-pointer"
                    >
                      Cancel
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmEraseAll(true)}
                    className="inline-flex items-center gap-1.5 font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]/70 hover:text-[#F21B0D] cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>Erase All</span>
                  </button>
                )
              )}
            </div>

            {notes.length === 0 ? (
              <div className="border-2 border-dashed border-[#0A0C08]/30 p-8 text-center space-y-2">
                <p className="font-display italic font-bold text-2xl text-[#0A0C08]">
                  Clean paper. Ready to write.
                </p>
                <p className="font-sans-ui text-sm text-[#0A0C08]/65">
                  Start typing on the left and your page will appear here automatically.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {notes.map((item) => {
                  const isActive = activeId === item.id;
                  return (
                    <article
                      key={item.id}
                      onClick={() => void handleSelectNote(item)}
                      className={`border-2 border-[#0A0C08] p-4 space-y-2 transition-colors cursor-pointer ${
                        isActive ? 'bg-[#F7F3EB]' : 'bg-[#FFFFFF] hover:bg-[#F7F3EB]/55'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="space-y-0.5 min-w-0">
                          <h3 className="font-sans-ui font-black text-base text-[#0A0C08] truncate">
                            {item.title || 'Untitled Page'}
                          </h3>
                          <p className="font-mono-code text-[11px] font-bold text-[#0A0C08]/55 uppercase tabular-nums">
                            {formatNoteTime(item.updatedAt)}
                            {isActive ? ' · Editing' : ''}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            void handleDeleteNote(item.id);
                          }}
                          aria-label="Erase note"
                          className="p-1.5 border border-[#0A0C08]/35 bg-[#FFFFFF] text-[#F21B0D] hover:bg-[#F21B0D] hover:text-[#FFFFFF] hover:border-[#F21B0D] transition-colors cursor-pointer shrink-0"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      {item.body && (
                        <p className="font-serif-editorial text-sm leading-relaxed text-[#0A0C08]/80 line-clamp-2">
                          {item.body}
                        </p>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </section>
        </div>
      </div>

      {/* FOOTER */}
      <footer className="w-full bg-[#0A0C08] text-[#FFFFFF] border-t-2 border-[#0A0C08]">
        <div className="w-full max-w-[1600px] mx-auto px-5 sm:px-10 py-6 font-mono-code text-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <span className="font-bold uppercase">
              QUICK NOTES
            </span>
            <span className="text-[#FFFFFF]/65">
              {user ? 'Synced to your account' : 'Saved on this device'}
            </span>
          </div>
          <MockPoetExploreStrip compact />
        </div>
      </footer>
    </motion.div>
  );
}
