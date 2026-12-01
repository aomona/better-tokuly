# chat — DM, groups, calls

Crate `tokuly-chat`, migrations `0600`–`0605`, API `tokuly.chat.v1` (`ConversationService`, `MessageService`,
`PovService`, `CallService`, `AssistService`, `AssistAdminService`; realtime `ChatEvent`). Depends on `identity`,
`social`, `stamp` and `media`.

Conversations between people: direct and group chat, calls, POV requests, an AI writing assistant and Tokuly Bot.

## Behaviour

- A direct conversation is unique per pair; who may start one is decided by the recipient's privacy audience and
  blocks. A non-friend's first messages are a message request the recipient accepts or declines; friends need none.
  A declined request stays declined.
- A group has a name, icon, an owner and admins, and a member cap. A group manager can remove only members below
  their role. When the owner's account goes, ownership passes to the longest-standing admin, else member.
- Messages: text (mentions, link previews), stamps, media and files, location shares, replies, forwards, system
  messages. Edit within a window, delete for everyone (a tombstone stays), pin, emoji reactions, read receipts,
  unread counts, mute, hide, per-conversation search. Members who cannot see an answered message get no quote of it.
- Unsending or editing never takes away a recipient's way to report: earlier versions are kept for reports
  (`chat_removed_texts`) and purged after a retention period; a takedown deletes them at once. The sender's data
  export lists theirs.
- Blocks make the direct conversation read-only for both sides (a live call fails, an open POV request is
  cancelled) and hide typing and presence between the two; groups are not touched.
- Co-presence: who has the conversation open. Everyone with it open suppresses their own message notifications;
  only members who share their online status are shown as present.
- POV request (from Bump): ask a friend for a live photo or video of where they are. One open request per
  conversation; it expires unanswered, and an unsaved answer loses its content after a day.
- Calls: direct and group voice/video on LiveKit. The domain owns call state (ring, answer, decline, join, leave,
  missed); LiveKit only carries media. A direct call that rings out ends as missed; in a group the members who did
  not answer are marked missed while the call stays open. Tokens cannot be revoked, so anyone who leaves a call that
  goes on (hang-up, removal, account deletion) is also removed from the room. Calls need all LiveKit settings;
  without them call RPCs fail with `CALLS_DISABLED`.
- AI assistant (optional): rewrite a draft, suggest replies, translate a message. It is available when an AI provider
  is enabled; message text leaves the server when it is used.
  - Providers: Anthropic, OpenAI, and an OpenAI-compatible server (LM Studio, Ollama, vLLM). Users pick among the
    enabled ones and may store their own Anthropic or OpenAI key, used only against the operator's base URL and
    model; users never set an address. A user's explicit choice is the only provider their text goes to.
  - Every request goes through `tokuly_core::egress` (public addresses, default ports). The one exception is the
    compatible provider's host when the operator grants `allow_private_host`, recorded in
    `chat.assist.provider_updated`.
  - Consent of the people quoted: 「AI に自分のメッセージを使ってもいい」 is off for minors and on for adults,
    fixed by age at account creation (unknown age counts as a minor); turning 18 changes nothing, so the setting
    never gives a birthday away. `RewriteDraft` sends only the caller's draft; `SuggestReplies` leaves out
    messages whose authors do not allow it and makes no request when nothing else remains; `TranslateMessage`
    refuses another person's message with `SENDER_DISALLOWS_AI`.
  - Never sent: names, handles, IDs, attachments, deleted messages, POV answers.
  - A refusal by the provider is `AI_REFUSED`. Anthropic requests may use the API's server-side fallback after a
    refusal; it is a setting.
- Tokuly Bot: an AI account (`@tokuly_bot`, bot badge) that answers any text in its direct conversation and, in
  groups, mentions of it or replies to it. It reads only messages of people who allow AI use (off by default for
  minors). In its direct conversation, with the person's leave tool by tool, it reads their own plans through the
  plans domain's read API for assistants (never in a group). It stays silent for bots, an asker who switched it
  off, blocks, suspended bots and read-only conversations, and answers each message once.

## For other domains

