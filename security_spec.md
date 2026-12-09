# STORY PIXEL AI — Security & Cross-User Isolation Specification

## 1. Data Invariants
1. **Strict Ownership**: Every top-level `/projects/{projectId}` document belongs to exactly one `ownerId` (`request.auth.uid`). No cross-user read, list, update, or delete is permitted.
2. **Master Gate on Subcollections**: Every subcollection under `/projects/{projectId}/*` (`episodes`, `characters`, `scenes`, `scripts`, `assets`, `jobs`, `history`, `timeline`) requires both `ownerId == request.auth.uid` on the child document AND parent verification via `get(/databases/$(database)/documents/projects/$(projectId)).data.ownerId == request.auth.uid` on writes.
3. **PII Isolation**: `/users/{userId}` holds email and profile details; `get/create/update` is strictly restricted to `request.auth.uid == userId`, and `list` is explicitly denied (`allow list: if false`).
4. **Verified Email Mandate**: All writes require `request.auth.token.email_verified == true`.
5. **Temporal Integrity**: `createdAt` and `updatedAt` must equal `request.time`; `ownerId`, `id`, `projectId`, and `createdAt` are immutable after creation.
6. **Size & Type Bounds (Denial-of-Wallet Guard)**: Every document ID matches `^[a-zA-Z0-9_\-]+$` (`1..128` chars), every string has explicit `.size()` bounds, arrays (`referenceImageUrls`, `characterIds`, `scenePrompts`, `versionHistory`) are strictly bounded (`<= 10..30`), and `inputConfiguration` maps are capped at `<= 60` keys.
7. **No Binary Blobs in Firestore**: `MediaAsset.url` is capped at 2000 characters; large binary payloads are rejected by rules and routed to `MediaStorageAdapter`.
8. **Terminal Job Locking**: `GenerationJob` documents with `status in ['completed', 'failed', 'unconfigured']` are immutable.
9. **User-Scoped Prompt Isolation**: `/users/{userId}/prompts/{promptId}` and `/users/{userId}/promptPresets/{presetId}` enforce strict `isOwner(userId)` + `ownerId == request.auth.uid`, valid enum values (`contentType`, `targetAi`, `generationMethod`), optional valid `projectId` and `episodeId`, and immutable `id`/`ownerId`/`createdAt`.
10. **AI Story Architect Master Gate & Workflow Integrity**: `/users/{userId}/storyArchitect/{architectId}` and its subcollections (`episodes/{episodeId}`, `promptPackages/{packageId}`) enforce strict `isOwner(userId)` + `ownerId == request.auth.uid`, parent ownership via `isArchitectOwner(userId, architectId)` on subcollection writes, valid workflow phase and approval status enums (`DRAFT`, `PENDING_APPROVAL`, `APPROVED`, `REJECTED`, `REVISED`), strict array/map size caps, and immutable `id`/`ownerId`/`architectId`/`createdAt`.

## 2. The "Dirty Dozen" Adversarial Payloads (Expected: PERMISSION_DENIED)
1. **Cross-User Project Read**: User B attempts `get(/projects/proj_userA)`.
2. **List Query Scraping**: User B queries `/projects` without `where('ownerId', '==', userB.uid)`.
3. **Owner Spoofing on Create**: User B creates `/projects/proj_fake` with `ownerId: userA.uid`.
4. **Shadow/Ghost Field Injection**: User A creates or updates a project with `{ isAdmin: true }` or `{ quotaBypass: true }`.
5. **Unverified Email Write**: Authenticated user with `email_verified: false` attempts project creation.
6. **ID Poisoning**: User A writes `/projects/../../etc/passwd` or a 500-char document ID.
7. **Timestamp Forgery**: User A creates a project with a client-supplied past `createdAt` instead of `serverTimestamp()`.
8. **Immutable Field Mutation**: User A updates `ownerId` or `createdAt` on an existing project.
9. **Orphan Subcollection Write**: User B writes `/projects/proj_userA/scenes/scene_1` claiming `ownerId: userB.uid`.
10. **PII Collection Scrape**: User B calls `get(/users/userA)` or `list(/users)`.
11. **Array Overflow / Type Poisoning**: User A sets `character.referenceImageUrls` to 50 items or `[12345]`.
12. **Terminal Job Tampering**: User A updates a `GenerationJob` whose status is already `completed`.
13. **Cross-User Prompt Access**: User B attempts to read/write `/users/userA/prompts/*` or `/users/userA/promptPresets/*`.
14. **Cross-User Story Architect & Orphan Episode Write**: User B attempts to read/write `/users/userA/storyArchitect/*` or write an episode under a non-existent `architectId`.
