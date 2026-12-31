# Security Specification — Portfolio & Background Storage Rules

## 1. Data Invariants
1. Public visitors can ONLY read public portfolio documents (`/portfolio/{docId}`) and section backgrounds (`/section_backgrounds/{sectionId}`).
2. Only the verified portfolio owner (`email == 'chvishnuvardhan371@gmail.com'` with `email_verified == true`, OR an existing UID document in `/admins/{uid}`) may create, update, or delete any document.
3. No client may read or write `/admin_settings/{docId}` or `/admins/{uid}` unless authenticated as a verified admin.
4. Every write validates exact allowed keys (`hasAll` + `hasOnly`), field types, string/list size bounds, numeric ranges, and server timestamp integrity (`request.time`).
5. Document IDs match `^[a-zA-Z0-9_\-]+$` and are `<= 128` characters.

## 2. Dirty Dozen Negative Test Payloads
1. Unauthenticated `setDoc('/portfolio/profile', ...)` -> PERMISSION_DENIED
2. Non-admin verified user `setDoc('/portfolio/projects', ...)` -> PERMISSION_DENIED
3. Spoofed email (`email == 'chvishnuvardhan371@gmail.com'`, `email_verified == false`) writing `/section_backgrounds/overview` -> PERMISSION_DENIED
4. Non-admin reading `/admin_settings/security` -> PERMISSION_DENIED
5. Self-escalation: non-admin creating `/admins/<ownUid>` -> PERMISSION_DENIED
6. Shadow field injection: admin writing `/section_backgrounds/overview` with extra key `isRoot: true` -> PERMISSION_DENIED
7. Oversized background image URL (`> 850000` chars) in `/section_backgrounds/overview` -> PERMISSION_DENIED
8. Out-of-range `overlayOpacity: 250` or `blur: 99` in `/section_backgrounds/overview` -> PERMISSION_DENIED
9. Invalid document ID containing spaces/symbols in `/section_backgrounds/bad id!` -> PERMISSION_DENIED
10. Client-forged timestamp (`updatedAt: "2099-01-01"`) instead of `request.time` -> PERMISSION_DENIED
11. Unbounded array (`> 100` items) in `/portfolio/projects` -> PERMISSION_DENIED
12. Unknown collection write `/secret_dump/1` -> PERMISSION_DENIED (default deny)
