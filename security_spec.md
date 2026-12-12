# Security Specification: Village Cricket Live (VCL)

## 1. Data Invariants
1. **Default-Deny Catch-All**: Any collection or subcollection not explicitly matched is denied for both reads and writes.
2. **PII Isolation (`/users/{uid}`)**: User documents contain `email` and role fields; `get` is restricted strictly to the profile owner (`request.auth.uid == uid`) or a verified `ADMIN`. `list` on `/users` is restricted to verified `ADMIN`. Users cannot self-assign `ADMIN` or `SCORER` on creation and cannot modify their own `role`, `assignedMatchIds`, or `active` fields.
3. **Published Public Reads**: Public viewers (`VIEWER` or unauthenticated visitors) may only `get` or `list` documents in `tournaments`, `teams`, `players`, and `matches` where `resource.data.published == true`, and match subcollections (`innings`, `deliveries`, `score_state`, `broadcast_settings`) only when the parent match document has `published == true`.
4. **Immutable Ledger (`deliveries`, `events`, `activity_logs`)**: Scoring `events`, `deliveries`, and `activity_logs` cannot be updated or deleted from client SDKs (`allow update, delete: if false;`), preserving an immutable audit trail.
5. **Scorer Authorization**: Only verified `ADMIN` or a verified `SCORER` listed in `matches/{matchId}.data.assignedScorerIds` may create immutable `events`/`deliveries` or update `innings`/`score_state`/`broadcast_settings`.
6. **Path ID & Size Hardening**: Every document ID path parameter matches `^[a-zA-Z0-9_\-]+$` (`<= 128` chars), every string has explicit `.size()` bounds, arrays are bounded (e.g., `assignedScorerIds.size() <= 10`, `recentBalls.size() <= 12`), and server timestamps (`request.time`) are required for `createdAt` / `updatedAt`.

## 2. "Dirty Dozen" Adversarial Payloads (Must Return `PERMISSION_DENIED`)
1. **Self-Role Escalation (Create)**: Non-admin registers `/users/{uid}` with `role: "ADMIN"`.
2. **Self-Role Escalation (Update)**: Authenticated `VIEWER` updates `/users/{uid}` changing `role` to `"ADMIN"`.
3. **PII Cross-Read**: Authenticated `SCORER` attempts `get` on another user's `/users/{otherUid}`.
4. **Unpublished Match Leak**: Unauthenticated user queries `matches` without `where("published", "==", true)`.
5. **Public Score Tampering**: Unauthenticated or `VIEWER` user attempts to update `/matches/{matchId}/score_state/current`.
6. **Unassigned Scorer Write**: Authenticated `SCORER` not in `assignedScorerIds` attempts to write `/matches/{matchId}/events/{eventId}`.
7. **Immutable Delivery Mutation**: Assigned `SCORER` attempts `update` or `delete` on `/matches/{matchId}/deliveries/{deliveryId}`.
8. **Shadow Field Injection**: `ADMIN` creates a tournament with an extra undeclared field `"isVerified": true`.
9. **Spoofed Unverified Email**: User with admin email string but `email_verified: false` attempts admin write.
10. **Path ID Poisoning**: User attempts to create `/tournaments/<1500-char-id>` or invalid characters `../admin`.
11. **Client Timestamp Forgery**: `ADMIN` creates a tournament with backdated `createdAt` instead of `request.time`.
12. **Unbounded Array Bomb**: Scorer writes `recentBalls` array with 50 elements (`> 12` limit) on `score_state/current`.
