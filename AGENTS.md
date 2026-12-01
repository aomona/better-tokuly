# For agents working on Tokuly

Everything needed to continue the work is in the repository; nothing depends on a past session.
What Tokuly is and how to run it: [`README.md`](README.md).

Everyone reads [`docs/agents/`](docs/agents); then read your environment's file in
[`docs/agents/environments/`](docs/agents/environments): [`linux.md`](docs/agents/environments/linux.md) (the
development box) or [`mac.md`](docs/agents/environments/mac.md) (the Mac agent).

- **Product rules**, binding for every feature: [`docs/product.md`](docs/product.md).
- **Operating rules** for every agent (language, public repository, where each rule lives):
  [`docs/agents/rules.md`](docs/agents/rules.md).
- **How work flows**: [`docs/agents/process.md`](docs/agents/process.md); briefs for delegates:
  [`docs/agents/delegate-brief.md`](docs/agents/delegate-brief.md); releasing: [`docs/agents/release.md`](docs/agents/release.md).
- **Issues and pull requests**: [`CONTRIBUTING.md`](CONTRIBUTING.md); between the two agents:
  [`docs/agents/collaboration.md`](docs/agents/collaboration.md).
- **Reviewing**: [`docs/agents/review.md`](docs/agents/review.md); backend changes also
  [`docs/develop/backend/checklist.md`](docs/develop/backend/checklist.md).
- **Code**: the README of the area ([`backend/`](backend/README.md) before any backend change,
  [`apps/web/`](apps/web/README.md), [`apps/mobile/`](apps/mobile/README.md), [`packages/`](packages/README.md)),
  the domain's [`docs/domains/<domain>.md`](docs/domains), [`docs/develop/`](docs/develop) for the rest.
- **Tools**: `tools/agent/` and the `tokuly-ops` skill ([`.claude/skills/tokuly-ops/SKILL.md`](.claude/skills/tokuly-ops/SKILL.md)).
- **What to do next**: open issues by priority (`gh issue list --label priority:high`), then the parent issues
  and their sub-issues.
