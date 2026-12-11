import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  ArrowLeft,
  ArrowUpRight,
  Cloud,
  Eraser,
  LogIn,
  LogOut,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import { type FormEvent, useCallback, useEffect, useState } from 'react';
import { auth, googleProvider } from '../lib/firebase.ts';
import { MockPoetExploreStrip } from './MockPoetExploreStrip.tsx';
import {
  QUICK_NOTE_BODY_MAX,
  QUICK_NOTE_TITLE_MAX,
  type GistCredentials,
  type QuickNoteItem,
  type QuickNotesGistDocument,
  findOrLoadUserGist,
  loadGistCredentials,
  loadLocalQuickNotes,
  persistNotesToGist,
  saveGistCredentials,
  saveLocalQuickNotes,
  verifyGitHubToken,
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
  const [gistCreds, setGistCreds] = useState<GistCredentials | null>(() =>
    loadGistCredentials(auth.currentUser)
  );
  const [gistDoc, setGistDoc] = useState<QuickNotesGistDocument | null>(null);
  const [gistUrl, setGistUrl] = useState<string | null>(null);

  const [syncState, setSyncState] = useState<'local' | 'syncing' | 'synced' | 'error'>('local');
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Composer / Rewrite state
  const [editingId, setEditingId] = useState<string | null>(null);
  const [draftTitle, setDraftTitle] = useState('');
  const [draftBody, setDraftBody] = useState('');
  const [saving, setSaving] = useState(false);

  // Cloud backup setup drawer (shown only when signed in user clicks Connect Backup)
  const [showGistSetup, setShowGistSetup] = useState(false);
  const [tokenInput, setTokenInput] = useState('');
  const [gistIdInput, setGistIdInput] = useState('');
  const [connectingGist, setConnectingGist] = useState(false);

  const [confirmEraseAll, setConfirmEraseAll] = useState(false);

  // Track sign-in state and swap active user notes cleanly
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (nextUser) => {
      setUser(nextUser);
      setAuthReady(true);
      const localForUser = loadLocalQuickNotes(nextUser);
      const credsForUser = loadGistCredentials(nextUser);
      setNotes(localForUser);
      setGistCreds(credsForUser);
      setGistDoc(null);
      setGistUrl(
        credsForUser?.gistId ? `https://gist.github.com/${credsForUser.gistId}` : null
      );
      setEditingId(null);
      setDraftTitle('');
      setDraftBody('');
      setErrorMsg(null);
      setSyncState(nextUser && credsForUser ? 'syncing' : 'local');
    });
    return () => unsub();
  }, []);

  // Automatically load saved notes when logged in and backup is connected
  useEffect(() => {
    if (!authReady || !user || !gistCreds) {
      setSyncState('local');
      return;
    }

    let cancelled = false;
    setSyncState('syncing');
    setErrorMsg(null);

    findOrLoadUserGist(gistCreds, user)
      .then((result) => {
        if (cancelled) return;
        const nextCreds: GistCredentials = {
          ...gistCreds,
          gistId: result.gistId,
        };
        saveGistCredentials(user, nextCreds);
        setGistCreds(nextCreds);
        setGistDoc(result.doc);
        setGistUrl(result.htmlUrl);
        setNotes(result.notes);
        saveLocalQuickNotes(user, result.notes);
        setSyncState('synced');
      })
      .catch((err) => {
        if (cancelled) return;
        setSyncState('error');
        setErrorMsg(
          err instanceof Error ? err.message : 'Unable to load your saved backup right now.'
        );
      });

    return () => {
      cancelled = true;
    };
  }, [authReady, user, gistCreds?.token, gistCreds?.gistId]);

  const persistEverywhere = useCallback(
    async (nextNotes: QuickNoteItem[]) => {
      setNotes(nextNotes);
      saveLocalQuickNotes(user, nextNotes);

      if (!user || !gistCreds) {
        setSyncState('local');
        return;
      }

      setSyncState('syncing');
      setErrorMsg(null);
      try {
        const res = await persistNotesToGist(gistCreds, gistDoc, user, nextNotes);
        if (res.gistId !== gistCreds.gistId) {
          const updatedCreds = { ...gistCreds, gistId: res.gistId };
          saveGistCredentials(user, updatedCreds);
          setGistCreds(updatedCreds);
        }
        setGistDoc(res.doc);
        setGistUrl(res.htmlUrl);
        setSyncState('synced');
      } catch (err) {
        setSyncState('error');
        setErrorMsg(
          err instanceof Error
            ? err.message
            : 'Saved on this device, but cloud sync could not finish.'
        );
      }
    },
    [user, gistCreds, gistDoc]
  );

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
    setErrorMsg(null);
    setShowGistSetup(false);
    await signOut(auth);
  };

  const handleConnectGist = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const token = tokenInput.trim();
    if (!token) {
      setErrorMsg('Please enter your GitHub access key first.');
      return;
    }

    setConnectingGist(true);
    try {
      const { login } = await verifyGitHubToken(token);
      const nextCreds: GistCredentials = {
        token,
        gistId: gistIdInput.trim() || gistCreds?.gistId || undefined,
        githubLogin: login,
      };
      const result = await findOrLoadUserGist(nextCreds, user);
      const savedCreds: GistCredentials = {
        ...nextCreds,
        gistId: result.gistId,
      };
      saveGistCredentials(user, savedCreds);
      setGistCreds(savedCreds);
      setGistDoc(result.doc);
      setGistUrl(result.htmlUrl);
      setNotes(result.notes);
      saveLocalQuickNotes(user, result.notes);
      setTokenInput('');
      setGistIdInput('');
      setShowGistSetup(false);
      setSyncState('synced');
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to connect your backup right now.'
      );
    } finally {
      setConnectingGist(false);
    }
  };

  const handleDisconnectGist = () => {
    saveGistCredentials(user, null);
    setGistCreds(null);
    setGistDoc(null);
    setGistUrl(null);
    setSyncState('local');
  };

  const handleSaveNote = async (e: FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    const cleanTitle = draftTitle.trim().slice(0, QUICK_NOTE_TITLE_MAX);
    const cleanBody = draftBody.trim().slice(0, QUICK_NOTE_BODY_MAX);
    if (!cleanTitle && !cleanBody) {
      setErrorMsg('Write something before saving.');
      return;
    }

    setSaving(true);
    const now = new Date().toISOString();
    try {
      let nextNotes: QuickNoteItem[];
      if (editingId) {
        nextNotes = notes.map((item) =>
          item.id === editingId
            ? {
                ...item,
                title: cleanTitle,
                body: cleanBody,
                updatedAt: now,
              }
            : item
        );
      } else {
        const created: QuickNoteItem = {
          id: `qn_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
          title: cleanTitle,
          body: cleanBody,
          createdAt: now,
          updatedAt: now,
        };
        nextNotes = [created, ...notes];
      }

      await persistEverywhere(nextNotes);
      setEditingId(null);
      setDraftTitle('');
      setDraftBody('');
    } finally {
      setSaving(false);
    }
  };

  const handleStartRewrite = (item: QuickNoteItem) => {
    setErrorMsg(null);
    setEditingId(item.id);
    setDraftTitle(item.title);
    setDraftBody(item.body);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleEraseDraft = () => {
    setDraftTitle('');
    setDraftBody('');
    setEditingId(null);
    setErrorMsg(null);
  };

  const handleDeleteNote = async (id: string) => {
    const nextNotes = notes.filter((n) => n.id !== id);
    if (editingId === id) {
      setEditingId(null);
      setDraftTitle('');
      setDraftBody('');
    }
    await persistEverywhere(nextNotes);
  };

  const handleEraseAllNotes = async () => {
    setConfirmEraseAll(false);
    setEditingId(null);
    setDraftTitle('');
    setDraftBody('');
    await persistEverywhere([]);
  };

  const statusText =
    syncState === 'syncing'
      ? 'Saving...'
      : syncState === 'synced'
        ? 'Synced'
        : 'Saved on this device';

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
                <span>{authBusy ? 'Signing In...' : 'Sign In'}</span>
              </button>
            )}
          </div>
        </header>

        {/* HERO BAND */}
        <section className="px-5 sm:px-10 py-8 sm:py-10 border-b-2 border-[#0A0C08] bg-[#F7F3EB] flex flex-wrap items-end justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <p className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
              Quick Notes
            </p>
            <h1 className="font-sans-ui font-black uppercase text-4xl sm:text-6xl tracking-[-0.055em] leading-[0.88] text-[#0A0C08]">
              Write, Erase &amp; Rewrite
            </h1>
            <p className="font-sans-ui text-sm sm:text-base text-[#0A0C08]/75 leading-relaxed">
              Capture fleeting thoughts, draft lines, or quick reminders in one quiet spot. Sign in to keep your notes backed up across sessions, and edit or erase anything anytime.
            </p>
          </div>

          {user && (
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={() => setShowGistSetup((v) => !v)}
                className={`inline-flex items-center gap-2 px-3.5 py-2 border-2 border-[#0A0C08] font-mono-code text-xs font-bold uppercase cursor-pointer transition-colors ${
                  gistCreds
                    ? 'bg-[#F21B0D] text-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF]'
                    : 'bg-[#0A0C08] text-[#FFFFFF] hover:bg-[#F21B0D]'
                }`}
              >
                <Cloud className="w-3.5 h-3.5" />
                <span>{gistCreds ? 'Backup Connected' : 'Connect Backup'}</span>
              </button>
            </div>
          )}
        </section>

        {/* OPTIONAL CLOUD BACKUP DRAWER */}
        {showGistSetup && user && (
          <section className="px-5 sm:px-10 py-6 border-b-2 border-[#0A0C08] bg-[#FFFFFF]">
            <form onSubmit={handleConnectGist} className="max-w-3xl space-y-4">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="space-y-1">
                  <h2 className="font-sans-ui font-black uppercase text-base text-[#0A0C08]">
                    Personal Cloud Backup
                  </h2>
                  <p className="font-sans-ui text-xs sm:text-sm text-[#0A0C08]/75">
                    Link your personal GitHub account so your saved notes follow you anywhere.{' '}
                    <a
                      href="https://github.com/settings/tokens/new?description=In%20Transit%20Quick%20Notes&scopes=gist"
                      target="_blank"
                      rel="noopener noreferrer"
                      className="underline font-bold text-[#F21B0D]"
                    >
                      Generate an access key
                    </a>{' '}
                    and paste it below. Your key stays private inside this browser.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setShowGistSetup(false)}
                  aria-label="Close backup settings"
                  className="p-1.5 border border-[#0A0C08] hover:bg-[#0A0C08] hover:text-[#FFFFFF] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-12 gap-3">
                <input
                  type="password"
                  value={tokenInput}
                  onChange={(e) => setTokenInput(e.target.value)}
                  placeholder="Paste your access key"
                  className="sm:col-span-6 px-3.5 py-2.5 border-2 border-[#0A0C08] font-mono-code text-xs bg-[#FFFFFF] text-[#0A0C08] focus:outline-none focus:border-[#F21B0D]"
                />
                <input
                  type="text"
                  value={gistIdInput}
                  onChange={(e) => setGistIdInput(e.target.value)}
                  placeholder="Existing backup ID (optional)"
                  className="sm:col-span-4 px-3.5 py-2.5 border-2 border-[#0A0C08] font-mono-code text-xs bg-[#FFFFFF] text-[#0A0C08] focus:outline-none focus:border-[#F21B0D]"
                />
                <button
                  type="submit"
                  disabled={connectingGist}
                  className="sm:col-span-2 px-4 py-2.5 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer disabled:opacity-60"
                >
                  {connectingGist ? 'Connecting...' : 'Save & Sync'}
                </button>
              </div>

              {gistCreds && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-[#0A0C08]/15 font-mono-code text-xs">
                  <div className="flex flex-wrap items-center gap-3">
                    {gistUrl && (
                      <a
                        href={gistUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-bold underline text-[#0A0C08] hover:text-[#F21B0D]"
                      >
                        <span>View Saved Backup</span>
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </a>
                    )}
                    <button
                      type="button"
                      onClick={() => void persistEverywhere(notes)}
                      className="inline-flex items-center gap-1 font-bold uppercase text-[#0A0C08] hover:text-[#F21B0D] cursor-pointer"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>Sync Now</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={handleDisconnectGist}
                    className="font-bold uppercase text-[#F21B0D] hover:underline cursor-pointer"
                  >
                    Disconnect Backup
                  </button>
                </div>
              )}
            </form>
          </section>
        )}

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

        {/* MAIN SPLIT: NOTE EDITOR + SAVED NOTES */}
        <div className="grid grid-cols-1 lg:grid-cols-12 flex-1">
          {/* Left: Clean Paper Note Editor */}
          <section className="lg:col-span-5 p-5 sm:p-8 border-b-2 lg:border-b-0 lg:border-r-2 border-[#0A0C08] bg-[#FFFFFF]">
            <form onSubmit={handleSaveNote} className="space-y-4">
              <div className="flex items-center justify-between border-b-2 border-[#0A0C08] pb-3">
                <span className="font-mono-code text-xs font-bold uppercase text-[#F21B0D]">
                  {editingId ? 'Rewriting Note' : 'Jot Something Down'}
                </span>
                <span className="font-mono-code text-[11px] font-bold uppercase text-[#0A0C08]/60">
                  {statusText}
                </span>
              </div>

              <div>
                <input
                  id="quick-note-title"
                  aria-label="Note title"
                  type="text"
                  maxLength={QUICK_NOTE_TITLE_MAX}
                  value={draftTitle}
                  onChange={(e) => setDraftTitle(e.target.value)}
                  placeholder="Title"
                  className="w-full px-3.5 py-2.5 border-2 border-[#0A0C08] font-sans-ui font-bold text-base bg-[#FFFFFF] text-[#0A0C08] focus:outline-none focus:border-[#F21B0D]"
                />
              </div>

              <div>
                <textarea
                  id="quick-note-body"
                  aria-label="Note content"
                  rows={11}
                  maxLength={QUICK_NOTE_BODY_MAX}
                  value={draftBody}
                  onChange={(e) => setDraftBody(e.target.value)}
                  placeholder="Write freely here..."
                  className="w-full px-3.5 py-3 border-2 border-[#0A0C08] font-serif-editorial text-base leading-relaxed bg-[#FFFFFF] text-[#0A0C08] focus:outline-none focus:border-[#F21B0D] resize-y"
                />
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 px-5 py-3 bg-[#0A0C08] text-[#FFFFFF] font-mono-code text-xs font-bold uppercase hover:bg-[#F21B0D] transition-colors cursor-pointer disabled:opacity-60"
                >
                  <Plus className="w-4 h-4" />
                  <span>{editingId ? 'Save Changes' : 'Save Note'}</span>
                </button>

                {(draftTitle || draftBody || editingId) && (
                  <button
                    type="button"
                    onClick={handleEraseDraft}
                    className="inline-flex items-center gap-1.5 px-4 py-3 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] font-mono-code text-xs font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    <span>{editingId ? 'Cancel' : 'Clear'}</span>
                  </button>
                )}
              </div>
            </form>
          </section>

          {/* Right: Saved Notes List */}
          <section className="lg:col-span-7 p-5 sm:p-8 bg-[#FFFFFF] space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b-2 border-[#0A0C08] pb-3">
              <div className="font-mono-code text-xs font-bold uppercase text-[#0A0C08]">
                Your Notes · {notes.length} {notes.length === 1 ? 'Note' : 'Notes'}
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
              <div className="border-2 border-dashed border-[#0A0C08]/30 p-10 text-center space-y-2">
                <p className="font-display italic font-bold text-2xl text-[#0A0C08]">
                  Clean paper. Nothing written yet.
                </p>
                <p className="font-sans-ui text-sm text-[#0A0C08]/65">
                  Notes you save on the left will appear here.
                </p>
              </div>
            ) : (
              <div className="space-y-4">
                {notes.map((item) => {
                  const isEditing = editingId === item.id;
                  return (
                    <article
                      key={item.id}
                      className={`border-2 border-[#0A0C08] p-5 space-y-3 transition-colors ${
                        isEditing ? 'bg-[#F7F3EB]' : 'bg-[#FFFFFF]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-3 border-b border-[#0A0C08]/15 pb-2.5">
                        <div className="space-y-0.5 min-w-0">
                          <h3 className="font-sans-ui font-black text-lg text-[#0A0C08] break-words">
                            {item.title || 'Untitled Note'}
                          </h3>
                          <p className="font-mono-code text-[11px] font-bold text-[#0A0C08]/55 uppercase tabular-nums">
                            {formatNoteTime(item.updatedAt)}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleStartRewrite(item)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#0A0C08] font-mono-code text-[11px] font-bold uppercase hover:bg-[#0A0C08] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                          >
                            <Pencil className="w-3 h-3" />
                            <span>Rewrite</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => void handleDeleteNote(item.id)}
                            aria-label="Erase note"
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 border-2 border-[#0A0C08] bg-[#FFFFFF] text-[#F21B0D] font-mono-code text-[11px] font-bold uppercase hover:bg-[#F21B0D] hover:text-[#FFFFFF] transition-colors cursor-pointer"
                          >
                            <Trash2 className="w-3 h-3" />
                            <span>Erase</span>
                          </button>
                        </div>
                      </div>

                      <p className="font-serif-editorial text-base leading-relaxed text-[#0A0C08]/90 whitespace-pre-wrap break-words">
                        {item.body}
                      </p>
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
              {gistUrl ? 'Backed up to your account' : 'Saved on this device'}
            </span>
          </div>
          <MockPoetExploreStrip compact />
        </div>
      </footer>
    </motion.div>
  );
}
