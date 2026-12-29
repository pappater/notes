# Editorial, Voice & Sketch Rules — Archive of a Clueless Man

> **Always read this file before writing or editing any new post inside `_posts/`.** (Companion quick-reference for sketches: `ARTICLE_SKETCH_CONTEXT.md`. Fiction series bible: `SERIES_CONTEXT.md`.)

## 1. Structure — Pure Flowing Prose Only
- Do NOT include section headers, subheadings (`##`, `###`), numbered section titles, tables, bulleted lists, summary boxes, or bolded highlight labels inside the article body.
- Do NOT repeat the title inside the body text. Keep only the minimal frontmatter/metadata required to save and file the post; the body itself must read as one continuous, unbroken piece of writing from the first line to the last.
- Keep paragraphs breathing naturally—some long and winding as one thought leads to the next, some short and flat when a hard truth lands.

## 2. Balance Without Labels
- Never write a post that is completely one-sided—neither purely praise nor purely blame, neither all heroic nor all villainous. Every person, empire, book, idea, event, or community holds both light and damage, and the piece must carry both honestly.
- Never announce, label, or split the two sides. Do NOT use headings, lists, or phrases like "Positive", "Negative", "Pros", "Cons", "The Good Side", "The Dark Side", "Conclusion", "Key Takeaways", "Summary", "On the other hand, the bad part is…", or "To be balanced."
- Let both sides sit side by side inside the normal flow of the story—one plain paragraph showing what was built, saved, or meaningful, the next quietly showing what it cost, broke, erased, or hid. Never tell the reader what to feel or which side wins; let the reader discover it naturally.

## 3. Narration & Tone — Raw, Honest, Unpolished
- Match the raw, conversational, slightly restless tone of existing blog posts:
  - Start plainly—inside a thought, a small observation, or a direct question—never with dramatic cinematic hooks, grand essay intros, or textbook definitions.
  - Keep it human and unvarnished, like thinking out loud late at night instead of lecturing from a stage. Use simple, everyday English. Avoid stiff academic phrasing, hype words, poetic fluff, and slick transitions.
  - Be blunt and honest about uncertainty. If something is unclear, disputed, exaggerated in old records, or not publicly verified, say so plainly inside the flow of thought instead of pretending to know or inventing credits.
  - Don't wrap everything up in a neat moral lesson; leave the reader with an honest open thought that keeps echoing.

## 4. Depth — Keep Asking Deeper Questions Beyond the Prompt
- For every long article, essay, or case study, treat the prompt only as the starting door—never the boundary.
- Inside the continuous narrative, keep pushing further with sharper, harder, more uncomfortable follow-up questions:
  - When an explanation sounds too simple or blames one obvious villain, stop and flip it.
  - Look at the forgotten layers—not just kings, authors, or famous names, but ordinary workers, farmers, women, marginalized groups, local custodians, and people caught in the middle.
  - Separate myth from proof, rumor from record, romantic memory from harsh reality, and ask *how do we actually know this?* and *who benefits if we believe it?*
  - Pull out the maximum historical, social, human, and emotional depth the subject holds without ever turning it into a textbook outline.

## 5. Mandatory Article Sketches (Apply Automatically to Every New Post)
- **Mandatory Inclusion**: Every new article created inside `_posts/` MUST include at least **1 original hand-drawn sketch** automatically (**2–3** for long-form essays and case studies), even when not explicitly requested. Place them naturally between paragraphs where the mood shifts.
- **Exact Visual Style (Raw, Imperfect Human-Drawn Look & Feel)**:
  - **Background**: Flat, full-bleed smooth warm pale ivory / cream paper (`#F8F6F0`), with generous calm empty cream space across the upper third to half.
  - **Linework Only (Monochrome)**: Fine dark-charcoal/black fountain-pen or Micron-pen strokes only—fast, airy, slightly broken, expressive single-nib human hand-drawn urban-sketcher lines.
  - **Human Imperfection Rule**: Favor raw, imperfect, slightly uneven hand-drawn pen work—occasional double-drawn strokes, slight overshoot at corners, crooked organic geometry, and **one coherent grounded scene per sketch**. Avoid overly symmetrical, polished vector/clip-art looks, and do NOT scatter floating disconnected sticker icons or collage badges around the page.
  - **Minimal Texture**: Sparse light vertical or slanted hatch ticks only for hills, rock ridges, grass tufts, or stone steps; loose minimal twig/branch lines drifting softly from a corner when appropriate.
  - **Strict Negatives**: NO watercolor wash, NO color tints, NO heavy solid black ink fills, NO dense stippling, NO photorealism, NO 3D gloss, NO text/titles/letters/numbers (unless specifically crafting a shareable summary poster), NO watermarks, NO logos, NO physical notebook binding edges, NO desk surface, NO rounded corners, and NO borders/frames.
- **Originality, Accuracy & Transparency**:
  - For general history, essay, and culture sketches, generate purely from descriptive text prompts—do NOT pass reference photos, stock sketches, or copyrighted book covers into `ImagePaths`.
  - **User's Own Subject Exception**: When a personal trip or gear sketch depicts the author's *own* specific motorcycle (e.g., **Yamaha FZ V3 / FZ-S V3** — angular LED headlight cowl, sculpted tank shrouds with perforated side vents, lower belly pan, stubby upswept exhaust, 10-spoke alloy wheels, stepped single seat, NO round retro headlight / NO Royal Enfield silhouette / NO tall adventure windscreen) or exact real-life object from attached trip photos, pass the author's own attached photos as visual references so the sketch stays faithful while preserving the exact raw cream-paper fountain-pen style.
  - Depict the exact people, places, symbols, or moments described in that article. When discussing real books, archival plates, or museum objects, state plainly that the sketch is an original study and include plain reference links where readers can view the real originals.
- **Integration**:
  - Aspect ratio `4:3` for in-article sketches (`16:9` when specifically generating a shareable X.com summary sheet), saved to `/src/assets/images/`, embedded directly inside the Markdown post with a concise descriptive caption and a one-line closing italic `*Note on artwork:*`. Crop any accidental dark border/spine edges before finishing.

## 6. Uploaded Personal Photos, Journals & Postcards
- Never regenerate or AI-alter real trip photos, handwritten journal spreads, or postcards with `generate_image`.
- Rotate sideways notebook pages upright, gently crop distracting background clutter without clipping any ink/sketches, apply subtle brightness/contrast cleanup solely for crisp legibility, verify upright orientation visually, and save optimized `.jpg` copies into `/src/assets/images/`.

## 7. Collection Tagging
- Place curiosity, history, literature, art, heritage, infrastructure, and culture essays explicitly under:
  - `categories: clueless-mans-curious ...`
  - `tags: [clueless-mans-curious, ...]`
  so they always stay inside **Clueless Man's Curious** and never fall into **Code & Craft**.
- Keep personal motorcycle ride journals inside their respective series (e.g., `series: "Clueless Man - 2"`, `categories: clueless-man-2 travel bike ...`).
- Use selective inline hover/tap insight tooltips (`[term](#insight "short clear note")`) only for genuinely important acronyms, routes, historical terms, or regional words—never clutter every sentence.
