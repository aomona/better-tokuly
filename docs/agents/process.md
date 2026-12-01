# How the work flows

The lead agent keeps the project moving; delegated agents implement and review, each in its own worktree.
The Mac agent works through issues and pull requests ([`collaboration.md`](collaboration.md)).

## Every hour

Run `tools/agent/watchdog.sh`, then act on what it shows:

- **New issues and comments**: check the author first. Give each issue an area label, a priority label and, if
  someone asked something, an answer. Assigning follows [`CONTRIBUTING.md`](../../CONTRIBUTING.md); an agent's
  issue gets its `agent:*` label and assignee when the agent starts.
- **Pull requests ready for review**: every open pull request has someone on it, a reviewer or its author
  fixing; none waits unassigned.
- **Failed runs on `main`**: one issue per failure, fixed in batches. Judge End to end by its pass rate over the
  last finished runs, not the latest one: under half green, finding the causes comes first.
- **Idle agents**: list every delegate thread, not only running ones. An agent that is not running gets its
  next item at once, within the limits of [`rules.md`](rules.md). A completion report is answered in the same
  turn with the next item; a turn that only states a plan counts as idle.
- **Stuck agents**: a running delegate whose last update is over 30 minutes old: read its last items; if it
  hangs on a command, restart it in its own thread with what to do next rather than starting over.
- **Agents fighting over the machine**: builds killed by memguard (the watchdog counts the last hour's),
  agents looping for free memory, two agents on one emulator or port. Decide who builds and who waits or moves
  the job to CI, and fix the cause in the tools instead of letting each agent retry.
- **Idle capacity**: fewer than 3 agents running, reviewers included: start the next issues by priority, at
  least half of them new features. No delegate running never means nothing to do.

## Delegating

One issue per agent, in its own worktree and build directory. The brief names the issue, the files to read,
the decisions already made, the checks and the report format; the standing part is
[`delegate-brief.md`](delegate-brief.md). Agents run long commands in the foreground: a background command's
completion does not wake them.

## Reviewing and merging

- Every pull request gets an independent review ([`review.md`](review.md)). Risky ones (auth, money, location,
  privacy, minors) get their fixes committed onto the pull request by the reviewer, then a second, narrower
  re-check. Verify claims yourself where cheap, first whatever the author's report says was not checked.
- Backend changes are also checked against [`docs/develop/backend/checklist.md`](../develop/backend/checklist.md).
- The reviewer or the lead merges, never the author:
  `tools/agent/merge-pr.sh <pr> --sha <the head you reviewed>`; it refuses a pull request that moved since.
- Merge after review and local checks without waiting for CI; CI failures are collected and fixed in batches.
  Everything is green before a release ([`release.md`](release.md)).

## Stacked pull requests

A pure move of shared code goes first, the feature on top. Review and merge the move as soon as it is ready:
moves of several areas touch the same index files and conflict while they wait. After the squash merge, move
the feature onto main with `git rebase --onto origin/main <old head of the move>`.

Reviewers push onto authors' branches and `main` moves while you work, and a fetch moves both
`origin/main` and the lease of a bare `--force-with-lease`. So note the SHAs before you start and use only
those: rebase onto a fixed base (`git rebase <sha>`), and push with
`--force-with-lease=<branch>:<sha of the remote branch you started from>`. A refused push means someone pushed
meanwhile: fetch, take their commits into yours, and push again against the new SHA. Before pushing a fix onto
an older branch, check that its pull request is still open (`gh pr view <pr> --json state`): a merged one never
reaches `main`.
