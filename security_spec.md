# Pingal (पिंगल) Firestore Security Specification

## 1. Data Invariants
1. Every document under `/users/{userId}` and its subcollections (`resumes`, `skillAssessments`, `mockBookings`, `dailyProgress`) belongs exclusively to `userId` (`ownerId == request.auth.uid`) and requires verified Google authentication (`request.auth.token.email_verified == true`).
2. Subcollection documents cannot be created unless the parent `/users/{userId}` document exists (Master Gate).
3. `ownerId` and `createdAt` are immutable after creation; `createdAt` on create and `updatedAt` on create/update must strictly equal `request.time`.
4. All document IDs match `^[a-zA-Z0-9_\-]+$` (<= 128 chars), all strings enforce explicit `.size()` ceilings, and all arrays enforce bounded `.size()` limits and first-element type checks when non-empty.
5. `mockBookings` with terminal status `'completed'` are locked against subsequent updates.
6. Global default-deny catch-all (`match /{document=**} { allow read, write: if false; }`) blocks every undeclared path.

## 2. The "Dirty Dozen" Adversarial Payloads (Must All Return PERMISSION_DENIED)
1. **Unauthenticated read** on `/users/u1`.
2. **Cross-user PII read** by authenticated `u2` attempting `get` on `/users/u1`.
3. **Unverified email write** where `request.auth.token.email_verified == false`.
4. **Identity spoofing on create** (`ownerId: "victimUid"` under `/users/attackerUid`).
5. **Shadow / Ghost field injection** (`isAdmin: true` added to `/users/u1` payload).
6. **ID poisoning** (creating `/users/u1/resumes/bad$id..with!spaces`).
7. **Denial-of-Wallet oversized string** (`summary` of 5,000 chars > 1200 limit).
8. **Unbounded array overflow** (`unlockedCourseIds` with 25 elements > 10 limit).
9. **Client timestamp forgery** (`createdAt: "2020-01-01T00:00:00Z"` instead of `request.time`).
10. **Immutable field tampering** (changing `ownerId` or `createdAt` during `update`).
11. **Terminal state mutation** (updating a `mockBookings` doc whose `existing().status == 'completed'`).
12. **Orphan subcollection write** (creating `/users/u1/resumes/r1` when `/users/u1` does not exist).