```rust
// Get or create the direct conversation of two users for a flow the server starts itself (a thank-you
// after a gift, demo bots). No privacy audience is consulted and nobody has to accept a request.
Chat::open_direct(&self, a: Uuid, b: Uuid) -> AppResult<Uuid>

// Post a text message as a member. Goes through the normal pipeline (unread counts, realtime,
// notifications, link preview) but skips request allowances and rate limits.
// Fails with CONVERSATION_NOT_FOUND (not a member), MESSAGE_EMPTY, TEXT_TOO_LONG,
// CONVERSATION_READ_ONLY (block, deleted account).
Chat::post_text(&self, conversation_id: Uuid, sender: Uuid, text: &str) -> AppResult<Uuid>

// Post a server notice (SYSTEM_EVENT_TYPE_NOTICE, no sender, pushed as `message_created`). It moves no
// unread counter, brings no hidden conversation back, requests no notification, cannot be reported or
// reacted to. Posted once per `key`; returns false when it was there already or dropped by the daily
// per-conversation cap. Fails with CONVERSATION_NOT_FOUND, NOTICE_KEY_INVALID, NOTICE_INVALID.
Chat::post_notice(&self, conversation_id: Uuid, key: &str, notice: Localized) -> AppResult<bool>
// The same for many conversations, queued as jobs and posted in the background.
Chat::queue_notices(&self, conversation_ids: &[Uuid], key: &str, notice: &Localized) -> AppResult<()>
tokuly_chat::direct_conversations_of(core, user_id) -> AppResult<Vec<Uuid>>    // any state

// The two people of a direct conversation, members or not; None for groups and unknown conversations.
// How a consumer that knows only a conversation learns who it connects (the server bridges it).
tokuly_chat::direct_members(core, conversation_id) -> AppResult<Option<(Uuid, Uuid)>>
```

## Events

Payload structs live in `tokuly_chat::events` and are written in the transaction of the change.

Emitted:

- `chat.conversation.created` — a direct conversation was opened or a group created (no actor for `open_direct`).
- `chat.member.joined` — a user was added to a group (once per initial member of a new group).
- `chat.member.left` — a user left, was removed, or lost the membership with their account.
- `chat.message.deleted` — deleted for everyone: by its sender, a manager above them, moderation (`moderated`), or
  because its last upload was taken down (no `deleted_by`).
- `chat.call.started` / `chat.call.ended` — ringing began / the call ended with its end reason, duration and
  everyone who was ever connected.
- `chat.assist.provider_updated` / `chat.assist.default_changed` — an admin saved an AI provider's operator settings
  or chose the default provider; the record of who changed the AI configuration (the API key itself is never in it).
- `subject.deleted` — shared event ([`docs/develop/backend/cross-domain.md`](../develop/backend/cross-domain.md))
  for each deleted message, so saves and share counts elsewhere go; deleting a conversation announces every
  message in it in the deleting transaction. The message stays reportable from what this domain keeps.

Sending a message emits no domain event (too frequent); it is counted in analytics.

Consumed by durable consumer `chat`, every handler idempotent:

- `identity.user.deleted` — memberships, reactions, call participations and co-presence go; their messages stay
  (the sender renders as a deleted user). Direct conversations turn read-only for the other side (a live call fails,
  a POV request is cancelled) and are deleted once both accounts are erased. Groups lose the member with the usual
  system message; a group nobody is left in is deleted and its uploads released.
- `identity.user.created` — stores the AI-consent and Tokuly Bot defaults by age (off for minors; see Behaviour).
- `identity.user.birthdate_given` — for a minor, turns consent and Tokuly Bot off unless the owner chose.
- `social.user.blocked` / `social.user.unblocked` — the direct conversation turns read-only / writable again.
- `social.friend.accepted` — a waiting message request between the two is accepted.
- `media.asset.ready` / `media.asset.failed` — messages showing the upload get the final attachment and are pushed
  again.
- `media.asset.deleted` — a takedown: the upload leaves every message; a media message left with nothing becomes a
  tombstone; a group using it as icon loses it.
- `admin.content.removed` — `SUBJECT_TYPE_CHAT_MESSAGE`: the message is deleted for everyone (`moderated`); other
  subject types are ignored.

## Realtime

