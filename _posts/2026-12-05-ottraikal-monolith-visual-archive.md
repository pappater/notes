---
layout: post
title: "Ottraikal (ஒற்றைக்கல்) — Zero-Cost Visual Discovery Without an Algorithm"
date: 2026-12-05 21:10:00 +0530
categories: github code art
---

Every feed on the internet now feels like someone shouting over your shoulder trying to sell you something you clicked on by mistake three weeks ago. Back in the quiet corner of the web where sites like Archillect lived, you could open one black-and-white page at midnight, look at a brutalist concrete shadow or a grainy anatomical plate, and close the tab feeling calmer than when you opened it. That simple idea is why I built [Ottraikal](https://github.com/pappater/ottraikal)—titled **Monolith** inside the codebase, and named *ஒற்றைக்கல்* after a single carved stone standing upright without noise.

I didn't want a recommender backend, a paid vision API, or a database polling loop draining credits just to decide whether an image feels right. Instead, `Ottraikal` deploys straight to GitHub Pages as a static React and Vite archive powered by a small Node 20 script (`scripts/curate.mjs`) that speaks directly to `fetch` and `crypto` with zero paid APIs and zero extra packages.

## Measuring a "Feeling" Without Buying Tokens

Most scrapers pull whatever keyword hits the top of a search index and dump twenty random stock photos onto your screen. `Ottraikal` starts the other way around: before saving a single plate, `curate.mjs` samples both `archillect.com` and my own `pappater.tumblr.com` stream to build a live reference vocabulary—words like `monochrome`, `brutal`, `chiaroscuro`, `collage`, `kinetic`, `silhouette`, `etching`, and `liminal`.

Then it gathers candidates across open museum and photography collections—The Met, Cleveland Museum of Art, Art Institute of Chicago, Openverse, and Flickr—verifies real pixel dimensions and reachability, and keeps only frames whose score crosses the threshold (`MIN_SCORE = 74`). Every curated run writes cleanly into `public/curated-archive.json` so the static site never has to beg a live proxy to wake up.

## Canvas Math Inside the Browser

Once a frame lands on screen, `src/services/stimulation.ts` scores it locally at **$0 cost** using an offscreen HTML5 `<canvas>`:

- **Luminance Contrast & Edge Complexity:** Computing gradient contrast and silhouette density pixel by pixel instead of guessing from captions.
- **Chromatic Discipline & Symmetry:** Extracting a clean 5-color palette alongside tonal symmetry so noisy ad-banners drop straight to the bottom.
- **Personal Vault (`SavedPlate`):** If you sign in, plates you want to keep land in your private Firestore collection with sequential archival numbers—still, motion loop, or scientific figure.

It goes like that. Sometimes you don't need an engagement engine chasing clicks—you just want a quiet stone courtyard of monochrome stills, old museum woodcuts, and slow motion loops waiting whenever you open [github.com/pappater/ottraikal](https://github.com/pappater/ottraikal).
