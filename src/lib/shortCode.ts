export const RESERVED_CODES = new Set([
  'assets',
  'dist',
  'src',
  'post',
  'posts',
  'home',
  'archive',
  'shortener',
  'links',
  'link',
  'notes',
  'blog',
  'app',
  'docs',
  'index',
  '404',
]);

export function slugifyPostId(repoPath: string, postsDir = '_posts'): string {
  return repoPath
    .replace(/^\/+/, '')
    .replace(new RegExp(`^${postsDir}/`), '')
    .replace(/(\.md)+$/i, '')
    .replace(/\//g, '--');
}

export function extractDateFromFilename(filename: string): string | null {
  const leadingMatch = filename.match(/^(\d{4}-\d{2}-\d{2})/);
  if (leadingMatch) return leadingMatch[1];
  const anywhereMatch = filename.match(/(\d{4}-\d{2}-\d{2})/);
  return anywhereMatch ? anywhereMatch[1] : null;
}

export function parseIsoDateForPost(rawDate: string | undefined, filename: string): string {
  const fallbackDate = extractDateFromFilename(filename) || '2025-01-01';
  const candidate = rawDate?.trim() || fallbackDate;
  const ymd = candidate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (ymd) return `${ymd[1]}-${ymd[2]}-${ymd[3]}`;

  const parsed = new Date(candidate);
  if (!Number.isNaN(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallbackDate;
}

export function hashPostIdToBase36(id: string, salt = 0): string {
  let hash = 2166136261 ^ salt;
  for (let i = 0; i < id.length; i++) {
    hash ^= id.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const unsigned = hash >>> 0;
  return unsigned.toString(36).padStart(4, '0').slice(-4);
}

/**
 * Deterministically assigns permanent 4-character alphanumeric short codes.
 * Sorting oldest-first ensures adding new posts never shifts existing links.
 */
export function assignShortCodes<T extends { id: string; date: string; filename: string }>(
  items: T[]
): Map<string, string> {
  const oldestFirst = [...items].sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    return a.filename.localeCompare(b.filename);
  });

  const used = new Set<string>(RESERVED_CODES);
  const codeById = new Map<string, string>();

  for (const item of oldestFirst) {
    let salt = 0;
    let candidate = hashPostIdToBase36(item.id, salt);
    while (used.has(candidate)) {
      salt += 1;
      candidate = hashPostIdToBase36(item.id, salt);
    }
    used.add(candidate);
    codeById.set(item.id, candidate);
  }

  return codeById;
}

export function getAppBaseDir(knownCodes?: Set<string>): string {
  if (typeof window === 'undefined') return '/';

  let pathname = window.location.pathname || '/';
  pathname = pathname.replace(/\/index\.html$/i, '/');

  const segments = pathname.split('/').filter(Boolean);
  const last = segments[segments.length - 1];
  if (last && knownCodes?.has(last)) {
    segments.pop();
  }

  return segments.length > 0 ? `/${segments.join('/')}/` : '/';
}

export function buildShortPostUrl(shortCode: string, knownCodes?: Set<string>): string {
  if (typeof window === 'undefined') return `?p=${encodeURIComponent(shortCode)}`;

  const baseDir = getAppBaseDir(knownCodes);
  const origin = window.location.origin;

  // On production GitHub Pages builds, static /<shortCode>/index.html exists for ultra-clean X.com URLs.
  // In Vite dev preview, ?p=<shortCode> keeps relative ./assets/ working directly without 404.
  const isProd = typeof import.meta !== 'undefined' && Boolean(import.meta.env?.PROD);
  if (isProd) {
    return `${origin}${baseDir}${shortCode}`;
  }
  return `${origin}${baseDir}?p=${shortCode}`;
}
