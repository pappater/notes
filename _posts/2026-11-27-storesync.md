---
layout: post
title: "StoreSync — Why a Local Counter Shouldn't Wait for the Cloud"
date: 2026-11-27 23:10:00 +0530
categories: github code pos
---

If you have ever stood in a superstore billing queue when the internet blinks out for thirty seconds, you know what chaos looks like. The cashier stares at the spinning loader, the guy behind starts sighing loud, someone wants three hundred grams of loose dal weighed separately, and another regular customer says "write it in the notebook, anna, I'll pay on Friday." All the fancy cloud software people pitch assumes every shop runs on endless fiber and infinite patience. It was like that until you actually watch a real counter run from morning till day close.

That is where [StoreSync](https://github.com/pappater/StoreSync) (and its sibling codebase over at [StoreSync_One](https://github.com/pappater/StoreSync_One)) came from. Instead of shipping every barcode scan and rupee up to some distant server before printing a bill, the operational weight stays right inside the shop on local SQLite in WAL mode. No waiting around when the queue gets long. Counters, a stock manager's tablet, and a phone on the same Wi-Fi LAN talk straight to the shop box over WebSockets, so when one counter bills or updates a batch, the other screen knows it right away.

The parts I liked building most were the unglamorous, everyday things a real Indian retail store actually runs on:

- **Kadan Kanakku (கடன் கணக்கு) & WhatsApp UPI reminders:** Because every local shop runs on half-cash, half-trust, and reminding someone politely in Tamil and English beats scribbling across three torn paper ledgers and forgetting who owes what by the end of the month.
- **MRP-inclusive GST breakup & FEFO expiry batches:** Nobody at the till wants to sit doing CGST and SGST math by hand, or find out too late that an older batch got buried behind fresh stock from the wholesale market.
- **Pendrive-friendly backups:** Every startup and every six hours, SQLite takes a clean hot snapshot into `data/backups/`, and at day close the owner can just grab the `.db` or `.json` file onto a USB pendrive and walk home calm, knowing `data/` never even touches GitHub.

Sometimes I feel we make software too clever for our own pride, you know—adding layers and layers until even opening a drawer needs five clicks. With StoreSync, the whole point was just the opposite: make the billing fast enough that the cashier barely looks up from the basket, keep the store owner's numbers clean across branches and the Central Hub, and let the shop keep moving even when the outside cable gets cut. It goes like that. At the end, software is just another tool beside the weighing scale and the tea glass—if it works without drama, that's more than enough.
