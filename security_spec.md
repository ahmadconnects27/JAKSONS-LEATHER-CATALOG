# Security Specification — Leather Bag Catalog

## 1. Data Invariants
1. Every `/bags/{bagId}` document must have an `ownerId` strictly matching `request.auth.uid` on creation and immutable thereafter.
2. Every write operation requires an authenticated user with a verified email (`request.auth.token.email_verified == true`).
3. Document IDs (`{bagId}`, `{studioId}`) must match `^[a-zA-Z0-9_-]+$` and be $\le 128$ characters.
4. No shadow/unexpected fields may be written on `create` or `update` (`hasAll` + `hasOnly` on create; `affectedKeys().hasOnly(...)` + full `isValid*` on update).
5. `createdAt` is set strictly to `request.time` on creation and immutable on update; `updatedAt` must equal `request.time` on every write.
6. Public reads (`get` and `list`) are allowed ONLY for documents where `resource.data.visibility == 'public'` (bags) or `resource.data.isPublic == true` (studio get); private drafts are readable solely by `ownerId == request.auth.uid`.
7. Archived bags (`existing().availability == 'Archived'`) cannot have product details silently mutated without explicitly restoring availability via the status transition action.

## 2. The "Dirty Dozen" Adversarial Payloads
1. **Unauthenticated Bag Creation**: Anonymous client posts valid bag payload to `/bags/bag_1` -> `PERMISSION_DENIED`.
2. **Identity Spoofing**: Authenticated user `uid_A` creates `/bags/bag_2` with `ownerId: "uid_B"` -> `PERMISSION_DENIED`.
3. **Unverified Email Write**: User with `email_verified: false` creates `/bags/bag_3` -> `PERMISSION_DENIED`.
4. **Shadow Field Injection (Create)**: Authenticated owner includes `isFeatured: true` on create -> `PERMISSION_DENIED`.
5. **Shadow Field Injection (Update)**: Authenticated owner includes `adminApproved: true` on update -> `PERMISSION_DENIED`.
6. **ID Poisoning**: Authenticated owner creates `/bags/bad..id..with..1500chars` -> `PERMISSION_DENIED`.
7. **Timestamp Forgery**: Authenticated owner passes client timestamp for `createdAt` or `updatedAt` instead of `request.time` -> `PERMISSION_DENIED`.
8. **Immutable Owner Tampering**: Authenticated owner attempts to reassign `ownerId` on update -> `PERMISSION_DENIED`.
9. **Type / Bounds Poisoning**: Authenticated owner submits `price: -50` or `name` > 120 chars or `imageUrl` > 350,000 chars -> `PERMISSION_DENIED`.
10. **Cross-Owner Update/Delete**: Authenticated user `uid_B` attempts to update or delete `uid_A`'s bag -> `PERMISSION_DENIED`.
11. **Private Draft Scraping**: Unauthenticated visitor or `uid_B` queries `/bags` without `visibility == 'public'` or reads a `visibility == 'private'` bag -> `PERMISSION_DENIED`.
12. **Studio Key Mismatch**: User `uid_A` attempts to create `/studios/uid_B` -> `PERMISSION_DENIED`.
