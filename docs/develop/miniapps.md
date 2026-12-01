# Mini apps

A mini app is the web page of a developer-platform application, opened inside Tokuly from a card
in a conversation. It runs in a sandboxed frame (a web view on the phone) and reaches Tokuly only
through a message bridge.

| Part | Where |
| --- | --- |
| Manifest, review, grants | crate `tokuly-dev` (`mini_apps.rs`), migration `2401_dev_mini_apps.sql`, `MiniAppService` and `MiniAppReviewService` in `tokuly.dev.v1` ([`docs/domains/dev.md`](../domains/dev.md)) |
| Bridge messages and SDK | `@tokuly/miniapp` (`/protocol` for the messages) |
| Host logic shared by the apps | `@tokuly/core/miniapps` |
| Web host | `apps/web/src/features/miniapps` (`/miniapps/<id>`, `/admin/mini-apps`); the manifest form is on `/developers/apps/<id>` |
| Mobile host | `apps/mobile/src/features/miniapps` (`/miniapps/<id>`), `patches/react-native-webview@14.0.1.patch` |
| Sample (割り勘, split the bill), development only | `apps/miniapp-sample` |

## Review

```
SetMiniAppManifest ─▶ draft ─SubmitMiniApp─▶ in review ─ReviewMiniApp─▶ approved (draft copied to live)
       ▲                                         │                   └▶ rejected (note to the owner)
       └──────────── any edit: a new revision, back to draft ◀───────┘
```

- A manifest is a name (1-30 characters), an icon, a launch URL and the mini-app scopes it asks
  for. People open the approved copy (`live`); an edit makes a new draft revision and the approved
  copy keeps running until that revision is approved.
- A moderator decides on the revision they read (`REVIEW_OUTDATED` when it changed or was decided
  since; one decision wins when two are made at once) and never on their own application
  (`OWN_APP`). Rejecting needs a note. The owner is notified (`dev.mini_app_reviewed`).
- Review pins the name, icon, launch URL and scopes, not what the server at that URL serves: it
  can change its pages at any time, a fake sign-in form included. People report a mini app from
  its page's menu (`SUBJECT_TYPE_APP`); moderation takes the application down.
- A mini app goes with its application: unusable while the application is disabled by moderation
  or its owner is suspended, deleted with it. The owner can take it out of Tokuly
  (`DeleteMiniApp`) unless moderation disabled the application.
- Launch URLs are `https` on a domain that is not Tokuly's or under it; `http` on a loopback
  address only where `TOKULY_DEV_MINI_APP_ALLOW_LOOPBACK` is set (refused in production).

## Cards and the store

A card is a chat message whose text ends in `<web origin>/miniapps/<app id>[?p=<path>]`; every
client draws it as the mini app's card. Opening it loads `/miniapps/<id>?p=<path>&c=<conversation>&o=<approved origin>`:

- The page's Content-Security-Policy makes `o` (a bare `https` origin) its only `frame-src`.
  The page frames the mini app only after `GetMiniApp` confirmed that origin and reloads itself
  with the right one when they differ, so a hand-made `o` allows a frame nothing ever loads.
- The frame shows the launch URL, or the card's path on the same origin.

`ListMiniApps` lists the approved mini apps people can open, most recently approved first, and
leaves out an application that is taken down or whose owner cannot use Tokuly. A chat's
「＋」→「ミニアプリ」 opens it as a picker; the one picked is sent as its link alone
(`miniAppMessage`).

## Security model

- **Sandbox.** `sandbox="allow-scripts allow-forms"`: an opaque origin (no cookies or storage of
  any site, no access to the page around it), no top navigation, pop-ups or dialogs; `allow=""`
  grants no powerful features. `allow-same-origin` stays off, so everything a mini app fetches is
  a CORS request from origin `null`: its server answers with `Access-Control-Allow-Origin: *`
  and no credentials.
- **Pinned origin.** `frame-src` holds the approved origin alone, so neither the mini app nor
  anything it links to can turn the frame into another site.
- **Who is talking.** The host answers only messages from the frame's own window with origin
  `"null"`; the page itself, other frames and extensions are ignored. The SDK sends only to its
  parent, addressed by the origins the mini app lists in `hostOrigins`, and from the first answer
  on reads only that window's messages from that origin.
