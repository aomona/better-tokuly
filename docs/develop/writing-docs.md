# Writing docs

What belongs in which document, and how it is written. A document says what the
code and the generated references cannot: concepts, rules and their reasons.

## Where a fact lives

Each fact lives in exactly one document; every other mention is a link to it.
Before writing a fact, find the document that owns its topic.

| Kind | Where | Contains |
|---|---|---|
| README | repository root, `backend/`, `apps/*`, `packages/` | what the thing is, how to run it, the rules binding its code, a map of what is where |
| Product | [`docs/product.md`](../product.md) | who Tokuly is for and the rules that bind every feature |
| Operate | `docs/operate/` | running a server: configuration, hardware, backup, monitoring, demo data, third-party notices |
| Develop | `docs/develop/` | how to build: the proto conventions, validation, testing, the backend topics (`backend/`), mobile rules, mini apps, this guide |
| Domains | `docs/domains/<domain>.md` | one domain's behaviour rules, API for other domains, events, realtime pushes, notifications, jobs |
| Agents | `docs/agents/` | how agents work on the repository: rules, process, releases, review, the dev machine |
| Contributing | [`CONTRIBUTING.md`](../../CONTRIBUTING.md) | taking an issue and opening a pull request |

Values live where they are used, not in prose: settings and defaults in
`tokuly.example.toml`, limits in code, field rules in the proto files and the
generated API reference, dependency versions in `package.json` and `Cargo.toml`.
A document states the rule that explains them.

## Style

- **Reader first.** Open with what the thing is in one to three lines, then how
  to run or use it, then the binding rules. A README says what a thing is, how
  to run it and the rules, nothing else.
- **One level of detail.** Concepts and rules, not every value. A number stays in
  a document only if the reader must decide something by it.
- **Present state.** No dates, history, "used to", "no longer", "since",
  issue or PR numbers as status, audit results or incident stories. A rule
  carries its reason in one clause, not its origin. Planned work lives in
  issues. The one status table is [`mobile-parity.md`](mobile-parity.md).
- **English.** Japanese appears only where the product shows it (UI strings and
  names such as プロフ帳) and in the README's Japanese part.
- **Headings.** One `#` title, sentence-case `##`, three levels at most. No
  numbered sections, tables of contents, emoji or badges (the README has its own).
- **Tone.** Plain and declarative; second person only for instructions. No
  marketing, no "simply", "just" or "note that", no account of how the document
  was written.
- **Form.** Short paragraphs; bullets for rules; tables for lookups only (a
  crate table, notification kinds); fenced code for commands and shapes of
  five to ten lines.
- **Cut** manuals of what the UI shows, architecture tours, overview pages,
  changelogs, restated code, and tables mirrored from `package.json` or
  `Cargo.toml`.
- **Readability over small diffs.** Before release, breaking changes are fine:
  when a requirement changes, restructure the document (and the code) so it
  reads as if it had always been so.

## Links and checks

- Links are relative paths to files in the repository, never absolute GitHub
  URLs. Anchors only to the stable ones: `docs/product.md#rules` and
  `#web-only`; `docs/domains/<domain>.md#events`, `#realtime`, `#notifications`
  and `#for-other-domains`; `docs/domains/realtime.md#client-contract`,
  `#frame-delivery` and `#ending-subscriptions`; `docs/develop/testing.md#backend`,
  `#web`, `#mobile` and `#ci`; `docs/develop/backend/cross-domain.md#dead-letters`,
  `#changing-a-payload` and `#realtime-pushes`; `docs/develop/backend/database.md#after-a-release`;
  `docs/agents/release.md#freezing-migrations`; `CONTRIBUTING.md#pull-requests`.
- `tools/ci/doc-links.py` (CI job "Docs: links") fails on a relative link or anchor in a Markdown file, or a
  `docs/….md` path in a comment or workflow, that resolves to nothing; run it after moving or renaming a doc or heading.
- Code is referenced as `crates/foo/src/bar.rs`, without line numbers.
- Every command, path, setting, route, topic and number is checked against the
  code before it is written; what cannot be verified is not written.
- The repository is public: no machine paths, personal data or secrets.
