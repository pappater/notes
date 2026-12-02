import type {
  ArchiveFilter,
  ArchiveSyncMeta,
  BlogPost,
  EssayHeading,
  EssayShelf,
  FlowProductionPack,
  FlowShot,
} from '../types/blog.ts';
import {
  assignShortCodes,
  extractDateFromFilename,
  hashPostIdToBase36,
  slugifyPostId,
} from './shortCode.ts';

const POSTS_PATH = '_posts';

// Eagerly bundle all markdown files inside /_posts/** in this repository at build time
const BUNDLED_MARKDOWN_MODULES = import.meta.glob('/_posts/**/*.md', {
  query: '?raw',
  import: 'default',
  eager: true,
}) as Record<string, string>;

function detectRepoLocation(): { owner: string; repo: string; branch: string; isGitHubPages: boolean } {
  if (typeof window !== 'undefined' && window.location.hostname.endsWith('.github.io')) {
    const owner = window.location.hostname.replace(/\.github\.io$/, '');
    const firstSegment = window.location.pathname.split('/').filter(Boolean)[0];
    const repo = firstSegment || `${owner}.github.io`;
    return { owner, repo, branch: 'main', isGitHubPages: true };
  }
  return { owner: '', repo: '', branch: 'main', isGitHubPages: false };
}

function encodeRepoPath(repoPath: string): string {
  return repoPath.split('/').map(encodeURIComponent).join('/');
}

function slugifyId(repoPath: string): string {
  return slugifyPostId(repoPath, POSTS_PATH);
}

function slugifyHeading(text: string): string {
  return (
    text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}\s-]/gu, '')
      .trim()
      .replace(/\s+/g, '-') || 'section'
  );
}

function formatHumanTitleFromFilename(filename: string): string {
  let clean = filename.replace(/(\.md)+$/i, '');
  clean = clean.replace(/^\d{4}-\d{2}-\d{2}-?/, '');
  clean = clean.replace(/-\d{4}-\d{2}-\d{2}$/, '');
  if (!clean) return filename;

  const words = clean.split(/[-_]+/).filter(Boolean);
  const smallWords = new Set([
    'a', 'an', 'and', 'as', 'at', 'but', 'by', 'for', 'in', 'of', 'on', 'or', 'the', 'to', 'vs', 'with',
  ]);

  return words
    .map((word, idx) => {
      if (/[^\x00-\x7F]/.test(word)) return word;
      if (word.length >= 2 && word === word.toUpperCase() && /[A-Z]/.test(word)) return word;
      const lower = word.toLowerCase();
      if (idx > 0 && idx < words.length - 1 && smallWords.has(lower)) return lower;
      return lower.charAt(0).toUpperCase() + lower.slice(1);
    })
    .join(' ');
}

