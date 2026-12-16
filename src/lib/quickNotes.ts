import type { User } from 'firebase/auth';
import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { OperationType, auth, db, handleFirestoreError } from './firebase.ts';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const QUICK_NOTE_ID_MAX = 64;
export const QUICK_NOTE_ID_PATTERN = /^[a-zA-Z0-9_-]{3,64}$/;
export const QUICK_NOTE_TITLE_MAX = 140;
export const QUICK_NOTE_BODY_MAX = 8000;
export const USER_KEY_MAX = 128;

const LOCAL_STORE_PREFIX = 'notes_archive_quick_notes_v1';

export interface QuickNoteItem {
  id: string;
  title: string;
  body: string;
  createdAt: string;
  updatedAt: string;
  synced?: boolean;
}

export function deriveUserKey(user: User | null): string {
  if (!user) return 'guest';
  const raw = user.email?.trim().toLowerCase() || user.uid;
  const sanitized = raw
    .replace(/[^a-zA-Z0-9_.-]/g, '_')
    .replace(/^_+|_+$/g, '')
    .slice(0, USER_KEY_MAX);
  return sanitized || `uid_${user.uid.slice(0, 12)}`;
}

export function createQuickNoteId(): string {
  const rand = Math.random().toString(36).slice(2, 7);
  return `qn_${Date.now().toString(36)}_${rand}`;
}

function normalizeNoteId(rawId: unknown): string {
  if (typeof rawId === 'string') {
    const clean = rawId.trim().replace(/[^a-zA-Z0-9_-]/g, '_').slice(0, QUICK_NOTE_ID_MAX);
    if (QUICK_NOTE_ID_PATTERN.test(clean)) return clean;
  }
  return createQuickNoteId();
}

function sanitizeNoteItem(raw: unknown): QuickNoteItem | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const id = normalizeNoteId(obj.id);
  const title = typeof obj.title === 'string' ? obj.title.slice(0, QUICK_NOTE_TITLE_MAX) : '';
  const body = typeof obj.body === 'string' ? obj.body.slice(0, QUICK_NOTE_BODY_MAX) : '';
  if (!title.trim() && !body.trim()) return null;
  const createdAt = typeof obj.createdAt === 'string' ? obj.createdAt : new Date().toISOString();
  const updatedAt = typeof obj.updatedAt === 'string' ? obj.updatedAt : createdAt;
  return { id, title, body, createdAt, updatedAt, synced: Boolean(obj.synced) };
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

function timestampToIso(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (typeof val === 'string') return val;
  return new Date().toISOString();
}

export function subscribeUserQuickNotes(
  uid: string,
  onNotes: (notes: QuickNoteItem[], confirmedIds: Set<string>) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'quickNotes'), where('ownerId', '==', uid), limit(100));
  return onSnapshot(
    q,
    (snapshot) => {
      const items: QuickNoteItem[] = [];
      const confirmedIds = new Set<string>();
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        const id = normalizeNoteId(d.id || docSnap.id);
        const title = typeof d.title === 'string' ? d.title.slice(0, QUICK_NOTE_TITLE_MAX) : '';
        const body = typeof d.body === 'string' ? d.body.slice(0, QUICK_NOTE_BODY_MAX) : '';
        const isPending = docSnap.metadata.hasPendingWrites;
        if (!isPending) {
          confirmedIds.add(id);
        }
        items.push({
          id,
          title,
          body,
          createdAt: timestampToIso(d.createdAt),
          updatedAt: timestampToIso(d.updatedAt),
          synced: !isPending,
        });
      });
      items.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onNotes(items, confirmedIds);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'quickNotes');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}

const writeQueuesByNoteId = new Map<string, Promise<void>>();

export function saveCloudQuickNote(params: {
  id: string;
  title: string;
  body: string;
  isExistingCloudDoc: boolean;
}): Promise<void> {
  const safeId = normalizeNoteId(params.id);
  const previous = writeQueuesByNoteId.get(safeId) ?? Promise.resolve();

  const next = previous
    .catch(() => {
      // Allow subsequent saves even if an earlier queued save failed
    })
    .then(async () => {
      const user = auth.currentUser;
      if (!user || !user.emailVerified) return;

      const safeTitle = params.title.slice(0, QUICK_NOTE_TITLE_MAX);
      const safeBody = params.body.slice(0, QUICK_NOTE_BODY_MAX);
      const userKey = deriveUserKey(user);
      const docPath = `quickNotes/${safeId}`;
      const ref = doc(db, 'quickNotes', safeId);

      if (params.isExistingCloudDoc) {
        try {
          await updateDoc(ref, {
            title: safeTitle,
            body: safeBody,
            updatedAt: serverTimestamp(),
          });
          return;
        } catch (err) {
          const code = (err as { code?: string })?.code || '';
          // Firestore security rules return permission-denied when existing() is null on non-existent docs
          if (code !== 'not-found' && code !== 'permission-denied') {
            handleFirestoreError(err, OperationType.UPDATE, docPath);
          }
        }
      }

      try {
        await setDoc(ref, {
          id: safeId,
          ownerId: user.uid,
          userKey,
          title: safeTitle,
          body: safeBody,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, docPath);
      }
    });

  writeQueuesByNoteId.set(safeId, next);
  return next;
}

export async function deleteCloudQuickNote(id: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) return;
  const safeId = normalizeNoteId(id);
  const docPath = `quickNotes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'quickNotes', safeId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export async function eraseAllCloudQuickNotes(ids: string[]): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified || ids.length === 0) return;

  try {
    const batch = writeBatch(db);
    for (const rawId of ids.slice(0, 450)) {
      const safeId = normalizeNoteId(rawId);
      batch.delete(doc(db, 'quickNotes', safeId));
    }
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, 'quickNotes');
  }
}
