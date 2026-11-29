The W3C web-platform-tests for the WebVTT file parser
(`webvtt/parsing/file-parsing`), at commit 7171919fcff069da8967607ec3729a326542a851 of
https://github.com/web-platform-tests/wpt, under the licence in `LICENSE.md`.

- `*.test`: a test's assertions (above `===`) and its file (below), as written in `support/`.
- `vtt/*.vtt`: the files as WPT generates them from those (`tests/support/`), read byte for byte.

`../../webvtt_conformance.rs` runs them against servo-webvtt. To update, fetch both
directories again at a newer commit.
