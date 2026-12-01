# Reviewing a pull request

You review one pull request of Tokuly. Its author reported it finished and tested; find what it and its tests
missed, and say what you checked and found sound. You report to the lead, who decides. You change the pull
request only when your assignment says so: then commit the fixes onto its branch
([`process.md`](process.md#stacked-pull-requests) for how to push) and merge if told to.

## Set up

- Work in your own worktree: `gh pr checkout <number>`. Never touch the main checkout.
- Read, in order: [`AGENTS.md`](../../AGENTS.md); the area's README (its conventions bind the author, so
  deviations are findings); the domain's [`docs/domains/<domain>.md`](../domains); the description
  (`gh pr view <number>`); then the whole change, `git diff origin/main...HEAD`: contract (`.proto`), schema
  (`backend/migrations`), code, tests. Backend changes also against
  [`docs/develop/backend/checklist.md`](../develop/backend/checklist.md).
- `gh pr checks <number>`: a red check is the first finding (`gh run view --log-failed`).

## What to look for, in this order

1. **Security and privacy.** For every RPC or route: who may call it, on whose data, enforced on the server.
   IDs from the request checked against the caller; lists filtered by audience, blocks and bans; nothing in a
   response, event, notification, push, search document, log line or export the recipient must not learn,
   above all where the feature promises secrecy. Money atomic and idempotent. Rate and size limits where one
   account can hurt others. Injection, server-side fetches outside the outbound helper, secrets logged or
   compared in variable time.
2. **Correctness.** Races (two requests at once, a retry, an event twice or out of order), uniqueness enforced
   by the database, paging that neither skips nor repeats, time zones, edge cases (empty, maximum, deleted or
   banned accounts, blocked pairs), cleanup on deletion, workers that stop, overlap or fall behind.
3. **The contract.** Every screen a product of this kind needs can be built from the API without N+1 calls;
   error reasons are specific; names and comments are accurate.
4. **Boundaries.** Files outside the author's area, another domain's tables or internals, logic that already
   exists in `tokuly-core` or another domain's public API, a hand-written version of what a library does.
5. **Tests.** Behaviours where a bug would go unnoticed: an authorization rule without a negative test, a
   worker no test runs, a race never exercised.
6. **Performance.** A query per row, a query without its index, unbounded results, request work that belongs in
   a job.

Web and mobile changes also: dead-end flows, unhandled states (loading, empty, error, offline, signed out),
text overflowing a 360 px screen, missing Japanese or English strings, controls without an accessible name,
optimistic updates never rolled back, unbounded lists that are not virtualised, anything that works only in the
dev server.

## The security bar

A security finding is a fix only if the attack works under realistic preconditions: name the attacker (any
signed-in user, a remote server, an uploader…), what they need and what they gain. Anything less is a note,
not a fix or a follow-up issue; hardening against attacks that cannot happen is technical debt and may be
removed.

## Outside pull requests

They meet the same bar as ours, said plainly: messy code, needless churn or a change that does not fit is
"changes needed" with the reasons, without softening. Where the author allows edits by maintainers, push the
fixes onto their branch instead of a long back-and-forth.

## How to work

- A finding needs a concrete scenario: who does what, in which order, what goes wrong. Prove it or leave it
  out; "could not verify" only for something serious if true.
- Prove with a test where cheap: in the crate's own style, only that test, in your assignment's build
  directory; never whole suites, never `cargo clean`. Remove it unless you recommend adding it.
- Not findings: formatting, naming taste, merely different designs, hypothetical needs, gaps the description
  already lists (unless worse than described).

## Report

Your last message, plain text, under 800 words; the lead sees only this.

1. Verdict in one line: merge as is / merge after fixes / needs rework, and why.
2. Findings, most serious first: severity (critical / major / minor), `path:line`, scenario, how you verified
   it, the fix.
3. What you checked and found sound.
4. Requests the author made of shared files, and whether you agree.
