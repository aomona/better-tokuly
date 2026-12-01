# ask — 質問箱・ほめ投票

Crate `tokuly-ask`, migration `1800_ask.sql`, API `tokuly.ask.v1` (`QuestionBoxService`, `PromptService`,
`ComplimentService`, `AskModerationService`, realtime `AskEvent`). Depends on `identity`, `social`, `media`,
`stamp` and `wallet` (ledger functions only).

Anonymous question boxes (質問箱), prompts (お題: the owner asks friends something and collects responses) and
compliment polls (ほめ投票: rounds of positive questions, four friends each; the picked friend gets an anonymous
"flame", hints about the voter cost coins, finishing a round earns coins). Owners publish answers to a Q&A page
with an audience (public, friends) or keep them private; answers can be liked and commented through
[engagement](engagement.md#for-other-domains).

## Behaviour

Anonymity is the product here. Questions, prompt responses and flames are anonymous unless the sender signs.

- **The sender never reaches the recipient.** The recipient-side row types select the sender only for signed items
  and compare it with the viewer inside the database; flames have no sender column.
- **Blocking a sender without learning them.** `BlockSender` copies the sender from the item into
  `ask_sender_blocks` in the database, one row per blocked item (a list of blocks never shows two items came from
  one person); the block survives the sender's account.
- **A blocked sender cannot tell.** Their request runs the same statements, counts the same limits, writes the
  same row and `ask.*.stored` event and returns the same response; the row carries `dropped = true`, which the
  delivery worker and every recipient-side query skip. Dropped votes advance the round and earn the same coins.
- **The sender learns nothing else.** Read, archived, filtered, deleted and dropped all look like "waiting"; an
  unanswered question leaves the sender's list after the retention whatever became of it, so the purge shows
  nothing.
- **Anonymity needs a crowd.** Where only friends can send (friends-only box, prompt, poll), the recipient needs
  three friends before anything anonymous is accepted (`AUDIENCE_TOO_SMALL`; a signed item is accepted;
  `anonymous_available` says so beforehand). Polls seat only friends who themselves have three friends.
- **Nothing that arrived disappears** when the recipient blocks a sender (here or in the social graph) or mutes a
  friend. A social block withdraws only *signed* waiting items, in both directions; the box is `BOX_NOT_FOUND` for
  both from then on.
- **Nothing follows the sender's account.** An item is in nobody's list until the delivery worker handled it
  (`delivered_at`); that worker is the only place that looks at the sender's account (a suspended sender's item is
  stored as dropped). What a flame sells as hints is fixed at vote time (`ask_flames.hints`), so the price list is
  the same whatever the voter did since.

  | Sender's account | Anonymous items | Signed items |
  |---|---|---|
  | suspended | unchanged everywhere | hidden while suspended |
  | deleted | unchanged, pictures included (the item holds the upload) | stay, without the name |
  | blocked by the recipient (social) | unchanged | withdrawn if still waiting |

