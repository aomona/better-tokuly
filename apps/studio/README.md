# Tokuly Studio

The desktop app for streamers: go live from OBS and run the stream from here — the stream key,
the chat with its moderation, the numbers and the OBS widgets (overlays) with their live preview.
Tauri 2 (the system's webview) · React 19 · Vite 8 · Tailwind 4 · TanStack Query · Connect RPC.

```sh
pnpm install
pnpm --filter @tokuly/api run generate                 # TypeScript API from proto/
pnpm --filter @tokuly/studio tauri dev                 # the app, against VITE_TOKULY_URL
pnpm --filter @tokuly/studio tauri build --no-bundle   # a release binary (drop --no-bundle for installers)
pnpm --filter @tokuly/studio e2e                       # the front end in Chrome against a running stack
```

Linux needs the webview's development packages: `libwebkit2gtk-4.1-dev`, `libsoup-3.0-dev`,
`librsvg2-dev`, `libayatana-appindicator3-dev` and the GTK, D-Bus and xdo headers listed in the
`studio-shell` job of `.github/workflows/ci.yml`.

The e2e tests take `VITE_TOKULY_URL` to be the server's public URL (its `TOKULY_PUBLIC_URL`):
the studio previews only widget pages of its own server, and the server links them on its public
URL. Run them against a production build of the web app, since the preview loads its widget page.
How the tests fit with the rest: [`docs/develop/testing.md`](../../docs/develop/testing.md#web).

**The server.** The person chooses it on first launch (`src/features/server/`), as in Misskey and
Mastodon clients, and can change it from the sign-in screen: one origin for the API under `/api`,
the realtime endpoints and the web app. It is checked to be a Tokuly server before it is kept, and
each server keeps its own sign-in. A release takes `https` only; its content security policy lets
it connect to any server over TLS. `VITE_TOKULY_URL` (read at build time) is only the address
offered; a development build talks to it, or to the web dev server at `http://localhost:3000`,
without asking. A production server lists the studio's origins (`tauri://localhost`,
`http://tauri.localhost`) in `TOKULY_CORS_ORIGINS` and `TOKULY_RT_ALLOWED_ORIGINS`
([`docs/operate/configuration.md`](../../docs/operate/configuration.md)); development servers allow
them already.

## Signing in

Device login (`StartDeviceLogin`): the studio shows a code and opens the person's browser on the
web app's approval page, where they are signed in already (passkey, second factor and all); the
studio polls until the server hands it the tokens in the answer. No password is typed into the
studio and no token travels through a URL.

The refresh token goes to the OS keychain (Keychain, Credential Manager, the Secret Service) through
the shell's own commands (`src-tauri/src/keychain.rs`), one entry per server; the access token lives
in memory. Without a keychain the person stays signed in until the app closes. Nothing is written to a
file or to the webview's storage, except a mark when signing out could not delete the token (the
keychain was out of reach): the next start deletes it before reading anything, and so does not sign
back in.

## Layout

```
src/features/server/      choosing the server
src/features/session/     device login, the sign-in screen
src/features/streams/     the channel's streams, creating and editing one, the stream key and ingest, publishing, raids, reports
src/features/chat/        the chat of a stream and the realtime room it lives in
src/features/moderation/  restrictions and the moderation view
src/features/audience/    viewers and gifts
src/features/polls/       a stream's polls
src/features/overlays/    the OBS widgets: their URLs, options, test alerts, the widget's own page as preview
src/lib/                  api, realtime, i18n, the desktop (keychain, browser, clipboard), theme
src/i18n/{ja,en}/         the studio's own strings; streaming words come from @tokuly/i18n `live`
src-tauri/                the shell: window, keychain commands, capabilities
```

Logic shared with the web and phone apps comes from `@tokuly/core` (live keys, the chat cache and
its pushes, who may moderate a line, the widgets' kinds and defaults); the UI is the studio's own.
What a screen shows follows the client contract in
[`docs/domains/realtime.md`](../../docs/domains/realtime.md#client-contract): a stream's topic is
read again on every `onSubscribed`, the user's own events on every `Welcome`.
