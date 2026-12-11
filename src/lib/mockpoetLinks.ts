export interface MockPoetFeatureLink {
  label: string;
  url: string;
  tag?: string;
}

export const MOCKPOET_HOME_URL = 'https://pappater.github.io/mockpoet/';
export const MOCKPOET_REPO_URL = 'https://github.com/pappater/mockpoet';

export const MOCKPOET_FEATURE_LINKS: MockPoetFeatureLink[] = [
  { label: 'Reading Room', url: 'https://pappater.github.io/mockpoet/', tag: 'Library' },
  { label: 'Email Digest', url: 'https://pappater.github.io/mockpoet/digest', tag: 'Daily' },
  { label: 'Daily Bitmaps', url: 'https://pappater.github.io/mockpoet/bitmaps', tag: 'Art' },
  { label: 'Crossword / Word Search', url: 'https://pappater.github.io/mockpoet/word-search', tag: 'Puzzle' },
  { label: 'Stray Ink & Poems', url: 'https://pappater.github.io/mockpoet/stray-ink', tag: 'Verse' },
  { label: 'Book Reader & EPUB', url: 'https://pappater.github.io/mockpoet/reader', tag: 'Novels' },
  { label: 'Tumblr Poem Bot', url: 'https://mockpoet.tumblr.com/', tag: 'Hourly' },
];
