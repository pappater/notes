# Security Specification — IN TRANSIT Short Links & Quick Notes

## 1. Data Invariants
1. **Identity Integrity**: Every `ShortLink` in `/shortlinks/{code}` and every `QuickNote` in `/quickNotes/{noteId}` must set `ownerId == request.auth.uid`, and `ownerId` is strictly immutable after creation.
2. **Verified Creators**: Write operations (`create`, `update`, `delete`) and owner `list` queries require `request.auth != null && request.auth.token.email_verified == true`.
3. **Private Quick Notes Isolation**: Both `get` and `list` on `/quickNotes/{noteId}` require `isVerifiedUser() && resource.data.ownerId == request.auth.uid` so no user can ever read another user's private notes.
4. **Public Single-Link Resolution**: Unauthenticated visitors may perform single-document `get` on `/shortlinks/{code}` solely when `code` matches `^[a-zA-Z0-9_-]{3,24}$`, without exposing collection-wide `list` scraping.
5. **URL & Input Bounds**: `targetUrl` matches `^https?://[^\s/$.?#].[^\s]*$` (`8 <= size <= 2048`); QuickNote `id` matches `^[a-zA-Z0-9_-]{3,64}$`, `title <= 140`, `body <= 8000`.
6. **Immutable Metadata & Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`. On `QuickNote` update, only `['title', 'body', 'updatedAt']` may change while `id`, `ownerId`, `userKey`, and `createdAt` remain immutable.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection**: Create payload containing extra field `isAdmin: true` -> rejected by `hasOnly(...)`.
2. **Identity Spoofing**: Create `QuickNote` or `ShortLink` with `ownerId: "victim-uid"` != `request.auth.uid` -> rejected.
3. **Cross-User Note Read**: Authenticated non-owner `get` or `list` on another user's `/quickNotes/{noteId}` -> rejected.
4. **Unverified Email Write**: Auth token with `email_verified: false` -> rejected by `isVerifiedUser()`.
5. **XSS Protocol Injection**: ShortLink `targetUrl: "javascript:alert(1)"` -> rejected by `matches('^https?://...')`.
6. **Oversized Note Body Exhaustion**: QuickNote `body` > 8000 chars -> rejected by `size() <= 8000`.
7. **Junk Document ID Poisoning**: Path `/quickNotes/bad$id!!` or > 64 chars -> rejected by `isValidQuickNoteId(noteId)`.
8. **ID Path Mismatch**: Path `/quickNotes/note_a` with `{ id: "note_b" }` -> rejected by `incoming().id == noteId`.
9. **Fake Backdated Timestamp**: `createdAt` supplied as client Date instead of `request.time` -> rejected.
10. **Owner Transfer on Update**: Update changing `ownerId` or `userKey` -> rejected by `affectedKeys().hasOnly(...)` and immutability checks.
11. **Collection Scraping Query**: Unauthenticated or non-owner `list` query on `/shortlinks` or `/quickNotes` -> rejected by `allow list`.
12. **Unmatched Collection Access**: Any read/write outside `/shortlinks/{code}` and `/quickNotes/{noteId}` -> rejected by default-deny catch-all.
