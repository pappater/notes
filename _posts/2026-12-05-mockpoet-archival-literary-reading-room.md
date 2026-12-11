---
layout: post
title: "MockPoet — Email Digests, Daily Bitmaps, Word Search & a Quiet Reading Room on Gists"
date: 2026-12-05 22:05:00 +0530
categories: github code tamil literature
---

There is a strange habit in software where people spin up an entire monthly SaaS cluster just to publish fifty poems or six short novels, and then shut everything down two years later because server bills feel heavier than the writing. [MockPoet](https://github.com/pappater/mockpoet)—running live at [pappater.github.io/mockpoet](https://pappater.github.io/mockpoet/)—keeps an expanding literary studio alive completely on **GitHub Pages and GitHub Gists**, with zero backend rent.

Powered by scheduled GitHub Actions and `gemini-4-hydrogen`, new prose, poems, puzzles, and visual bitmaps land quietly inside versioned Gists every day while the React 19 + Vite frontend stays calm and paper-first.

## What Lives Inside MockPoet Today

What began as an archival book reader has grown into a full multi-room literary paper:

- **The Main Library & Reader (`/reader`):** Six completed novels (*The Weight of Promises*, *The Indifferent Shore*, *Moonbound Devotion*, *The Sun Also Rises Again*, *Clueless Mind*, and *The Bureaucratic Odyssey*), 297 finished *Flying Banana* stories, ongoing daily dispatches in *The Paper Lantern*, bilingual **Tamil Poetry (`காற்றில் கலந்த கவிதை`)**, English verse suites (*Salt & Amber*, *Hydrogen Jukebox*, *Of Old Man*, *Wandering Minstrel*), chamber stage dramas, and bilingual *Pocket Wisdom & Kurals*.
- **Daily Email Digest (`/digest`):** A curated daily letter and 30-day browsable archive bringing fresh fiction excerpts, verse, and reading prompts straight to subscribers' inboxes without noisy algorithmic feeds.
- **Daily Bayer Bitmaps (`/bitmaps`):** Quiet monochrome animated ordered-dither (Bayer bitmap) visual studies generated daily to accompany the written work—small black-and-white mechanical prints that breathe slowly in the browser.
- **Crossword & Word Search (`/word-search`):** Daily literary Word Search and crossword grid puzzles built around vocabulary drawn from the reading room's stories and poems.
- **Stray Ink & Automated Poem Bots (`/stray-ink`):** Live chronological wire of short fugitive poems as they arrive, feeding automated hourly dispatches to the [`@mockpoet` Tumblr bot](https://mockpoet.tumblr.com/) and three-hour posts on X.

## Built for Long Reading, Not Quick Scrolling

Inside the long-form [Reader](https://pappater.github.io/mockpoet/reader), four paper tones (**Warm Paper**, **Sepia**, **Slate Soft**, and **Midnight Ink**) replace glaring `#FFFFFF` screens. You can toggle between continuous scroll and crisp **Book Pages**, highlight lines with Google Sign-In margin notes, and export complete editions offline as **Kindle `.epub`** files (`JSZip`) or **Unicode Tamil PDFs**.

All source code, scheduled Gist sync workflows, and daily automation scripts live openly at [github.com/pappater/mockpoet](https://github.com/pappater/mockpoet).
