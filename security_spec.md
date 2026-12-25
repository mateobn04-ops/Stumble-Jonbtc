# Security Specification — Stumble JonBTC Global Unique Usernames, Rooms, Friends & Game Invites

## 1. Data Invariants
1. **Unique Ownership**: Each `/usernames/{nameHash}` document is keyed by the 64-character lowercase SHA-256 hex digest of `name.trim().toLowerCase()`. Only a verified signed-in user may create it when it does not already exist, and only its `ownerUid` may delete it.
2. **No Updates to Claims**: `/usernames/{nameHash}` documents are immutable (`allow update: if false`). Changing a username requires an atomic `writeBatch` creating the new claim and deleting the old claim.
3. **Atomic Sync with Player Profile**: Creating or updating `/players/{userId}` requires `getAfter(/databases/$(database)/documents/usernames/$(incoming().nameHash)).data.ownerUid == request.auth.uid`, guaranteeing that a player cannot claim a name in their profile without holding the global reservation.
4. **No PII Exposure**: `/usernames`, `/players`, `/friendships`, and `/gameInvites` never store emails, phone numbers, or addresses.
5. **No Blanket List Queries**: `allow list: if false` on `/usernames`, `/players`, and `/rooms`; `allow list` on `/friendships` and `/gameInvites` strictly enforces `request.auth.uid in existing().participants`.
6. **Verified Accounts Only**: All reads and writes require `request.auth != null && request.auth.token.email_verified == true`.
7. **Immutable Identity & Creation Timestamps**: `ownerUid`, `nameHash` (on claims), `pairId`, `participants`, `requesterUid`, `fromUid`, `toUid`, and `createdAt` cannot be modified after creation.
8. **Friendship & Invite Relational Integrity**:
   - `/friendships/{pairId}` strictly validates `participants.size() == 2` with distinct UIDs matching `uid1` and `uid2`. Only the recipient (`request.auth.uid != existing().requesterUid`) can transition `status` from `'pending'` to `'accepted'`; once `'accepted'`, no updates are permitted (unfriending uses `delete`).
   - `/gameInvites/{inviteId}` requires `exists(/rooms/{roomCode})` AND an `'accepted'` `/friendships/{pairId}` document containing both `fromUid` and `toUid`. Only `toUid` can accept or decline a `'pending'` invite, and terminal states (`'accepted'`, `'declined'`) cannot be modified again.

## 2. The "Dirty Dozen" Attack Payloads
1. Unauthenticated write to `/usernames/{validHash}` -> `PERMISSION_DENIED`
2. Spoofed `ownerUid` (set to another user's UID) on `/usernames/{validHash}` -> `PERMISSION_DENIED`
3. Overwriting an existing `/usernames/{validHash}` owned by another user -> `PERMISSION_DENIED`
4. Updating `/usernames/{validHash}` (immutable record) -> `PERMISSION_DENIED`
5. Deleting another user's `/usernames/{validHash}` -> `PERMISSION_DENIED`
6. Shadow field injection (`isAdmin: true`) on `/players/{uid}` or `/friendships/{pairId}` -> `PERMISSION_DENIED`
7. Client-forged `createdAt` timestamp on `/players/{uid}` or `/gameInvites/{inviteId}` -> `PERMISSION_DENIED`
8. Unverified email token (`email_verified: false`) writing `/usernames/{validHash}` or `/friendships/{pairId}` -> `PERMISSION_DENIED`
9. Orphaned `/players/{uid}` referencing an unowned `nameHash` -> `PERMISSION_DENIED`
10. Sender self-accepting their own friend request (`requesterUid == request.auth.uid` updating `'pending'` -> `'accepted'`) -> `PERMISSION_DENIED`
11. Sending a `/gameInvites/{inviteId}` to a non-friend (no `'accepted'` `/friendships/{pairId}`) or referencing a non-existent `/rooms/{roomCode}` -> `PERMISSION_DENIED`
12. `list` query scraping `/usernames`, `/players`, or listing `/friendships` / `/gameInvites` without `array-contains` on `request.auth.uid` -> `PERMISSION_DENIED`
13. Deleting an active non-stale public room (`/rooms/PUBQ01`) by a non-host -> `PERMISSION_DENIED`
