import type { User } from 'firebase/auth';

export const QUICK_NOTE_TITLE_MAX = 140;
export const QUICK_NOTE_BODY_MAX = 8000;
export const QUICK_NOTES_GIST_FILENAME = 'notes-archive-quick-notes.json';

const LOCAL_STORE_PREFIX = 'notes_archive_quick_notes_v1';
const GIST_CRED_PREFIX = 'notes_archive_gist_creds_v1';

export interface QuickNoteItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
}

export interface QuickNotesUserBucket {
  profile: {
    uid: string;
    email: string;
    displayName: string;
    key: string;
  };
  updatedAt: string;
  noteCount: number;
  notes: QuickNoteItem[];
}

export interface QuickNotesGistDocument {
  schema: 'notes.quick_notes.v1';
  updatedAt: string;
  activeUserKey: string;
  user: {
    uid: string;
    email: string;
    displayName: string;
    key: string;
  };
  users: Record<string, QuickNotesUserBucket>;
}

export interface GistCredentials {
  token: string;
  gistId?: string;
  githubLogin?: string;
}

export function deriveUserKey(user: User | null): string {
  if (!user) return 'guest';
  const raw = user.email?.trim().toLowerCase() || user.uid;
  const sanitized = raw.replace(/[^a-z0-9]/g, '_').replace(/^_+|_+$/g, '');
  return sanitized || `uid_${user.uid.slice(0, 12)}`;
}

export function buildUserProfileInfo(user: User | null) {
  const key = deriveUserKey(user);
  return {
    uid: user?.uid || 'guest',
    email: user?.email || '',
    displayName: user?.displayName || (user ? 'Reader' : 'Guest'),
    key,
  };
}

export function buildEmptyGistDocument(
  user: User | null,
  notes: QuickNoteItem[] = []
): QuickNotesGistDocument {
  const now = new Date().toISOString();
  const profile = buildUserProfileInfo(user);
  return {
    schema: 'notes.quick_notes.v1',
    updatedAt: now,
    activeUserKey: profile.key,
    user: profile,
    users: {
      [profile.key]: {
        profile,
        updatedAt: now,
        noteCount: notes.length,
        notes,
      },
    },
  };
}

export function mergeNotesIntoGistDocument(
  existingDoc: QuickNotesGistDocument | null,
  user: User | null,
  notes: QuickNoteItem[]
): QuickNotesGistDocument {
  const now = new Date().toISOString();
  const profile = buildUserProfileInfo(user);
  const existingUsers = existingDoc?.users && typeof existingDoc.users === 'object'
    ? { ...existingDoc.users }
    : {};

  existingUsers[profile.key] = {
    profile,
    updatedAt: now,
    noteCount: notes.length,
    notes,
  };

  return {
    schema: 'notes.quick_notes.v1',
    updatedAt: now,
    activeUserKey: profile.key,
    user: profile,
    users: existingUsers,
  };
}

function sanitizeNoteItem(raw: unknown): QuickNoteItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = typeof obj.id === 'string' && obj.id.trim() ? obj.id.trim() : `qn_${Date.now()}`;
  const title = typeof obj.title === 'string' ? obj.title.slice(0, QUICK_NOTE_TITLE_MAX) : '';
  const body = typeof obj.body === 'string' ? obj.body.slice(0, QUICK_NOTE_BODY_MAX) : '';
  if (!title.trim() && !body.trim()) return null;
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;
  return { id, title, body, createdAt, updatedAt };
}

