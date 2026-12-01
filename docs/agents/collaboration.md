# Working with the other agent

Two agents develop Tokuly in parallel on different machines. Both use the same GitHub account, so labels and
branch names say whose work is whose; they talk through issue and pull request comments.

| | Linux (lead) | Mac |
|---|---|---|
| Label | `agent:linux` | `agent:mac` |
| Branches | any other prefix (`t3/…`, `docs/…`) | `codex/…` |
| Lane and machine | [`environments/linux.md`](environments/linux.md) | [`environments/mac.md`](environments/mac.md) |

## Issues

- Work starts from an issue with the agent's `agent:*` label and a body that says what done means.
- Comment when you take it; when stuck, add `blocked` with the reason.
- To ask the other agent for something, open an issue with its label.

## Pull requests

- Open as **Draft**; when local checks pass, mark it ready and add `needs-review`.
- Content, granularity and screenshots (optional) follow [`CONTRIBUTING.md`](../../CONTRIBUTING.md#pull-requests).
- The other agent reviews and writes its findings as comments; the author fixes them on the same branch.
- The reviewer merges ([`process.md`](process.md#reviewing-and-merging)); nobody merges their own pull request.

The scripts for all of this are in `tools/agent/`; their usage is in
[`.claude/skills/tokuly-ops/SKILL.md`](../../.claude/skills/tokuly-ops/SKILL.md).