- **Pictures** (question or prompt response, when the recipient's `allow_images` is on): the media pipeline
  re-encodes to WebP without metadata and the public asset view has neither owner nor file name. The one link to a
  person would be the same upload appearing twice, so a picture must be an upload nothing else holds
  (`IMAGE_ALREADY_USED`). Attaching it elsewhere afterwards cannot be prevented here.
- **Reportable whatever became of it.** `BlockSender` and the subject resolver work on anything that was
  delivered, also after the recipient deleted it or the sender withdrew it. Removed, withdrawn and taken-down
  items are kept for moderators until the retention passes (counted from removal; dropped ones from sending), then
  the periodic purge erases them.
- **Moderators see the sender** through `AskModerationService.Inspect*` (and the resolver for takedowns), except
  for items sent to or by themselves (`CONFLICT_OF_INTEREST`); each lookup is recorded in `ask_inspections`.
- **Rounds.** Everything a user does to their rounds is serialized by an advisory lock; a request reads what it
  needs first and takes the lock last, and code holding a transaction uses only that connection. A round's reward
  that could not be paid when it ended is paid by the next `GetRound`.
- **Hints** are paid once however often a purchase repeats or races; a purchase interrupted after the charge is
  completed by the next attempt.
- **Filtered words.** Words (server-wide list plus the owner's own) hold a question or response in the
  recipient's FILTERED folder.

## For other domains

`Ask::new` registers the subject resolver, a profile card and a data exporter (see [Registrations](#registrations));
the crate exports no functions for other domains. Delivery events (`ask.*.stored`) are private to this domain.

## Events

Payload structs are in `tokuly_ask::events`; all are written in the transaction of the change.

Emitted:

- `ask.answer.published` — the owner answered (`first: true`), or an edit changed the audience. Actor: the owner;
  says nothing about the asker.
- `ask.answer.deleted` — an answer went away (owner, its question, takedown, or its only content was a deleted
  upload). Actor: the owner or nobody.
- `ask.prompt.opened` — a prompt was posted to the owner's friends.
- `ask.round.completed` — a user finished a poll round; says nothing about who was picked.
- `subject.deleted` — a question, prompt or prompt response was purged (`SUBJECT_TYPE_QUESTION`); only the periodic
  purge emits it.
- Delivery queue `ask.question.stored`, `ask.response.stored`, `ask.flame.stored` — an ID only, no actor, fired
  for dropped and held items too. Never consume them.

Requests to the generic domains (see [cross-domain](../develop/backend/cross-domain.md)):

- `search.changed` — kind `answer`, one document per public answer. Removed when the answer stops being public,
  is deleted or taken down, the owner is deleted, or while the owner or the asker of a *signed* question is
  suspended.
- `activity.recorded` — `ask.answered` when an answer first appears on the Q&A page (public or friends; private
  records nothing).

Consumed (durable consumer `ask`, `Ask::handle_event`, every handler safe to repeat):

- `ask.question.stored`, `ask.response.stored`, `ask.flame.stored` — delivery, once per item (`delivered_at`);
  tells the recipient if it arrived.
- `ask.answer.published` (`first: true`) — notifies the asker and pushes `question_answered`.
- `ask.prompt.opened` — notifies the owner's friends except those who muted the owner.
- `identity.user.deleted` — their box with its answers, their prompts with all responses, rounds, settings, sender
  blocks and received flames are deleted. What they sent stays as it was; the sender is cleared and signed items
  become anonymous. Sender blocks made *of* them stay, pointing at nobody.
- `identity.user.banned` / `identity.user.unbanned` — remove / restore search documents of public answers in their
  box and of questions they asked under their name. Anonymous items are not touched.
- `social.user.blocked` — withdraws signed, still waiting questions and responses between the two; forgets their
  friendship here. Anonymous items stay on purpose.
- `social.friend.removed` — forgets how often the two were shown to each other in polls. Friendship age and mutes
  come from `tokuly_social::graph` (`friends_since`, `muted_friend_ids`, `muted_by`).
- `admin.content.removed` — `SUBJECT_TYPE_QUESTION`: the question, prompt or response with that ID is removed for
  everyone, its sender included.
- `media.asset.deleted` — the image leaves the question, response or answer; an answer that was only that image
  goes with it.

## Realtime

`AskEvent`, always user-scoped and never naming an anonymous sender:

| Event | Sent to | When |
|---|---|---|
| `question_received` | box owner | A question reached the inbox (not held or dropped ones). |
| `question_answered` | asker | Their question was answered. |
| `flame_received` | the picked friend | A flame reached them. |
| `prompt_response_received` | prompt owner | A response reached them. |

## Notifications

Notifications about anonymous items have no actor and no name, never quote a question, and apply no per-friend
mute (it would reveal the sender).

| Kind | Recipient | Actor | Path |
|---|---|---|---|
| `ask.question` | box owner | the asker if signed | `/ask/inbox` |
| `ask.answered` | asker | the box owner | `/ask/q/<question>` |
| `ask.prompt` | each friend of the owner who did not mute them | the owner | `/ask/prompts/<prompt>` |
| `ask.prompt_response` | prompt owner | the responder if signed | `/ask/prompts/<prompt>` |
| `ask.flame` | the picked friend | none | `/ask/flames` |

## Background work

`Ask::spawn_workers` starts the event consumer, a purge every 10 minutes (erases removed or dropped items past the
retention, deleted prompts with what is left on them, rounds older than 30 days; releases their uploads) and a bank
loader at start (copies the built-in poll questions from `crates/ask/data/poll_questions.tsv` into
`ask_poll_questions`: new ones enabled, known ones keep the `enabled` staff set, removed ones switched off; also
runs before the first poll of a process).

## Registrations

- **Subject resolver** `SUBJECT_TYPE_QUESTION` resolves a question (with its answer), a prompt and a prompt
  response by ID; there is no type for the last two and everything anonymous must be reportable. The owner it
  reports depends on the viewer, because engagement hides a subject from anyone in a block with its owner:

  | Subject, as seen by | Resolves | `owner_id` | Likes / comments |
  |---|---|---|---|
  | public or friends answer: anyone the audience includes, asker, owner, staff | yes | box owner | yes |
  | unpublished question: its recipient (if ever delivered) | yes | nil | no |
  | privately answered question: its asker | yes | box owner | no |
  | unpublished question: staff not party to it | yes | the sender, recorded in `ask_inspections` | no |
  | unpublished question: anyone else; taken down by moderation | no | | |
  | prompt: owner, friends, staff | yes | prompt owner | no |
  | response: prompt owner (if ever delivered) / friends (published) / staff | yes | nil or the prompt owner / the sender while unpublished (recorded) | no |

  For [admin](admin.md#for-other-domains): a report filed by the recipient of an anonymous question arrives with
  `subject_owner_id: null`; REMOVE_CONTENT works as is, and to sanction the sender a moderator looks them up with
  `InspectQuestion` and acts on that account directly.
- **Profile card** `ask.box` on profiles of users whose box is open (order 40).
- **Data exporter** `ask`: settings, questions received (sender only if signed) and sent, sender blocks, prompts
  with responses, responses sent, flames received with bought hints, votes, rounds.
- **Coins** through `tokuly_wallet::ledger`, memos carry only the user's own IDs: `ask.round` grants
  `round_reward_coins × votes / polls` once per round (key `ask.round:<round id>`; a skipped-only round pays
  nothing); `ask.hint` spends the price of the next hint about a flame's sender (key
  `ask.hint:<flame id>:<position>`).
- **Roles:** `moderator` — `InspectQuestion`, `InspectPromptResponse`, `InspectFlame`, `ListPollQuestions`;
  `admin` — those plus `AddPollQuestion`, `SetPollQuestionEnabled`.

## Settings

`TOKULY_ASK_*`: the server-wide filter word list, send and receive limits per hour/day (the brake on a pile-on),
round size, cooldown and reward, shuffles per poll, hint prices and the retention. Keys, defaults and which are
console-editable are in `tokuly.example.toml`.
