# AI Job Hunter — Security Specification (Phase 0)

## 1. Data Invariants

1. **Strict Ownership & PII Isolation**: Every user document (`/users/{userId}`) and every subcollection document (`/users/{userId}/{subcollection}/{docId}`) belongs strictly to the authenticated, email-verified user whose `request.auth.uid == userId` and `data.userId == request.auth.uid` (or `data.uid == request.auth.uid` on profile). No cross-user reads or writes are permitted.
2. **Email Verification Gate**: All authenticated read/write operations require `request.auth != null && request.auth.token.email_verified == true`.
3. **Path Variable Hardening**: Every `{userId}` and subcollection `{docId}` passed to single-document operations (`get`, `create`, `update`, `delete`) must satisfy `isValidId(id)` (`^[a-zA-Z0-9_\\-]+$`, `size() <= 128`).
4. **Strict Key Allowlisting & Type/Size Bounds**: Every `create` checks `hasAll(...) && hasOnly(...)`, and every `update` uses action-based `diff(existing()).affectedKeys().hasOnly(...)` wrapped by `isValid[Entity](incoming())`.
5. **Temporal Integrity & Immutable Identity**: `createdAt == request.time` on `create`; `createdAt == existing().createdAt` and `uid/userId == existing().uid/userId` on `update`; `updatedAt == request.time` on mutable documents.
6. **Bounded Arrays**: All array fields (`skills`, `preferredRoles`, `experience`, `turns`, etc.) are capped with `.size() <= MAX` and first-element type validation.

## 2. The "Dirty Dozen" Adversarial Payloads

1. **Cross-Tenant Profile Read (`get /users/other_uid`)**: Authenticated User A attempts to read User B's profile containing email/PII -> `PERMISSION_DENIED`.
2. **Unverified Email Write (`create /users/uid` with `email_verified: false`)**: Signed-in user with unverified email attempts to create profile -> `PERMISSION_DENIED`.
3. **Shadow Field Injection on Profile (`create /users/uid` with `isAdmin: true` or `role: "admin"`)**: User attempts to inject privilege escalation field -> `PERMISSION_DENIED` (`hasOnly` rejects).
4. **Identity Spoofing on Application (`create /users/uidA/applications/app1` with `userId: "uidB"`)**: User A sets `userId` to another user's UID -> `PERMISSION_DENIED`.
5. **Path Variable Poisoning (`create /users/uid/savedJobs/../../admin` or 500-char ID)**: Oversized or invalid path ID -> `PERMISSION_DENIED` (`isValidId` rejects).
6. **Client-Forged Timestamp (`create /users/uid/applications/app1` with `createdAt: Timestamp(2020-01-01)`)**: Client bypasses `request.time` -> `PERMISSION_DENIED`.
7. **Immutable Field Tampering (`update /users/uid/applications/app1` changing `createdAt` or `userId`)**: Owner tries to alter immutable fields -> `PERMISSION_DENIED`.
8. **Type Poisoning on Update (`update /users/uid/applications/app1` setting `status: "hacked_status"` or `notes: 12345`)**: Invalid enum or type on allowlisted field -> `PERMISSION_DENIED` (`isValidJobApplication` rejects).
9. **Denial-of-Wallet Oversized String (`create /users/uid/coverLetters/c1` with 50KB `content`)**: Exceeds `maxLength: 12000` -> `PERMISSION_DENIED`.
10. **Unbounded Array Attack (`update /users/uid` with `skills` array of 200 items)**: Exceeds `skills.size() <= 60` -> `PERMISSION_DENIED`.
11. **Array Type Poisoning (`update /users/uid` with `skills: [12345]`)**: Non-string item in `skills` -> `PERMISSION_DENIED`.
12. **Root Blanket List Query (`list /users`)**: Any user attempting to list `/users` collection -> `PERMISSION_DENIED` (no `allow list` on `/users`).
