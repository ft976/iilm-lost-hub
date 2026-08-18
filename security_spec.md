# Security Specification for LostHub IILM

## 1. Data Invariants

1. **User Profiles:** A user profile document ID must match the authenticated user's UID. A user can only update their own profile.
2. **Posts:** A post's `authorId` must match the authenticated user's UID upon creation. Only the author can update the post (e.g., to mark it as RECOVERED) or delete it.
3. **Comments:** A comment's `authorId` must match the authenticated user's UID. A comment must be attached to an existing post.
4. **Chats:** A chat must contain exactly two `participantIds`. Only participants can read or update the chat document.
5. **Messages:** A message's `senderId` must match the authenticated user's UID. The sender must be a participant in the parent chat. Only participants of the parent chat can read the messages.

## 2. The "Dirty Dozen" Payloads

1. **Identity Spoofing (Post Create):** User A tries to create a post where `authorId` is User B's UID. (Should fail)
2. **State Shortcutting (Post Update):** User A tries to update User B's post. (Should fail)
3. **Resource Poisoning (Post ID):** User tries to create a post with an ID longer than 128 characters or containing invalid characters. (Should fail)
4. **Value Poisoning (Post Status):** User updates post `status` to an invalid string like "INVALID_STATUS". (Should fail)
5. **Ghost Field (Shadow Update):** User tries to update their profile with `isAdmin: true`. (Should fail because of `hasOnly()`)
6. **Denial of Wallet (Array Size):** User creates a chat with 5 `participantIds`. (Should fail because `size() == 2` is enforced)
7. **Identity Spoofing (Comment Create):** User A creates a comment on a post with `authorId` set to User B. (Should fail)
8. **Orphaned Record (Comment Create):** User creates a comment on a post that does not exist. (Should fail due to `exists()`)
9. **Chat Read Bypass:** User C tries to read a chat between User A and User B. (Should fail)
10. **Message Read Bypass:** User C tries to read messages in a chat between User A and User B. (Should fail)
11. **Spoofed Sender (Message Create):** User A sends a message in a valid chat but sets `senderId` to User B. (Should fail)
12. **Unauthorized Message Create:** User C (not a participant) tries to create a message in a chat between User A and User B. (Should fail)

## 3. Test Runner
We will generate a `firestore.rules.test.ts` to verify these behaviors.
