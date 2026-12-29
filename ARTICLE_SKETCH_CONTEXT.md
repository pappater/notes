# Article Sketch Style & Mandatory Illustration Context

> Full editorial, voice, balance, depth, and tagging rules live in `/EDITORIAL_RULES.md`. Always refer to both files whenever creating a new article inside `_posts/`.

## Mandatory Rule
- **Every new article post** created inside `_posts/` **must include at least 1 original hand-drawn sketch** (**2–3** for long-form essays and case studies), even when the user does not explicitly ask for images.

## Exact Visual Style (Raw, Imperfect Human-Drawn Look & Feel)
Every generated article sketch must follow this minimalist **raw travel-journal fountain-pen urban sketch** aesthetic:
- **Background**: Flat, full-bleed smooth warm pale ivory / cream paper (`#F8F6F0`), with generous calm empty cream space across the upper third to half.
- **Linework ONLY (Monochrome)**: Fine dark-charcoal/black fountain-pen or Micron-pen strokes only — fast, airy, slightly broken, expressive single-nib human hand-drawn lines.
- **Human Imperfection Rule**: Prefer slightly uneven line weights, occasional double-drawn overshoot strokes, natural crooked geometry, and **one cohesive grounded scene per sketch**. Avoid overly slick, symmetrical, AI-polished vector/clip-art rendering, and do NOT scatter floating disconnected sticker icons or collage badges around the page.
- **Minimal Texture**: Sparse light vertical or slanted hatch ticks only for hills, stone steps, grass tufts, or rock ridges; loose minimal twig/branch lines drifting naturally from a corner or edge when fitting.
- **Strict Exclusions**: NO watercolor wash, NO color tints, NO heavy solid black ink fills, NO dense stippling, NO photorealism, NO 3D gloss, NO text, NO titles, NO letters, NO numbers (unless making an explicit shareable summary sheet), NO watermarks, NO logos, NO notebook binding edges, NO desk surface, NO rounded corners, and NO borders/frames.

## Originality & Real-Subject Accuracy
- **General essays (history, culture, literature, society, infrastructure)**: Generate purely from **descriptive text prompts only** — never pass reference photos, stock sketches, or copyrighted covers into `ImagePaths`, so nothing is ever traced or copied.
- **Personal trip / gear exception**: When sketching the author's *own* motorcycle (**Yamaha FZ V3 / FZ-S V3** — angular LED headlight cowl, sculpted tank shrouds with perforated side vents, lower belly pan, stubby upswept exhaust, 10-spoke alloy wheels, stepped single seat — NOT a round-headlight Royal Enfield or tall adventure bike) or specific object from attached user photos, reference the author's own uploaded photos so the silhouette is accurate while keeping the exact raw cream-paper fountain-pen look.
- Every sketch must depict the **exact place, object, symbol, or moment** described in that section of the article.

## Embedding & Naming Convention
- Aspect ratio: `4:3` (`16:9` only when explicitly generating a shareable X.com summary sheet).
- Save generated assets in `/src/assets/images/` and embed them directly in the Markdown post with a concise descriptive caption:
  `![Loose fountain-pen line sketch ...](/src/assets/images/<filename>.jpg)`
- Crop any accidental dark border/spine edges before finishing.
- Close with a brief one-line italic `*Note on artwork:*` describing the sketches (and distinguishing any real trip photos/journal pages/postcards).

## Collection Tagging Note
- Place curiosity, history, heritage, literature, infrastructure, and culture posts explicitly under:
  `categories: clueless-mans-curious ...`
  `tags: [clueless-mans-curious, ...]`
  so they always stay inside **Clueless Man's Curious** and never fall into **Code & Craft**.
