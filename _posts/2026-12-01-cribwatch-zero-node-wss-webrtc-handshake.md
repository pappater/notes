---
layout: post
title: "CribWatch Under the Hood — Zero-Node WebRTC Handshakes Over WSS on GitHub Pages"
date: 2026-12-01 06:30:00 +0530
categories: github code webrtc
---

Most real-time web projects start with a familiar reflex: spin up an Express app, attach a `ws` WebSocket server, deploy it to a small VM or PaaS container, and let the backend broker every room join and WebRTC SDP exchange. For a few days that works fine—until you just want a nursery baby monitor ([CribWatch](https://github.com/pappater/CribWatch)) hosted straight out of GitHub Pages, installable on two spare phones at home, with zero Node server to keep alive at two in the morning.

GitHub Pages, of course, refuses to run Node. It serves static HTML, JavaScript bundles, and a service worker—nothing else. If you want two phones on the same home Wi-Fi (or across networks) to discover each other, exchange WebRTC offers, answers, and ICE candidates, and establish a direct peer-to-peer camera stream without ever touching a custom Node backend, the signaling plane has to shift completely into the browser.

In `CribWatch`, the answer turned out to be **MQTT over `wss://`** combined with **client-side Web Crypto**.

## Static Hosting Meets Live Signaling

When `CribWatch` builds in GitHub Actions (`.github/workflows/deploy-gh-pages.yml`), Vite compiles it with `VITE_BASE_PATH="/CribWatch/"` and `vite-plugin-pwa` generates an offline-ready Progressive Web App. There is no `/api/*` endpoint and no `/ws` endpoint waiting behind the origin. While the codebase still retains an optional `server.ts` for strictly offline LAN use, the default transport in `src/App.tsx` is `signalingMode = 'mqtt'`:

```ts
export const DEFAULT_MQTT_BROKERS = [
  'wss://broker.emqx.io:8084/mqtt',
  'wss://broker.hivemq.com:8884/mqtt',
];
```

Notice the scheme: **`wss://`**. Because GitHub Pages serves everything over HTTPS, browsers block plain `ws://` connections as mixed content—and camera access (`navigator.mediaDevices.getUserMedia`) itself requires a secure context. Connecting over TLS-encrypted WebSockets on ports `8084` and `8884` satisfies both browser security rules and lets two devices speak pub/sub in real time straight from `mqtt.js` inside the browser bundle.

If the primary broker fails to complete its WebSocket handshake within a 6.5-second watchdog window, `useSignaling.ts` cleanly tears down the client, advances `brokerIndexRef` to the fallback broker, and retries with bounded exponential backoff.

## Locking Down a Public Broker Without a Server

Using a public `wss://` broker immediately raises an obvious concern: anyone connected to `broker.emqx.io` could subscribe to `#` or guess predictable topic names like `cribwatch/room/4829` and watch signaling metadata—or worse, inject fake commands (`panic_buzzer`, camera tilt, night-vision preset switches) into your nursery room.

`CribWatch` closes that gap entirely inside `src/utils/roomCrypto.ts` using the browser's built-in `window.crypto.subtle` engine before a single byte hits the WebSocket.

1. **Opaque Topic Namespace Derivation**: When you enter a Room Code (`4829`) and a Room PIN, both phones compute a SHA-256 digest of `cribwatch:v1:${roomCode}:${roomPin}` and slice the first 12 bytes into a 24-character hex `topicId`. Every MQTT topic lives under `cw/v1/${topicId}/...`. Neither the human-readable room code nor the PIN ever crosses the wire as plain topic strings.
2. **Per-Message AES-GCM Sealing**: A second SHA-256 pass (`cribwatch-aes-key:v1:${roomCode}:${roomPin}`) derives a raw 256-bit `AES-GCM` `CryptoKey`. Before `publishMqttEncrypted()` publishes anything, it draws a fresh random 12-byte initialization vector (`crypto.getRandomValues(new Uint8Array(12))`), encrypts the serialized JSON payload, and wraps it in a tiny envelope:

```json
{
  "v": 1,
  "iv": "<base64-12-bytes>",
  "d": "<base64-aes-gcm-ciphertext>"
}
```

To the public MQTT broker, the traffic looks like meaningless base64 blobs bouncing across random hex topics. Any subscriber without the matching room code and PIN fails `subtle.decrypt()` silently and drops the packet.

## How the Handshake Happens Without Node

Once both the **Camera Unit** (the phone perched over the crib) and the **Parent Viewer** subscribe to `cw/v1/${ctx.topicId}/#` over `wss://`, the entire room lifecycle runs on five subtopics:

- `presence/${deviceId}` — **Retained** room presence cards. When a device connects, it publishes its encrypted `DeviceInfo` with `retain: true`. Better yet, it registers an MQTT **Last Will and Testament (`will`)** pointing to its own `presence/${deviceId}` topic with an empty payload (`''`) and `retain: true`. If a phone crashes or loses power abruptly, the broker itself clears the retained presence record—something you normally had to hand-code in a Node `ws.on('close')` handler.
- `signal/${targetDeviceId}` — Point-to-point WebRTC handshake envelopes addressed to a specific peer ID.
- `telemetry/${deviceId}` — Unretained live battery, charging status, thermal/FPS throttle state, and sound levels.
- `alerts` — Synchronized cry, motion, or charger-unplug events (`alert:new` and `alerts:sync` hydration when a parent reconnects).
- `cmd/${targetDeviceId}` — Remote parent triggers like two-way talk-back toggles or IR night-vision adjustments.

The WebRTC negotiation itself unfolds like a quiet relay race:

1. **Presence & Discovery**: The Parent Viewer joins, receives the Camera Unit's retained `presence` payload, decrypts it locally, and renders the nursery feed card.
2. **Offer Request**: The viewer publishes `{ fromId, signal: { type: 'request-offer' } }` to `cw/v1/${topicId}/signal/${cameraId}` over `wss://`.
3. **SDP Offer & Answer**: `CameraUnitView.tsx` instantiates `new RTCPeerConnection({ iceServers: [{ urls: 'stun:stun.l.google.com:19302' }], iceCandidatePoolSize: 4 })`, attaches the local `MediaStream` tracks, calls `createOffer()`, sets its local description, and seals the SDP offer back onto `signal/${viewerId}`. The viewer mirrors the dance with `setRemoteDescription()` and `createAnswer()`.
4. **Trickle ICE & Race Guard**: Both peers stream `onicecandidate` events as `ice-candidate` envelopes over the same `wss://` channel. Because ICE candidates often arrive milliseconds before `setRemoteDescription()` completes, both sides queue early candidates in `pendingIceRef` and flush them immediately once the remote SDP settles.

## Direct Wi-Fi Media, Zero Relay Bandwidth

The moment ICE completes, the `wss://` MQTT broker steps out of the media path completely. Audio and night-vision video flow directly peer-to-peer over UDP (usually straight across the living room router on local Wi-Fi), untouched by any public broker. If Wi-Fi drops briefly in the middle of the night, the camera phone doesn't wait for a human to refresh the page—it triggers `pc.createOffer({ iceRestart: true })` and pushes a fresh encrypted renegotiation over the reconnected `wss://` socket.

What started as a workaround for static GitHub Pages hosting ended up being a cleaner architecture than maintaining a Node signaling server: no dyno cold-starts, no TLS certificate renewals on a home server just to get `getUserMedia()` working, encrypted room isolation in 100 lines of Web Crypto, and automatic broker failover baked straight into the client.
