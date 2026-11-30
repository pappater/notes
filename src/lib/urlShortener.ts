import {
  Timestamp,
  collection,
  deleteDoc,
  doc,
  getDoc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db, handleFirestoreError, OperationType } from './firebase.ts';
import { RESERVED_CODES } from './shortCode.ts';

// Synchronized verbatim with firebase-blueprint.json & firestore.rules
export const SHORT_CODE_MIN = 3;
export const SHORT_CODE_MAX = 24;
export const SHORT_CODE_PATTERN = /^[a-zA-Z0-9_-]{3,24}$/;
export const TARGET_URL_MIN = 8;
export const TARGET_URL_MAX = 2048;
export const TARGET_URL_PATTERN = /^https?:\/\/[^\s/$.?#].[^\s]*$/;
export const TITLE_MAX = 160;
export const NOTE_MAX = 280;

export interface ShortLinkRecord {
  code: string;
  targetUrl: string;
  title: string;
  note: string;
  ownerId: string;
  createdAtMs: number;
  updatedAtMs: number;
}

export interface ResolvedShortLink {
  code: string;
  targetUrl: string;
  title: string;
  note: string;
}

const CODE_ALPHABET = '23456789abcdefghijkmnopqrstuvwxyz';

export function normalizeTargetUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+/.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return trimmed;
}

export function validateTargetUrl(url: string): string | null {
  if (!url) return 'Please enter a website URL.';
  if (url.length < TARGET_URL_MIN || url.length > TARGET_URL_MAX) {
    return `URL must be between ${TARGET_URL_MIN} and ${TARGET_URL_MAX} characters.`;
  }
  if (!TARGET_URL_PATTERN.test(url)) {
    return 'Enter a valid http:// or https:// website address.';
  }
  try {
    const parsed = new URL(url);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') {
      return 'Only http:// and https:// URLs are allowed.';
    }
  } catch {
    return 'Enter a valid website address.';
  }
  return null;
}

export function validateCustomCode(
  code: string,
  knownPostCodes: Set<string>
): string | null {
  if (!code) return null;
  if (code.length < SHORT_CODE_MIN || code.length > SHORT_CODE_MAX) {
    return `Custom slug must be ${SHORT_CODE_MIN}–${SHORT_CODE_MAX} characters.`;
  }
  if (!SHORT_CODE_PATTERN.test(code)) {
    return 'Slug may only contain letters, numbers, hyphens, and underscores.';
  }
  const lower = code.toLowerCase();
  if (RESERVED_CODES.has(lower) || knownPostCodes.has(code) || knownPostCodes.has(lower)) {
    return 'This slug is reserved by an essay or site route. Choose another.';
  }
  return null;
}

export function generateShortCode(knownPostCodes: Set<string>, length = 4): string {
  for (let attempt = 0; attempt < 24; attempt++) {
    const bytes = new Uint8Array(length);
    crypto.getRandomValues(bytes);
    let candidate = '';
    for (let i = 0; i < length; i++) {
      candidate += CODE_ALPHABET[bytes[i] % CODE_ALPHABET.length];
    }
    if (!RESERVED_CODES.has(candidate) && !knownPostCodes.has(candidate)) {
      return candidate;
    }
  }
  return `u${Date.now().toString(36).slice(-4)}`;
}

function timestampToMs(val: unknown): number {
  if (val instanceof Timestamp) return val.toMillis();
  return Date.now();
}