- **People.** A mini app never learns Tokuly's user IDs or handles. Each person has an ID of
  their own per mini app, a keyed hash of the two IDs under the server secret
  (`GetMiniAppPeople`): stable for that mini app, unrelated across mini apps, new when the secret
  is replaced. Besides it a mini app gets a display name and a picture. Friends who are minors
  cannot be picked (`CheckMiniAppFriends`; refused as `PERSON_NOT_SHAREABLE`); a minor's own
  `profile` gives ID and name, no picture ([`docs/product.md`](../product.md#rules)).
- **Scopes.** Mini-app scopes, not API scopes, and no token: `profile` (the person), `friends`
  (friends they pick each time) and `account` (see below). A call needs a scope the approved
  manifest asks for (`SCOPE_NOT_REQUESTED` otherwise) and that the person granted. The first such
  call asks once for every scope of the manifest; the grant (`GrantMiniApp`) is stored with the
  approved origin and scope set it was given for, so a newly approved copy that changes either
  asks again. The person withdraws it from the page's menu.
- **Sheets.** The mini app chooses when a sheet appears, so a button that hands something over
  (allow, give, send) works only after its sheet has been in front for a moment; after a "no" the
  mini app cannot open another for a few seconds (`QUIET_AFTER_NO_MS`). Once a button is pressed
  the sheet stays until the handover is done, and only the call it answers hears the result. One
  sheet at a time (`BUSY`).
- **Sharing.** A card is posted only after the person sends it from a sheet that shows it and
  names the conversation, as an ordinary message from their session into the conversation the mini
  app was opened from: chat's rules apply. The message ID is made once per request, so sending
  again after a lost answer posts once.
- Location and coin payments are not part of the bridge.

## Bridge messages

A request is `{ protocol: "tokuly.miniapp.v1", id, call }`, answered once with
`{ protocol, id, ok: true, result }` or `{ protocol, id, ok: false, error: { code, message } }`.
Messages that are not shaped like the protocol are ignored, not answered.

| `call.method` | Needs | Result |
| --- | --- | --- |
| `hello` | | the path, the language, whether it was opened from a conversation, granted scopes |
| `getProfile` | `profile` | `{ id, name, avatarUrl }`: the mini app's ID for the person |
| `pickFriends` | `friends` | the picked people, as `getProfile` (`max` up to 20) |
| `shareCard` | a conversation | a card (`title`, `text`, `path` on the mini app's origin) shared after the person confirms |
| `requestSignIn` | `account` | `{ code }`: a one-time code for the mini app's server |
| `close` | | the page goes back to the chat |

Fields, limits and error codes (`INVALID_REQUEST`, `SCOPE_NOT_REQUESTED`, `CONSENT_DENIED`,
`CANCELLED`, `NOT_IN_CONVERSATION`, `BUSY`, `UNAVAILABLE`, …) are in
`packages/miniapp/src/protocol.ts`.

## Signing in to the mini app's server

With the `account` scope a mini app's server can know who it is talking to without trusting its
page.

- The server makes a PKCE verifier for the browser session and gives the page its `S256`
  challenge. The page calls `requestSignIn`; Tokuly (`StartMiniAppSignIn`) puts an authorization
  code in the OAuth store for the mini app's application, scope `miniapp:account`, backed by the
  session that asked. The page hands the code to its server, which redeems it once at
  `POST /oauth/token` (`authorization_code`, `code_verifier`, the client secret) and introspects
  the token at `POST /oauth/introspect` (RFC 7662, authenticated as the client).
- Introspection describes only a client's own `miniapp:account` tokens; every other token is
  `active: false`. Its `sub` is the person's ID for this mini app, the bridge's `id`; Tokuly's
  user ID never goes out.
- A `miniapp:account` token opens no API: the token verifier refuses it. Neither consent screen
  grants that scope (`SCOPE_NOT_ALLOWED`), and only an application with a client secret may ask
  for `account` (`MINI_APP_SCOPE_NEEDS_SECRET`).

## In the mobile app

The card opens a native screen: Tokuly's bar, the mini app in a web view, and the same bridge,
rules and sheets as native sheets. The SDK sends through `window.ReactNativeWebView.postMessage`;
the app answers by dispatching a message in the main frame, only while it shows the approved
origin.

- **Pinned origin.** The page goes nowhere but the approved origin (`mayLoad`; not
  `originWhitelist`, which hands what it refuses to other apps). A page that still ends up
  elsewhere is taken down as soon as its address shows it. On Android the web view decides itself
  (`pinnedOrigin`, from the patch) and refuses a navigation JS does not answer in time
  (`refuseUnansweredLoads`). Embedded frames may load web pages and `about:blank`, `about:srcdoc`,
  `data:` and `blob:` documents while their parent stays on the approved origin; off-origin
  requests without a target frame (`window.open`) and custom URL schemes are refused.
- **Who is talking.** Any frame can reach `ReactNativeWebView`. A message counts only from the
  main frame (`isTopFrame`, which the patch adds) of the approved origin; where the web view
  cannot tell, nothing counts.
- **Nothing of the app.** No tokens; incognito, no third-party cookies, no files, no location,
  no new windows, no camera or microphone (`mediaCapturePermissionGrantType="deny"`, which the
  patch makes work on Android too). Nothing is downloaded (`onFileDownload` is empty; on Android
  the patch keeps the URL from the system's download manager, which would fetch it with the
  site's cookies). The web views' data is emptied before one opens and after the last closes, as
  for web screens.

## Developing one

```sh
TOKULY_DEV_MINI_APP_ALLOW_LOOPBACK=true   # the API: let a launch URL be http on 127.0.0.1
pnpm --filter @tokuly/miniapp-sample start   # http://127.0.0.1:5180
```

The sample's server lets `http://localhost:3000` and `http://localhost:53000` frame it; set
`TOKULY_MINIAPP_HOSTS` (comma-separated origins) for another web origin. Register
`http://127.0.0.1:5180/` as the launch URL, submit it, approve it as a moderator, and send
`<web origin>/miniapps/<app id>` into a chat. The browser tests
(`apps/web/e2e/miniapps.spec.ts`, [`docs/develop/testing.md`](testing.md#web)) start the same
server.