function parseCategoriesValue(raw: string): string[] {
  const trimmed = raw.trim();
  if (!trimmed) return [];
  if (trimmed.startsWith('[') && trimmed.endsWith(']')) {
    return trimmed
      .slice(1, -1)
      .split(',')
      .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
      .filter(Boolean);
  }
  return trimmed
    .split(/\s+/)
    .map((s) => s.trim().replace(/^['"]|['"]$/g, ''))
    .filter(Boolean);
}

function parseFrontmatter(rawText: string): {
  hasFrontmatter: boolean;
  data: Record<string, string>;
  body: string;
} {
  const normalized = rawText.replace(/^\uFEFF/, '');
  const match = normalized.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  if (!match) {
    return { hasFrontmatter: false, data: {}, body: normalized };
  }

  const data: Record<string, string> = {};
  const lines = match[1].split(/\r?\n/);
  let currentKey: string | null = null;

  for (const line of lines) {
    const kv = line.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kv) {
      currentKey = kv[1].toLowerCase();
      let val = kv[2].trim();
      if (
        (val.startsWith('"') && val.endsWith('"')) ||
        (val.startsWith("'") && val.endsWith("'"))
      ) {
        val = val.slice(1, -1);
      }
      data[currentKey] = val;
    } else if (currentKey && /^\s+-\s+/.test(line)) {
      const item = line.replace(/^\s+-\s+/, '').trim().replace(/^['"]|['"]$/g, '');
      data[currentKey] = data[currentKey] ? `${data[currentKey]} ${item}` : item;
    }
  }

  return { hasFrontmatter: true, data, body: match[2] };
}

function cleanJekyllMarkdown(body: string): string {
  let cleaned = body;
  cleaned = cleaned.replace(/\{\{\s*site\.baseurl\s*\}\}/g, '');
  cleaned = cleaned.replace(/\{\{\s*['"]([^'"]+)['"]\s*\|\s*relative_url\s*\}\}/g, '$1');
  cleaned = cleaned.replace(/\{%\s*highlight\s+([a-zA-Z0-9_-]+)(?:\s+[^%]*)?%\}/g, '```$1');
  cleaned = cleaned.replace(/\{%\s*endhighlight\s*%\}/g, '```');
  cleaned = cleaned.replace(/\{%\s*(?:raw|endraw)\s*%\}/g, '');
  return cleaned.trim();
}

function extractFlowPack(markdown: string): {
  flowPack?: FlowProductionPack;
  withoutFlowPack: string;
} {
  const blockRegex = /<!--\s*FLOW_PACK\s*-->([\s\S]*?)<!--\s*\/FLOW_PACK\s*-->/i;
  const match = markdown.match(blockRegex);
  if (!match) {
    return { withoutFlowPack: markdown };
  }

  const rawBlock = match[1].trim();
  const withoutFlowPack = markdown.replace(blockRegex, '').trim();

  const formatMatch = rawBlock.match(/^- \*\*Format\*\*:\s*(.+)$/m);
  const styleMatch = rawBlock.match(/^- \*\*Visual Style\*\*:\s*(.+)$/m);
  const ingredientsMatch = rawBlock.match(/^- \*\*Ingredients\*\*:\s*(.+)$/m);
  const anchorMatch = rawBlock.match(/^- \*\*Episode Anchor Prompt\*\*:\s*`?([^`\n]+)`?$/m);

  const shotChunks = rawBlock.split(/(?=^###\s+Shot\s+)/m).filter((c) => /^###\s+Shot\s+/m.test(c.trim()));
  const shots: FlowShot[] = shotChunks.map((chunk) => {
    const titleMatch = chunk.match(/^###\s+(.+)$/m);
    const shotIngredients = chunk.match(/^- \*\*Ingredients\*\*:\s*(.+)$/m);
    const cameraMatch = chunk.match(/^- \*\*Camera\*\*:\s*(.+)$/m);
    const promptMatch = chunk.match(/^- \*\*Flow Prompt\*\*:\s*(?:`([\s\S]*?)`|(.+))$/m);
    const voTaMatch = chunk.match(/^- \*\*Voiceover \(TA[^)]*\)\*\*:\s*(.+)$/m);
    const voEnMatch = chunk.match(/^- \*\*Voiceover \(EN[^)]*\)\*\*:\s*(.+)$/m);

    return {
      title: titleMatch?.[1]?.trim() || 'Shot',
      ingredients: shotIngredients?.[1]?.trim() || '@BlankMan',
      camera: cameraMatch?.[1]?.trim() || '',
      prompt: (promptMatch?.[1] || promptMatch?.[2] || '').trim(),
      voiceoverTa: voTaMatch?.[1]?.trim() || '',
      voiceoverEn: voEnMatch?.[1]?.trim() || '',
    };
  });

  if (shots.length === 0) {
    return { withoutFlowPack };
  }

  return {
    withoutFlowPack,
    flowPack: {
      format: formatMatch?.[1]?.trim() || '9:16 Vertical (Shorts / Reels) · 7 × 8s',
      style: styleMatch?.[1]?.trim() || '',
      ingredients: ingredientsMatch?.[1]?.trim() || '@BlankMan, @TinBox',
      episodeAnchorPrompt: anchorMatch?.[1]?.trim(),
      shots,
    },
  };
}

function extractBilingualScenes(markdown: string): {
  scenes: { ta: string; en: string }[];
  tamilContent?: string;
  englishContent?: string;
  strippedMarkdown: string;
} {
  const sceneRegex = /<!--\s*SCENE:TA\s*-->([\s\S]*?)<!--\s*SCENE:EN\s*-->([\s\S]*?)<!--\s*\/SCENE\s*-->/g;
  const scenes: { ta: string; en: string }[] = [];
  let match: RegExpExecArray | null;

  while ((match = sceneRegex.exec(markdown)) !== null) {
    const ta = match[1].trim();
    const en = match[2].trim();
    if (ta || en) {
      scenes.push({ ta, en });
    }
  }

  const strippedMarkdown = markdown
    .replace(/<!--\s*\/?SCENE(?::(?:TA|EN))?\s*-->/g, '')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  if (scenes.length === 0) {
    return { scenes: [], strippedMarkdown };
  }

  return {
    scenes,
    tamilContent: scenes.map((s) => s.ta).filter(Boolean).join('\n\n---\n\n'),
    englishContent: scenes.map((s) => s.en).filter(Boolean).join('\n\n---\n\n'),
    strippedMarkdown,
  };
}

function detectLanguage(text: string): 'en' | 'ta' | 'mixed' {
  const tamilMatches = text.match(/[\u0B80-\u0BFF]/g) || [];
  const latinMatches = text.match(/[A-Za-z]/g) || [];
  if (tamilMatches.length === 0) return 'en';
  if (tamilMatches.length > latinMatches.length * 0.4) return 'ta';
  return 'mixed';
}

function classifyShelf(
  title: string,
  body: string,
  rawCategories: string[],
  language: 'en' | 'ta' | 'mixed'
): EssayShelf {
  const lowerCats = rawCategories.map((c) => c.toLowerCase());
  const hay = `${title} ${lowerCats.join(' ')} ${body.slice(0, 1200)}`.toLowerCase();

  if (language === 'ta' || lowerCats.includes('tamil')) {
    return 'Tamil';
  }

  const techKeywords = [
    'git', 'github', 'markdown', 'html', 'homebrew', 'sorting', 'multifactor',
    'auth', 'webscrap', 'scrape', 'genai', 'alexa', 'audit', 'deps', 'chunk',
    'code', 'mardown', 'random location app', 'pappater.github.io', 'round off',
  ];
  if (techKeywords.some((kw) => hay.includes(kw))) {
    return 'Code & Craft';
  }

  const travelKeywords = [
    'hills', 'jawadhu', 'jawadu', 'pulicat', 'pazhavanthangal', 'bangalore',
    'bike trip', 'panruti', 'charminar', 'muharram', 'thandarai', 'ecr',
    'bus stand', 'waterfall', 'temple', 'madurai', 'nellore', 'mathimalai',
    'pullalur', 'kalpakkam', 'illalur', 'tiger cave', 't.nagar',
  ];
  if (lowerCats.includes('travel') || travelKeywords.some((kw) => hay.includes(kw))) {
    return 'Travel & Places';
  }

  return 'Life & Reflections';
}

function extractHeadings(markdown: string): EssayHeading[] {
  const headings: EssayHeading[] = [];
  const seen = new Map<string, number>();
  let inCodeFence = false;

  for (const line of markdown.split(/\r?\n/)) {
    if (/^```/.test(line.trim())) {
      inCodeFence = !inCodeFence;
      continue;
    }
    if (inCodeFence) continue;

    const m = line.match(/^(#{1,3})\s+(.+)$/);
    if (m) {
      const level = m[1].length;
      const text = m[2].replace(/[*_`[\]]/g, '').trim();
      if (!text) continue;
      const baseId = slugifyHeading(text);
      const count = seen.get(baseId) || 0;
      seen.set(baseId, count + 1);
      const id = count === 0 ? baseId : `${baseId}-${count}`;
      headings.push({ id, text, level });
    }
  }
  return headings;
}

function buildExcerpt(markdown: string, title: string): string {
  const plain = markdown
    .replace(/<!--[\s\S]*?-->/g, ' ')
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/`[^`]*`/g, '')
    .replace(/!\[[^\]]*\]\([^)]*\)/g, '')
    .replace(/\[([^\]]+)\]\([^)]*\)/g, '$1')
    .replace(/^#{1,6}\s+.*$/gm, '')
    .replace(/^[>\-*+]\s+/gm, '')
    .replace(/[*_~]/g, '')
    .replace(/\s+/g, ' ')
    .trim();

  let summary = plain;
  if (summary.toLowerCase().startsWith(title.toLowerCase())) {
    summary = summary.slice(title.length).replace(/^[:.\-\s]+/, '').trim();
  }

  if (summary.length <= 190) return summary;
  const sliced = summary.slice(0, 187);
  const lastSpace = sliced.lastIndexOf(' ');
  return `${(lastSpace > 120 ? sliced.slice(0, lastSpace) : sliced).trim()}...`;
}

function parseDateSafe(
  rawDate: string | undefined,
  filename: string
): { iso: string; display: string; year: number; month: number } {
  const fallbackDate = extractDateFromFilename(filename) || '2025-01-01';
  const candidate = rawDate?.trim() || fallbackDate;

  const ymd = candidate.match(/^(\d{4})-(\d{2})-(\d{2})/);
  let parsed = new Date(candidate);
  if (Number.isNaN(parsed.getTime()) && ymd) {
    parsed = new Date(`${ymd[1]}-${ymd[2]}-${ymd[3]}T12:00:00Z`);
  }
  if (Number.isNaN(parsed.getTime())) {
    parsed = new Date(`${fallbackDate}T12:00:00Z`);
  }

  const iso = ymd ? `${ymd[1]}-${ymd[2]}-${ymd[3]}` : parsed.toISOString().slice(0, 10);
  const year = parsed.getUTCFullYear();
  const month = parsed.getUTCMonth() + 1;
  const display = new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(parsed);

  return { iso, display, year, month };
}

export function parseMarkdownPost(
  repoPath: string,
  sha: string,
  rawMarkdown: string
): BlogPost {
  const normalizedPath = repoPath.replace(/^\/+/, '');
  const filename = normalizedPath.split('/').pop() || normalizedPath;
  const { hasFrontmatter, data, body } = parseFrontmatter(rawMarkdown);
  const rawCleanedBody = cleanJekyllMarkdown(body);
  const { flowPack, withoutFlowPack } = extractFlowPack(rawCleanedBody);
  const { scenes, tamilContent, englishContent, strippedMarkdown } =
    extractBilingualScenes(withoutFlowPack);
  const cleanedBody = strippedMarkdown;

  let title = data.title?.trim() || '';
  if (!title) {
    const firstH1 = cleanedBody.match(/^#\s+(.+)$/m);
    if (firstH1) {
      title = firstH1[1].replace(/[*_`]/g, '').trim();
    }
  }
  if (!title) {
    title = formatHumanTitleFromFilename(filename);
  }

  const { iso, display, year, month } = parseDateSafe(data.date, filename);

  const rawCategories = [
    ...parseCategoriesValue(data.categories || ''),
    ...parseCategoriesValue(data.category || ''),
    ...parseCategoriesValue(data.tags || ''),
  ].filter((c) => !['jekyll', 'update'].includes(c.toLowerCase()));

  const language = detectLanguage(`${title} ${cleanedBody}`);
  const shelf = classifyShelf(title, cleanedBody, rawCategories, language);

  const plainForCount = cleanedBody
    .replace(/```[\s\S]*?```/g, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .trim();
  const wordCount = plainForCount ? plainForCount.split(/\s+/).filter(Boolean).length : 0;
  const readingTimeMinutes = Math.max(1, Math.round(wordCount / 210));

  const headings = extractHeadings(cleanedBody);
  const excerptSource = englishContent || cleanedBody;
  const excerpt = buildExcerpt(excerptSource, title);
  const encodedPath = encodeRepoPath(normalizedPath);
  const repoLoc = detectRepoLocation();

  const sourceUrl = repoLoc.isGitHubPages
    ? `https://github.com/${repoLoc.owner}/${repoLoc.repo}/blob/${repoLoc.branch}/${encodedPath}`
    : '';

  const series = data.series?.trim() || undefined;
  const parsedEpisode = data.episode ? Number.parseInt(data.episode, 10) : Number.NaN;
  const episode = Number.isFinite(parsedEpisode) ? parsedEpisode : undefined;

  const postId = slugifyId(normalizedPath);

  const hasPhotos = /!\[[^\]]*\]\([^)]+\)|<img\b/i.test(cleanedBody);
  const hasAudio = /\]\([^)]+\.(?:mp3|m4a|wav|ogg)(?:\?[^)]*)?\)|<audio\b/i.test(cleanedBody);

  return {
    id: postId,
    shortCode: hashPostIdToBase36(postId),
    filename,
    path: normalizedPath,
    sha,
    title,
    date: iso,
    displayDate: display,
    year,
    month,
    rawCategories: Array.from(new Set(rawCategories)),
    shelf,
    hasPhotos,
    hasAudio,
    language,
    excerpt,
    content: cleanedBody,
    wordCount,
    readingTimeMinutes,
    headings,
    hasFrontmatter,
    githubUrl: sourceUrl,
    rawUrl: `/${normalizedPath}`,
    series,
    episode,
    bilingualScenes: scenes.length > 0 ? scenes : undefined,
    tamilContent,
    englishContent,
    flowPack,
  };
}

export function matchesArchiveFilter(post: BlogPost, filter: ArchiveFilter): boolean {
  if (filter === 'All') return true;
  if (filter === 'Photos') return post.hasPhotos;
  if (filter === 'Audio') return post.hasAudio;
  if (filter === 'The Blank Man') {
    return (
      Boolean(post.series?.toLowerCase().includes('blank man')) ||
      post.rawCategories.some((c) => c.toLowerCase() === 'blank-man')
    );
  }
  if (filter === 'Clueless Man - 2') {
    return (
      post.series?.toLowerCase() === 'clueless man - 2' ||
      post.rawCategories.some((c) => c.toLowerCase() === 'clueless-man-2')
    );
  }
  return post.shelf === filter;
}

function sortPosts(posts: BlogPost[]): BlogPost[] {
  return [...posts].sort((a, b) => {
    if (b.date !== a.date) return b.date.localeCompare(a.date);
    return b.filename.localeCompare(a.filename);
  });
}

export function getStaticBundledPosts(): { posts: BlogPost[]; meta: ArchiveSyncMeta } {
  const repoLoc = detectRepoLocation();
  const postsList: BlogPost[] = [];

  for (const [modulePath, rawContent] of Object.entries(BUNDLED_MARKDOWN_MODULES)) {
    const normalizedPath = modulePath.replace(/^\/+/, '');
    postsList.push(parseMarkdownPost(normalizedPath, `local:${normalizedPath}`, rawContent));
  }

  const codeById = assignShortCodes(postsList);
  for (const post of postsList) {
    post.shortCode = codeById.get(post.id) || post.shortCode;
  }

  const posts = sortPosts(postsList);

  return {
    posts,
    meta: {
      owner: repoLoc.owner,
      repo: repoLoc.repo,
      branch: repoLoc.branch,
      postsPath: POSTS_PATH,
      repoUrl: repoLoc.isGitHubPages ? `https://github.com/${repoLoc.owner}/${repoLoc.repo}` : '',
      postsTreeUrl: repoLoc.isGitHubPages
        ? `https://github.com/${repoLoc.owner}/${repoLoc.repo}/tree/${repoLoc.branch}/${POSTS_PATH}`
        : '',
      totalCount: posts.length,
      syncedAt: new Date().toISOString(),
      cacheHit: true,
      staleFallback: false,
      newOrUpdatedCount: 0,
    },
  };
}
