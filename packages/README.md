# Shared packages

Code that every Tokuly app (web, mobile, desktop) runs the same way. Apps depend on these through
the pnpm workspace (`"@tokuly/core": "workspace:*"`).

| package | what it holds |
| --- | --- |
| `@tokuly/api` | the generated API (Protobuf + Connect RPC), the session and its token refresh, errors |
| `@tokuly/realtime` | the realtime connection (WebTransport, WebSocket fallback) and its frames |
| `@tokuly/webrtc` | WebRTC against the media server (WHIP, WHEP) and the capture a broadcast starts from; apps that run in a browser engine (web, studio) |
| `@tokuly/i18n` | the strings of the areas every app has (ja first, en), the language rules |
| `@tokuly/core` | app logic without UI or platform: one entry point per area |
| `@tokuly/miniapp` | the mini-app bridge: its messages (`/protocol`) and the SDK mini apps run ([`docs/develop/miniapps.md`](../docs/develop/miniapps.md)) |

`@tokuly/core` has one entry point per area (`@tokuly/core/chat` is `core/src/chat/index.ts`),
listed in its `package.json` `exports`, each with its own tests. `pnpm proto:gen` regenerates
`@tokuly/api` from `proto/`.

## What belongs here

> Making components carry many responsibilities for the sake of sharing is not the point. Saving effort is
> welcome, but more bugs and maintainability have to be weighed too. — the product owner

Logic only:

- query keys, query options (`{ queryKey, queryFn, ... }`, no hooks) and mutation functions;
- pure domain rules: who may do what, which list something is in, unread counting, grouping,
  validation, limits;
- formatting (dates, distances, counts, relative times) and error reason → message;
- strings (`@tokuly/i18n`);
- cache edits for what the user does and what realtime events report (functions of a
  `QueryClient` from `@tanstack/query-core`, or pure functions of the cached data);
- planning that does not touch a platform (which slides to load, how to page).

Never:

- UI of any kind: no React components, no hooks, no "universal" components;
- the platform: no `window`, `document`, `navigator`, storage, cookies, `Platform.OS`, file
  pickers, and no branches on which platform this is. When logic needs something only the platform
  has, the function takes the value as a plain argument (the clock is fine);
- set-up state: no global singletons configured at start-up, no adapter registries. A function
  that speaks takes the app's i18next instance (`errorMessage(i18n, error)`, `chatTimes(i18n)`); a
  query takes the app's client as a `ClientSource` (`() => client`);
- anything from `apps/*`, a router or React's DOM.

Each module has one job and a small public surface; when one grows a second job, split it. Small
duplication in app code is better than a shared abstraction with an option per platform. Move
something here when a second app needs it, not before.

`packages/core/src/boundaries.test.ts` fails when `@tokuly/core` or `@tokuly/i18n` imports UI, a
router, an app or a platform, touches browser globals, or its `tsconfig.json` includes the DOM
library.

Before writing logic by hand, look for a library that does it
([`docs/develop/backend/domain.md`](../docs/develop/backend/domain.md)).

## Using it from an app

Shared logic takes the app's client and i18next instance as arguments:

```ts
// an app's hook: the shared options, the app's client, the app's extras
export function useStory(storyId: string) {
  return useQuery({ ...storyQueries.story(storyClient, storyId), enabled: Boolean(storyId) });
}

// an app's error text: the shared rules, the app's i18next instance
export const errorMessage = (error: unknown) => errors.errorMessage(i18n, error);
```

Each app's own rules: [`apps/web/README.md`](../apps/web/README.md),
[`apps/mobile/README.md`](../apps/mobile/README.md).
