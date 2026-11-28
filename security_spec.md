# Security Specification & Threat Model (Kith Family Hub)

## 1. Data Invariants
1. **PII Isolation**: `/users/{userId}` (which contains `email`) is readable and writable ONLY by `request.auth.uid == userId`. No family member can list or read another user's `/users/{userId}` document.
2. **Invite-Gated Membership**: `/familyInvites/{inviteCode}` forbids `list` completely (`allow list: if false`) so invite codes cannot be enumerated. Joining `/families/{familyId}/members/{memberId}` as a non-owner requires `memberId == request.auth.uid`, `role == 'member'`, and proving possession of a valid `inviteCodeUsed` whose `familyInvites` document maps to `familyId`.
3. **Master Gate Isolation**: Every family subcollection (`/events`, `/meals`, `/groceries`, `/tasks`, `/messages`, `/cards`, `/expenses`, `/members`) enforces `isFamilyMember(familyId)` on `read` and `write`. Revoking or leaving a family immediately removes access to all subcollections.
4. **Immutable Ownership & Timestamps**: `createdAt`, `createdBy`, `senderId`, `addedBy`, `paidBy`, and `ownerId` are immutable after creation and validated against `request.auth.uid` and `request.time`.
5. **Strict Field Allowlisting & Sizing**: Every create uses `hasAll` + `hasOnly`, every update uses `affectedKeys().hasOnly(...)`, and every string enforces `.size()` bounds.

## 2. Dirty Dozen Adversarial Payloads (Must Return PERMISSION_DENIED)
1. **Blanket User Scrape**: `list /users` as any authenticated user -> DENIED (`allow list: if false`).
2. **PII Cross-Read**: `get /users/victimUid` as attackerUid -> DENIED (`userId == request.auth.uid` fails).
3. **Invite Code Enumeration**: `list /familyInvites` -> DENIED (`allow list: if false`).
4. **Unauthorized Family Join (Bad Invite)**: `create /families/famA/members/attackerUid` with `inviteCodeUsed: "FAKE00"` -> DENIED (invite doc missing or mismatched `familyId`).
5. **Self-Privilege Escalation on Join**: `create /families/famA/members/attackerUid` with `role: "owner"` -> DENIED (`role == 'member'` required on invite join).
6. **Shadow Ghost Field**: `create /families/famA/groceries/item1` with `{ ..., isAdmin: true }` -> DENIED (`hasOnly` rejects unknown field).
7. **Author Spoofing in Chat**: `create /families/famA/messages/msg1` with `senderId: "victimUid"` -> DENIED (`senderId == request.auth.uid` fails).
8. **Timestamp Tampering**: `create /families/famA/expenses/exp1` with `createdAt: backdatedClientTime` -> DENIED (`createdAt == request.time` fails).
9. **Resource Exhaustion (1MB ID/String)**: `create /families/famA/groceries/<200charId>` or `name` of 5000 chars -> DENIED (`isValidId` + `name.size() <= 100`).
10. **Non-Member Subcollection Read**: `list /families/famA/cards` by user outside famA -> DENIED (`isFamilyMember(familyId)` fails).
11. **Member Role Hijack**: `update /families/famA/members/memberUid` by non-owner changing `role: "owner"` -> DENIED (`affectedKeys` on self-update excludes `role`).
12. **Unverified Email Bypass**: Any write when `request.auth.token.email_verified != true` -> DENIED (`isVerified()` fails).
