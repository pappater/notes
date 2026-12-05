---
layout: post
title: "MockPoet — A Quiet Literary Reading Room Hosted on Gists and Pages"
date: 2026-12-05 22:05:00 +0530
categories: github code tamil literature
---

There is a strange habit in software where people build an entire SaaS backend just to publish fifty poems or six short novels, and then shut the server down two years later because paying monthly rent for twelve readers starts feeling silly. [MockPoet](https://github.com/pappater/mockpoet)—running live at [pappater.github.io/mockpoet](https://pappater.github.io/mockpoet/)—was my way of keeping an entire literary reading room alive on static GitHub Pages without paying a single rupee for servers.

Instead of a traditional database cluster, all serialized stories, daily poems, dramas, and bilingual aphorisms live inside **GitHub Gists** updated quietly on schedule by GitHub Actions using `gemini-4-hydrogen`. When you open the React 19 + Vite reader, it feels like an actual print library rather than a generic web feed.

## Six Rooms Inside One Archive

Over time, `MockPoet` grew into six distinct shelves—each with its own rhythm, cadence, and script tradition:

- **Completed Novels:** Six full-length editions sitting finished on the rack—*The Weight of Promises*, *The Indifferent Shore*, *Moonbound Devotion*, *The Sun Also Rises Again*, *Clueless Mind*, and *The Bureaucratic Odyssey*.
- **Daily Short Fiction:** Ongoing daily dispatches in *The Paper Lantern* alongside the finished 297-story *Flying Banana* archive.
- **English & Tamil Poetry:** *Salt & Amber*, *Hydrogen Jukebox*, *Of Old Man*, *Wandering Minstrel*, and **காற்றில் கலந்த கவிதை**—spanning Sangam landscapes, Bharathiyar cadences, Venba couplets, and modern *Pudukkavithai*, paired with the hourly `@mockpoet` Tumblr bot.
- **Essays, Stage Dramas & Kurals:** *The Curious Ledger* sorted by reading difficulty, three-act chamber mysteries like *The Clockmaker's Alibi* and *Glass Houses on Monsoon Street*, plus bilingual *Pocket Wisdom & Kurals*.

## Built for Long Reading, Not Quick Scrolling

Nothing breaks a story faster than staring at harsh `#FFFFFF` browser backgrounds or losing your spot in a Tamil book. Inside `MockPoet`, the reading studio gives you four paper tones (**Warm Paper**, **Sepia**, **Slate Soft**, and **Midnight Ink**), lets you toggle between continuous scroll and crisp **Book Pages**, highlights passages with personal margin notes synced via Google Sign-In, and packs complete editions offline into standards-compliant **Kindle `.epub`** files (`JSZip`) or **Unicode Tamil PDFs**.

And if you only want two lines of calm delivered to your day, you can turn on native desktop notifications or subscribe to daily Gmail story-gist digests—keeping the whole literary shelf ticking gently on top of GitHub Gists and Pages over at [github.com/pappater/mockpoet](https://github.com/pappater/mockpoet).
