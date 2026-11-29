# ActivityStreams 2.0 test documents

The W3C test corpus for Activity Streams 2.0 parsers, copied unchanged from
[`w3c/activitystreams`](https://github.com/w3c/activitystreams/tree/9d289399768190c9be92b9e75e6158aea12ceef3/test)
at commit `9d289399768190c9be92b9e75e6158aea12ceef3` (its README is
`README.upstream.md`). `fail/` holds the documents known to be bad.
Distributed under the W3C Software License, `LICENSE.md`.

`src/as2.rs` runs them: every document is taken and read, every one in
`fail/` refused, with two intended differences:

- `vocabulary-ex196-jsonld.json` is not JSON (a line break inside a string,
  from extracting the spec's example) and is refused as such.
- `fail/namemap-as-name.json` is taken. Its only fault is `"sp"`, a
  well-formed language tag missing from the IANA registry; language tags
  are checked for their form only, since a registry snapshot in a crate goes
  stale and would refuse posts in languages registered since (`tok`).