export function extractNotesForUser(
  doc: unknown,
  user: User | null
): { parsedDoc: QuickNotesGistDocument | null; notes: QuickNoteItem[] } {
  if (!doc || typeof doc !== 'object') {
    return { parsedDoc: null, notes: [] };
  }
  const obj = doc as Record<string, unknown>;
  const key = deriveUserKey(user);

  // Primary schema: { users: { [userKey]: { notes: [...] } } }
  if (obj.users && typeof obj.users === 'object') {
    const usersRecord = obj.users as Record<string, unknown>;
    const bucket = usersRecord[key];
    if (bucket && typeof bucket === 'object') {
      const rawNotes = Array.isArray((bucket as Record<string, unknown>).notes)
        ? ((bucket as Record<string, unknown>).notes as unknown[])
        : [];
      const notes = rawNotes.map(sanitizeNoteItem).filter((n): n is QuickNoteItem => Boolean(n));
      return { parsedDoc: obj as unknown as QuickNotesGistDocument, notes };
    }
    // User signed in cleanly into a shared Gist with no prior notes for this user
    return { parsedDoc: obj as unknown as QuickNotesGistDocument, notes: [] };
  }

  // Fallback legacy flat array/notes structure
  if (Array.isArray(obj.notes)) {
    const notes = obj.notes.map(sanitizeNoteItem).filter((n): n is QuickNoteItem => Boolean(n));
    return { parsedDoc: null, notes };
  }

  return { parsedDoc: null, notes: [] };
}

export function loadLocalQuickNotes(user: User | null): QuickNoteItem[] {
  try {
    const key = `${LOCAL_STORE_PREFIX}_${deriveUserKey(user)}`;
    const raw = localStorage.getItem(key);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(sanitizeNoteItem).filter((n): n is QuickNoteItem => Boolean(n));
  } catch {
    return [];
  }
}

export function saveLocalQuickNotes(user: User | null, notes: QuickNoteItem[]): void {
  try {
    const key = `${LOCAL_STORE_PREFIX}_${deriveUserKey(user)}`;
    localStorage.setItem(key, JSON.stringify(notes));
  } catch {
    // ignore storage quota errors
  }
}

export function loadGistCredentials(user: User | null): GistCredentials | null {
  try {
    const key = `${GIST_CRED_PREFIX}_${deriveUserKey(user)}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as GistCredentials;
    if (!parsed?.token || typeof parsed.token !== 'string') return null;
    return {
      token: parsed.token.trim(),
      gistId: parsed.gistId?.trim() || undefined,
      githubLogin: parsed.githubLogin?.trim() || undefined,
    };
  } catch {
    return null;
  }
}

export function saveGistCredentials(user: User | null, creds: GistCredentials | null): void {
  try {
    const key = `${GIST_CRED_PREFIX}_${deriveUserKey(user)}`;
    if (!creds || !creds.token.trim()) {
      localStorage.removeItem(key);
    } else {
      localStorage.setItem(
        key,
        JSON.stringify({
          token: creds.token.trim(),
          gistId: creds.gistId?.trim() || undefined,
          githubLogin: creds.githubLogin?.trim() || undefined,
        })
      );
    }
  } catch {
    // ignore storage errors
  }
}

interface GitHubGistFile {
  filename?: string;
  content?: string;
  truncated?: boolean;
  raw_url?: string;
}

interface GitHubGistResponse {
  id: string;
  html_url: string;
  description?: string;
  files?: Record<string, GitHubGistFile>;
}

function githubHeaders(token: string): Record<string, string> {
  return {
    Accept: 'application/vnd.github+json',
    Authorization: `Bearer ${token.trim()}`,
    'Content-Type': 'application/json',
  };
}

export async function verifyGitHubToken(token: string): Promise<{ login: string }> {
  const res = await fetch('https://api.github.com/user', {
    headers: githubHeaders(token),
  });
  if (!res.ok) {
    throw new Error(
      res.status === 401
        ? 'That access key was not recognized or has expired. Please try a fresh key.'
        : 'Unable to verify your backup account right now.'
    );
  }
  const data = (await res.json()) as { login?: string };
  return { login: data.login || 'account' };
}

export async function findOrLoadUserGist(
  creds: GistCredentials,
  user: User | null
): Promise<{
  gistId: string;
  htmlUrl: string;
  doc: QuickNotesGistDocument;
  notes: QuickNoteItem[];
}> {
  const headers = githubHeaders(creds.token);
  let targetGist: GitHubGistResponse | null = null;

  if (creds.gistId) {
    const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(creds.gistId)}`, {
      headers,
    });
    if (res.ok) {
      targetGist = (await res.json()) as GitHubGistResponse;
    } else if (res.status !== 404) {
      throw new Error('Could not open your saved backup right now.');
    }
  }

  if (!targetGist) {
    const listRes = await fetch('https://api.github.com/gists?per_page=50', { headers });
    if (!listRes.ok) {
      throw new Error('Could not reach your cloud backup right now.');
    }
    const list = (await listRes.json()) as GitHubGistResponse[];
    const match = list.find(
      (g) => g.files && Object.prototype.hasOwnProperty.call(g.files, QUICK_NOTES_GIST_FILENAME)
    );
    if (match) {
      const fullRes = await fetch(`https://api.github.com/gists/${match.id}`, { headers });
      if (fullRes.ok) {
        targetGist = (await fullRes.json()) as GitHubGistResponse;
      }
    }
  }

  if (targetGist?.files) {
    const file =
      targetGist.files[QUICK_NOTES_GIST_FILENAME] || Object.values(targetGist.files)[0];
    if (file) {
      let rawText = file.content || '';
      if (file.truncated && file.raw_url) {
        const rawRes = await fetch(file.raw_url);
        if (rawRes.ok) rawText = await rawRes.text();
      }
      try {
        const parsed = JSON.parse(rawText);
        const { parsedDoc, notes } = extractNotesForUser(parsed, user);
        const merged = mergeNotesIntoGistDocument(parsedDoc, user, notes);
        return {
          gistId: targetGist.id,
          htmlUrl: targetGist.html_url,
          doc: merged,
          notes,
        };
      } catch {
        // Fallback if gist file was empty or malformed JSON
      }
    }
  }

  // Create a fresh secret Gist with the current local notes for this user
  const initialNotes = loadLocalQuickNotes(user);
  const doc = buildEmptyGistDocument(user, initialNotes);
  const createRes = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      description: 'In Transit — Quick Notes JSON store',
      public: false,
      files: {
        [QUICK_NOTES_GIST_FILENAME]: {
          content: JSON.stringify(doc, null, 2),
        },
      },
    }),
  });

  if (!createRes.ok) {
    throw new Error('Could not set up your cloud backup right now. Please check your access key.');
  }

  const created = (await createRes.json()) as GitHubGistResponse;
  return {
    gistId: created.id,
    htmlUrl: created.html_url,
    doc,
    notes: initialNotes,
  };
}

