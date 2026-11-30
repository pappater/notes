# Security Specification — IN TRANSIT URL Shortener

## 1. Data Invariants
1. **Identity Integrity**: Every `ShortLink` document in `/shortlinks/{code}` must set `ownerId == request.auth.uid`, and `ownerId` is strictly immutable after creation.
2. **Verified Creators**: Write operations (`create`, `update`, `delete`) and personal `list` queries require `request.auth != null && request.auth.token.email_verified == true`.
3. **Public Single-Link Resolution**: Unauthenticated visitors may perform single-document `get` on `/shortlinks/{code}` solely when `code` matches `^[a-zA-Z0-9_-]{3,24}$`, allowing public X.com link redirects without exposing collection-wide scraping (`allow list` requires ownership).
4. **URL Protocol Guard**: `targetUrl` must match `^https?://[^\s/$.?#].[^\s]*$` (`8 <= size <= 2048`) to block `javascript:` or `data:` open-redirect XSS payloads.
5. **Slug Consistency & No Hijacking**: On `create`, `incoming().code == code` must match the path parameter `{code}` and `resource` must not already exist; on `update`, `code`, `ownerId`, and `createdAt` remain immutable while only `['targetUrl', 'title', 'note', 'updatedAt']` may change.
6. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`.

## 2. Adversarial "Dirty Dozen" Payloads (Expected: PERMISSION_DENIED)
1. **Shadow Field Injection**: Create payload containing extra field `isVerified: true` -> rejected by `hasOnly(...)`.
2. **Identity Spoofing**: Create payload with `ownerId: "victim-uid"` != `request.auth.uid` -> rejected.
3. **Unverified Email Write**: Auth token with `email_verified: false` -> rejected by `isVerifiedUser()`.
4. **XSS Protocol Injection**: `targetUrl: "javascript:alert(1)"` -> rejected by `matches('^https?://...')`.
5. **Oversized URL Exhaustion**: `targetUrl` > 2048 chars -> rejected by `size() <= 2048`.
6. **Junk Document ID Poisoning**: Document path `/shortlinks/bad$slug!!` or 500-char ID -> rejected by `isValidShortCode(code)`.
7. **Slug Path Mismatch**: Path `/shortlinks/abcd` with body `{ code: "efgh" }` -> rejected by `incoming().code == code`.
8. **Fake Backdated Timestamp**: `createdAt` supplied as client Date instead of `request.time` -> rejected.
9. **Owner Transfer on Update**: Update changing `ownerId` -> rejected by `incoming().ownerId == existing().ownerId` and `affectedKeys().hasOnly(...)`.
10. **Slug Hijack by Non-Owner**: Non-owner attempting update or delete on existing `/shortlinks/abcd` -> rejected.
11. **Collection Scraping Query**: Unauthenticated or non-owner `list` query without `ownerId == request.auth.uid` -> rejected by `allow list`.
12. **Unmatched Collection Access**: Any read/write outside `/shortlinks/{code}` -> rejected by default-deny catch-all.
