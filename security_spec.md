# FormReady Studio Security Specification

## Data Invariants
1. `/users/{userId}`: Only the owning verified user (`request.auth.uid == userId`) or an admin can read or write a user document. Users can never self-assign elevated roles (`role` must remain `'student'`), modify another user's document, or forge server timestamps. Only admins can list all users.
2. `/analytics_events/{eventId}`: Authenticated verified users can only create `web` events with their own `userId` and `userEmail` and `createdAt == request.time`. Users can only read their own events; admins can read all events across `android` and `web`. Events are immutable to students.
3. `/ads/{adId}`: Only admins can create, deactivate, edit content, or delete ads. Public/student reads are strictly scoped to `resource.data.active == true`. Verified users may only increment `clicks` or `impressions` by exactly `+1` on currently active ads.
4. `/admins/{adminUid}`: Readable by the owner UID or admins; writable only by existing admins.

## The Dirty Dozen Adversarial Payloads
1. **Self-Admin Role Escalation**: User creates `/users/{uid}` with `{ role: "admin", ... }` -> Denied (`role == 'student'` enforced).
2. **Shadow Field Injection on User**: User creates `/users/{uid}` with extra field `isPremium: true` -> Denied (`hasOnly` enforced).
3. **Unverified Email Spoofing**: Unverified token (`email_verified: false`) claiming `vm90977875@gmail.com` tries to read `/users` or write `/ads` -> Denied (`email_verified == true` required).
4. **Cross-User PII Read**: Student A tries `get(/users/studentB)` or `list(/users)` -> Denied (`isOwner` or `isAdmin` required).
5. **Immutable Field Tampering**: Student updates `/users/{uid}` changing `createdAt` or `userId` -> Denied.
6. **Timestamp Spoofing**: Client sends `createdAt: Timestamp(2020-01-01)` on `/analytics_events/{id}` -> Denied (`== request.time`).
7. **Analytics Identity Spoofing**: Student A logs `/analytics_events/{id}` with `userId: "studentB"` -> Denied (`incoming().userId == request.auth.uid`).
8. **Platform Forgery**: Web client submits `/analytics_events/{id}` with `platform: "android"` -> Denied (`platform == 'web'` enforced on client creates unless admin).
9. **Unauthorized Ad Creation**: Student creates `/ads/malicious` -> Denied (`isAdmin()` required).
10. **Unbounded Ad List Query**: Non-admin queries `/ads` without `active == true` constraint -> Denied (`isAdmin() || resource.data.active == true`).
11. **Ad Metric Tampering**: Student updates `/ads/{adId}` setting `clicks: 999999` or changing `mediaUrl` -> Denied (`clicks == existing().clicks + 1` and `affectedKeys().hasOnly(['clicks', 'updatedAt'])`).
12. **Resource Poisoning via Oversized ID**: Client writes `/analytics_events/{150-char-invalid-id}` -> Denied (`isValidId` <= 128 chars alphanumeric/dash/underscore).