export async function persistNotesToGist(
  creds: GistCredentials,
  existingDoc: QuickNotesGistDocument | null,
  user: User | null,
  notes: QuickNoteItem[]
): Promise<{ gistId: string; htmlUrl: string; doc: QuickNotesGistDocument }> {
  const nextDoc = mergeNotesIntoGistDocument(existingDoc, user, notes);
  const headers = githubHeaders(creds.token);
  const content = JSON.stringify(nextDoc, null, 2);

  if (creds.gistId) {
    const res = await fetch(`https://api.github.com/gists/${encodeURIComponent(creds.gistId)}`, {
      method: 'PATCH',
      headers,
      body: JSON.stringify({
        description: 'In Transit — Quick Notes JSON store',
        files: {
          [QUICK_NOTES_GIST_FILENAME]: { content },
        },
      }),
    });

    if (res.ok) {
      const updated = (await res.json()) as GitHubGistResponse;
      return {
        gistId: updated.id,
        htmlUrl: updated.html_url,
        doc: nextDoc,
      };
    }
    if (res.status !== 404) {
      throw new Error('Saved on this device, but could not sync backup right now.');
    }
  }

  // Fallback create if backup wasn't stored or was deleted externally
  const createRes = await fetch('https://api.github.com/gists', {
    method: 'POST',
    headers,
    body: JSON.stringify({
      description: 'In Transit — Quick Notes backup',
      public: false,
      files: {
        [QUICK_NOTES_GIST_FILENAME]: { content },
      },
    }),
  });

  if (!createRes.ok) {
    throw new Error('Saved on this device, but could not create a cloud backup right now.');
  }

  const created = (await createRes.json()) as GitHubGistResponse;
  return {
    gistId: created.id,
    htmlUrl: created.html_url,
    doc: nextDoc,
  };
}
