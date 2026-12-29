# Security Specification — CAT Strategy AI 2027

## 1. Data Invariants
1. Every document inside `/users/{userId}` and its subcollections (`tasks`, `assessments`, `mistakes`, `strategies`, `journal`, `watpi`) must be owned strictly by `userId`.
2. `ownerId` must equal `request.auth.uid` on create and remain immutable on update.
3. No unverified email (`request.auth.token.email_verified != true`) may read or write any user record.
4. No PII (`email`, `phone`, `address`) is stored in Firestore documents; authentication identity stays in Firebase Auth.
5. `createdAt` is strictly validated against `request.time` on create and immutable on update; `updatedAt` must equal `request.time` on create and update.
6. Every string field enforces `.size()` bounds; every array field enforces `.size() <= MAX` and checks element 0 type when non-empty.
7. Every document ID matches `^[a-zA-Z0-9_\-]+$` and has length <= 128.
8. Every subcollection document creation verifies the parent `/users/{userId}` profile document exists (no orphaned records).
9. No blanket `allow read: if isSignedIn()` or `allow list: if isSignedIn()` exists anywhere.

## 2. The "Dirty Dozen" Attack Payloads (All Must Return PERMISSION_DENIED)
1. **Cross-user profile read**: User B (`uid_b`) reads `/users/uid_a`.
2. **Identity spoofing on create**: User A creates `/users/uid_a/tasks/t1` with `ownerId: "uid_b"`.
3. **Shadow field injection**: User A creates `/users/uid_a` with an extra field `isAdmin: true`.
4. **Unverified email write**: User A with `email_verified: false` writes `/users/uid_a`.
5. **ID poisoning**: User A writes `/users/uid_a/tasks/` with a 200-character document ID containing `$`.
6. **Value poisoning on update**: User A updates `/users/uid_a/tasks/t1` setting `title` to a 500-char string.
7. **Timestamp forgery**: User A creates `/users/uid_a/journal/j1` with a past client timestamp for `createdAt`.
8. **Immutable field mutation**: User A updates `/users/uid_a/tasks/t1` changing `ownerId` or `createdAt`.
9. **Terminal/archived strategy resurrection**: User A updates a `StrategyPlan` whose `status` is `'archived'`.
10. **Unbounded array injection**: User A writes `/users/uid_a/assessments/a1` with 25 items in `weakTopics`.
11. **Out-of-range academic metric**: User A sets `tenthPercent: 150` on `/users/uid_a`.
12. **Cross-user list scraping**: User B executes a collection list query on `/users/uid_a/assessments`.