`ChatEvent`, always user-scoped: every device of the members concerned, the actor's other devices included. Members
who declined a conversation receive nothing from it. Contract and ordering:
[`realtime.md#client-contract`](realtime.md#client-contract).

- `message_created` — any new message (user, system, call, POV) to members who can see it.
- `message_updated` — edited, deleted (tombstone), link preview, attachment finished/failed/removed, pinned, call or
  POV state changed.
- `reaction_changed` — a reaction was added or removed, with the new count of that emoji.
- `read_receipt` — a read cursor moved forward, to accepted members; reading a message request tells only the
  reader's own devices.
- `typing`, `presence` — to accepted members, without members in a block with the sender. `presence` carries the
  complete set of members shown as present.
- `conversation_updated` — shared fields to all members, or one member's own state (role, request accepted,
  preferences changed on another device).
- `conversation_removed` — the member left, was removed, hid the conversation or declined the request.
- `call` — a call started ringing, was answered, gained or lost a participant, or ended.

Bus subjects other crates depend on: typing arrives on `sys.typing` and co-presence on `sys.conversation_presence`,
both forwarded by the realtime gateway (`tokuly_core::presence`); signals from non-members and unwritable
conversations are dropped.

## Notifications

Through `tokuly_core::outbound::notify`; path `/chat/<conversation>`; the notify domain applies per-person mutes.

| Kind | Recipient | Channels | Notes |
|---|---|---|---|
| `chat.message` | other members | push | Collapsed per conversation. Not for members who muted it, have it open, are blocked with the sender (groups), or a pending/declined request. |
| `chat.mention` | mentioned members | push | `@handle` gets through a conversation mute, `@all` does not. |
| `chat.request` | recipient of a message request | inbox + push | Once per request; does not quote the message. |
| `chat.reaction` | author | push | Collapsed per message; not when muted, present or blocked; deduplicated per reacting person. |
| `chat.group` | users added to a group | inbox + push | Also for the initial members. |
| `chat.call` | callees | push, urgent while ringing | Direct calls and groups up to `MAX_RINGING_GROUP_MEMBERS` ring; larger groups get a normal push. A missed call replaces the ring with an inbox + push notice. Answering or declining on one device, or leaving the conversation, sends a silent `Stop` so other devices stop ringing. |
| `chat.pov` | other side of a POV request | inbox + push | `data.event` is `requested`, `answered` or `saved`. |

Analytics events `chat.message.send` and `chat.call.end`. Messages and call minutes feed the best-friend ranking
(`tokuly_social::graph::record_interaction`).

## Background work

- Job `chat.link_preview` — fetches a message's first link through `tokuly_media::link_preview` and pushes
  `message_updated`; a sweep re-queues lost lookups.
- Job `chat.bot_reply` — Tokuly Bot's answer to a message that addresses it; claims the message first so a
  redelivery answers nothing twice, then posts the answer or a fixed text (limit reached, assistant off, AI failed).
- Job `chat.notices` — posts `Chat::queue_notices` batches; conversations that are gone are skipped.
- Sweeps: co-presence (announces members who left silently), ringing time-out, call reconciliation against LiveKit
  (a joined participant who never connected, or has stopped being a member, is put out; skipped while LiveKit is
  unreachable; LiveKit webhooks are not used), POV expiry, removed-text purge, erased-direct sweep.

## Registrations

- Subject `SUBJECT_TYPE_CHAT_MESSAGE` (reports only): resolves for members who can see the message (not from before
  they joined or cleared history, not declined) and for reports also a deleted message while its kept text lives; an
  edited or deleted message reports as its version history. Owner is the sender; notices resolve nowhere.
- Exporter `chat`: conversations (with role and preferences), sent messages, reactions, calls, POV requests, AI
  settings and which own API keys exist (provider and last four characters, never the key).
- Asset holders `chat:message:<id>` (every upload a message shows, released when the message is deleted for everyone,
  a POV answer expires or the group goes) and `chat:icon:<id>`.
- LiveKit room `tokuly-call-<call id>`: created when the call starts, deleted when it ends; join tokens grant that
  room only and are short-lived.

## Settings

Groups: LiveKit (`TOKULY_LIVEKIT_*`: all four or none, a partial set is a startup error), call ringing time,
AI providers and limits, group size, edit window, message-request allowance, POV windows and message rate. Values
and defaults are in `tokuly.example.toml`. AI provider settings are initial values: once a provider is saved in the
staff console (`AssistAdminService`) the saved values win; operator keys are sealed and shown only as set plus last
four characters.