export async function createShortLink(params: {
  rawUrl: string;
  customCode?: string;
  title?: string;
  note?: string;
  knownPostCodes: Set<string>;
}): Promise<ShortLinkRecord> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to create short links.');
  }

  const targetUrl = normalizeTargetUrl(params.rawUrl);
  const urlError = validateTargetUrl(targetUrl);
  if (urlError) throw new Error(urlError);

  const requestedCode = (params.customCode || '').trim();
  if (requestedCode) {
    const codeError = validateCustomCode(requestedCode, params.knownPostCodes);
    if (codeError) throw new Error(codeError);
  }

  const title = (params.title || '').trim().slice(0, TITLE_MAX);
  const note = (params.note || '').trim().slice(0, NOTE_MAX);

  let finalCode = requestedCode || generateShortCode(params.knownPostCodes);
  const docPath = `shortlinks/${finalCode}`;

  try {
    const existingSnap = await getDoc(doc(db, 'shortlinks', finalCode));
    if (existingSnap.exists()) {
      if (requestedCode) {
        throw new Error(`Slug "${finalCode}" is already taken. Try another one.`);
      }
      finalCode = generateShortCode(params.knownPostCodes, 5);
    }

    await setDoc(doc(db, 'shortlinks', finalCode), {
      code: finalCode,
      targetUrl,
      title,
      note,
      ownerId: user.uid,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    const now = Date.now();
    return {
      code: finalCode,
      targetUrl,
      title,
      note,
      ownerId: user.uid,
      createdAtMs: now,
      updatedAtMs: now,
    };
  } catch (err) {
    if (err instanceof Error && (err.message.includes('already taken') || err.message.includes('Slug'))) {
      throw err;
    }
    handleFirestoreError(err, OperationType.CREATE, docPath);
  }
}

export async function updateShortLink(params: {
  code: string;
  rawUrl: string;
  title?: string;
  note?: string;
}): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to edit short links.');
  }

  const targetUrl = normalizeTargetUrl(params.rawUrl);
  const urlError = validateTargetUrl(targetUrl);
  if (urlError) throw new Error(urlError);

  const title = (params.title || '').trim().slice(0, TITLE_MAX);
  const note = (params.note || '').trim().slice(0, NOTE_MAX);
  const docPath = `shortlinks/${params.code}`;

  try {
    await updateDoc(doc(db, 'shortlinks', params.code), {
      targetUrl,
      title,
      note,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, docPath);
  }
}

export async function deleteShortLink(code: string): Promise<void> {
  const user = auth.currentUser;
  if (!user || !user.emailVerified) {
    throw new Error('Please sign in with Google to delete short links.');
  }
  const docPath = `shortlinks/${code}`;
  try {
    await deleteDoc(doc(db, 'shortlinks', code));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, docPath);
  }
}

export async function resolveExternalShortLink(code: string): Promise<ResolvedShortLink | null> {
  if (!SHORT_CODE_PATTERN.test(code)) return null;
  const docPath = `shortlinks/${code}`;
  try {
    const snap = await getDoc(doc(db, 'shortlinks', code));
    if (!snap.exists()) return null;
    const data = snap.data();
    const targetUrl = typeof data.targetUrl === 'string' ? data.targetUrl : '';
    if (!TARGET_URL_PATTERN.test(targetUrl)) return null;
    return {
      code: typeof data.code === 'string' ? data.code : code,
      targetUrl,
      title: typeof data.title === 'string' ? data.title : '',
      note: typeof data.note === 'string' ? data.note : '',
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, docPath);
  }
}

export function subscribeUserShortLinks(
  uid: string,
  onLinks: (links: ShortLinkRecord[]) => void,
  onError: (err: Error) => void
): () => void {
  const q = query(collection(db, 'shortlinks'), where('ownerId', '==', uid));
  return onSnapshot(
    q,
    (snapshot) => {
      const records: ShortLinkRecord[] = [];
      snapshot.forEach((docSnap) => {
        const d = docSnap.data();
        if (typeof d.code !== 'string' || typeof d.targetUrl !== 'string') return;
        records.push({
          code: d.code,
          targetUrl: d.targetUrl,
          title: typeof d.title === 'string' ? d.title : '',
          note: typeof d.note === 'string' ? d.note : '',
          ownerId: typeof d.ownerId === 'string' ? d.ownerId : uid,
          createdAtMs: timestampToMs(d.createdAt),
          updatedAtMs: timestampToMs(d.updatedAt),
        });
      });
      records.sort((a, b) => b.createdAtMs - a.createdAtMs);
      onLinks(records);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, 'shortlinks');
      } catch (wrapped) {
        onError(wrapped instanceof Error ? wrapped : new Error(String(wrapped)));
      }
    }
  );
}
