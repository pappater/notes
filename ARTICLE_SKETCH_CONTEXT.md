# Article Sketch Style & Mandatory Illustration Context

## Mandatory Rule
- **Every new article post** created inside `_posts/` **must include at least 1 original hand-drawn sketch** (2–3 for long-form essays), even when the user does not explicitly ask for images.

## Exact Visual Style (Look & Feel Only)
Every generated article sketch must follow this minimalist **travel-journal fountain-pen line sketch** aesthetic:
- **Background**: Full-bleed smooth warm pale ivory / cream paper (`#F8F6F0`), with generous calm empty cream space across the upper third/half.
- **Linework ONLY (Monochrome)**: Fine dark-charcoal/black fountain-pen or Micron-pen linework only — fast, airy, slightly broken, expressive single-nib human hand-drawn strokes.
- **Minimal Texture**: Light sparse vertical hatch ticks only for hills, stone steps, or rock ridges; loose minimal twig/branch lines drifting naturally from a corner or edge when fitting.
- **Strict Exclusions**: NO watercolor wash, NO color tints, NO heavy solid black ink blocks, NO dense stippling, NO photorealism, NO 3D gloss, NO text, NO titles, NO letters, NO watermarks, NO logos, NO notebook binding edges, NO borders/frames.

## Originality Rule (Never Copy Reference Images)
- Always generate sketches from **descriptive text prompts only** — never pass a reference photo/stock sketch into `ImagePaths`, so nothing is ever traced or copied.
- Every sketch must depict the **exact place, object, symbol, or moment** described in that section of the article.

## Embedding & Naming Convention
- Aspect ratio: `4:3`.
- Save generated assets in `/src/assets/images/` and embed them directly in the Markdown post:
  `![Sketch 1 — Loose fountain-pen line sketch ...](/src/assets/images/<filename>.jpg)`
- Close with a brief one-line italic `*Note on artwork:*` describing the sketches.

## Collection Tagging Note
- Place curiosity, history, heritage, literature, and culture posts explicitly under:
  `categories: clueless-mans-curious history heritage culture`
  `tags: [clueless-mans-curious, ...]`
  so they always stay inside **Clueless Man's Curious** and never fall into **Code & Craft**.
