import {
  type APIRequestContext,
  type BrowserContext,
  test as base,
  expect,
  type Locator,
  type Page,
  type Route,
} from "@playwright/test";

export { expect };

/** Every test account uses this password. */
export const PASSWORD = "correct horse battery";

/**
 * Address of the account the server promotes to admin once it is verified
 * (`TOKULY_ADMIN_USER` of the server under test).
 */
const ADMIN_EMAIL = process.env.TOKULY_E2E_ADMIN_EMAIL ?? "e2e-admin@e2e.tokuly.test";
const ADMIN_HANDLE = "e2e_admin";

/** An account created for a test, with a token for calling the API as it. */
export interface Account {
  userId: string;
  handle: string;
  displayName: string;
  email: string;
  accessToken: string;
  roles: string[];
}

/** An API failure: `reason` is the server's error reason (`HANDLE_TAKEN`, ...). */
export class RpcError extends Error {
  constructor(
    readonly procedure: string,
    readonly status: number,
    readonly reason: string,
    detail: string,
  ) {
    super(`${procedure} failed (${status} ${reason}): ${detail}`);
  }
}

/**
 * Calls an RPC with the JSON Connect protocol, as `as` when given. Use it to
 * arrange the state a test needs (friends, messages, purchases) and to check
 * what the UI did. `procedure` is `package.Service/Method`; request and
 * response use the proto JSON field names (camelCase).
 */
export async function rpc<T = Record<string, unknown>>(
  request: APIRequestContext,
  procedure: string,
  body: object = {},
  as?: Account,
): Promise<T> {
  const response = await request.post(`/api/${procedure}`, {
    data: body,
    headers: {
      "content-type": "application/json",
      ...(as ? { authorization: `Bearer ${as.accessToken}` } : {}),
    },
  });
  if (!response.ok()) {
    throw new RpcError(
      procedure,
      response.status(),
      response.headers()["x-tokuly-error"] ?? "",
      (await response.text()).slice(0, 300),
    );
  }
  return (await response.json()) as T;
}

interface AuthResponse {
  accessToken: string;
  me: {
    user: { id: string; handle: string; displayName: string };
    email: string;
    roles?: string[];
  };
}

function toAccount(auth: AuthResponse): Account {
  return {
    userId: auth.me.user.id,
    handle: auth.me.user.handle,
    displayName: auth.me.user.displayName,
    email: auth.me.email,
    accessToken: auth.accessToken,
    roles: auth.me.roles ?? [],
  };
}

function uniqueSuffix(): string {
  return `${Date.now().toString(36).slice(-5)}${Math.random().toString(36).slice(2, 6)}`;
}

/**
 * Signs up a fresh account. `name` becomes the display name and the start of
 * the handle; `birthdate` (YYYY-MM-DD) defaults to an adult's.
 */
export async function createAccount(
  request: APIRequestContext,
  name: string,
  { birthdate = "2000-04-02" }: { birthdate?: string } = {},
): Promise<Account> {
  const handle = `${name
    .toLowerCase()
    .replace(/[^a-z0-9_]/g, "")
    .slice(0, 12)}_${uniqueSuffix()}`;
  const auth = await rpc<AuthResponse>(request, "tokuly.identity.v1.AuthService/SignUp", {
    email: `${handle}@e2e.tokuly.test`,
    password: PASSWORD,
    handle,
    displayName: name,
    birthdate,
    acceptTerms: true,
  });
  return toAccount(auth);
}

/** A fresh access token for an account (roles and other claims are re-read). */
export async function refreshAccount(
  request: APIRequestContext,
  account: Account,
): Promise<Account> {
  return toAccount(
    await rpc<AuthResponse>(request, "tokuly.identity.v1.AuthService/SignIn", {
      identifier: account.handle,
      password: PASSWORD,
    }),
  );
}

/**
 * The deployment's admin account. The server grants the role once the
 * address named by `TOKULY_ADMIN_USER` is verified, so this signs up with it,
 * opens the verification link from Mailpit and waits until a sign-in
 * carries the role.
 */
export async function adminAccount(request: APIRequestContext): Promise<Account> {
  try {
    await rpc(request, "tokuly.identity.v1.AuthService/SignUp", {
      email: ADMIN_EMAIL,
      password: PASSWORD,
      handle: ADMIN_HANDLE,
      displayName: "Admin",
      birthdate: "1990-01-01",
      acceptTerms: true,
    });
  } catch (error) {
    // Another test (or an earlier run) created it already.
    if (!(error instanceof RpcError) || !/TAKEN|EXISTS/.test(error.reason)) throw error;
  }
  const signIn = async () =>
    toAccount(
      await rpc<AuthResponse>(request, "tokuly.identity.v1.AuthService/SignIn", {
        identifier: ADMIN_EMAIL,
        password: PASSWORD,
      }),
    );
  let account = await signIn();
  if (!account.roles.includes("admin")) {
    const { me } = await rpc<{ me: { emailVerified?: boolean } }>(
      request,
      "tokuly.identity.v1.AccountService/GetMe",
      {},
      account,
    );
    if (!me.emailVerified) {
      // Tests running at once may race to open the link; one of them wins.
      await rpc(request, "tokuly.identity.v1.AuthService/VerifyEmail", {
        token: await mailedVerificationToken(request, ADMIN_EMAIL),
      }).catch((error) => {
        if (!(error instanceof RpcError) || error.reason !== "TOKEN_INVALID") throw error;
      });
    }
  }
  await expect(async () => {
    account = await signIn();
    expect(account.roles).toContain("admin");
  }).toPass({ timeout: 20_000 });
  return account;
}

/** Where the development stack delivers mail (Mailpit); tests that read mail skip without it. */
const MAILPIT = process.env.TOKULY_MAILPIT_URL ?? "http://127.0.0.1:58025";

export async function mailpitIsUp(request: APIRequestContext): Promise<boolean> {
  try {
    return (await request.get(`${MAILPIT}/api/v1/info`, { timeout: 3000 })).ok();
  } catch {
    return false;
  }
}

/**
 * The token of the newest link to `path` (a verification link unless told
 * otherwise) mailed to `to`, in a mail with `subject` when given. With
 * `mails`, once at least that many such mails arrived: only the newest token
 * of a kind is valid, so a mail sent again is waited for rather than an
 * older one taken.
 */
export async function mailedVerificationToken(
  request: APIRequestContext,
  to: string,
  {
    subject,
    path = "verify-email",
    mails = 1,
  }: { subject?: string; path?: string; mails?: number } = {},
): Promise<string> {
  let token = "";
  const query = subject ? `to:${to} subject:"${subject}"` : `to:${to}`;
  await expect(async () => {
    const found = (await (
      await request.get(`${MAILPIT}/api/v1/search`, { params: { query, limit: 5 } })
    ).json()) as { messages: { ID: string }[] };
    expect(found.messages.length, `${mails} mails to ${to}`).toBeGreaterThanOrEqual(mails);
    for (const { ID } of found.messages) {
      const message = (await (await request.get(`${MAILPIT}/api/v1/message/${ID}`)).json()) as {
        Text?: string;
      };
      const link = new RegExp(`/${path}\\?token=([\\w.~%-]+)`).exec(message.Text ?? "");
      if (link?.[1]) {
        token = decodeURIComponent(link[1]);
        return;
      }
    }
    expect(token, `a verification mail to ${to}`).not.toBe("");
  }).toPass({ timeout: 20_000 });
  return token;
}

/** Makes two accounts friends (each requests the other; the second request accepts the first). */
export async function befriend(request: APIRequestContext, a: Account, b: Account): Promise<void> {
  await rpc(request, "tokuly.social.v1.FriendService/SendFriendRequest", { userId: b.userId }, a);
  await rpc(request, "tokuly.social.v1.FriendService/SendFriendRequest", { userId: a.userId }, b);
}

/**
 * Signs the browser in as `account` without going through the login form:
 * the web sign-in call leaves the refresh cookie in the browser context, and
 * the app restores the session from it on the next page load.
 */
export async function signInAs(page: Page, account: Account): Promise<void> {
  const response = await page.request.post("/api/tokuly.identity.v1.AuthService/SignIn", {
    data: { identifier: account.handle, password: PASSWORD },
    headers: { "content-type": "application/json", "x-tokuly-client": "web" },
  });
  expect(response.ok(), `sign-in as ${account.handle}`).toBeTruthy();
  await page.addInitScript(() => window.localStorage.setItem("tokuly.signedIn", "1"));
}

/**
 * Lets a toast that landed under the pointer leave again. Toasts from any
 * feature can appear at any moment (a badge for the first friend, a message
 * from another test's account), and one may slide in right where a test is
 * about to press. Playwright then keeps its pointer resting on the toast while
 * it retries, and sonner keeps a hovered toast on screen (so that it can be
 * read), so it never leaves and the press times out. A person would look
 * elsewhere: here the pointer moves off the toast and the toast times out.
 * A toast's own buttons are pressed with `pressInToast`.
 */
export async function letHoveredToastsGo(page: Page): Promise<void> {
  await page.addLocatorHandler(
    page.locator(HOVERED_TOAST),
    async () => {
      await page.mouse.move(0, 0);
    },
    { noWaitAfter: true },
  );
}

const HOVERED_TOAST = "[data-sonner-toast]:hover";

/**
 * Presses a button inside a toast. `letHoveredToastsGo` is set aside for that press: the toast
 * expands under the pointer, and while it moves Playwright retries; the handler would move the
 * pointer away again each time, and the two would take turns until the toast timed out.
 */
export async function pressInToast(button: Locator): Promise<void> {
  const page = button.page();
  await page.removeLocatorHandler(page.locator(HOVERED_TOAST));
  try {
    await button.click();
  } finally {
    await letHoveredToastsGo(page);
  }
}

/**
 * Makes the code the app splits off for `features/<area>/<file>` fail to
 * arrive, as when the connection drops right as it is needed (`area`
 * defaults to every area). The development server serves the file under its
 * own path; a build gives it a chunk whose name says nothing (and other
 * chunks share that name), so the chunk is found where the app's glob map
 * imports it, in the code the page loads before it. Returns what lets the
 * code through again, once the app has tried to load it and failed.
 */
export async function failToLoad(
  page: Page,
  file: string,
  area = '[^/"]+',
): Promise<() => Promise<void>> {
  const name = file.replaceAll(".", "\\.");
  const source = new RegExp(`/src/features/${area}/${name}(\\?|$)`);
  const globEntry = new RegExp(
    `"\\.\\./features/${area}/${name}":[^\`"']*[\`"']\\./([^\`"']+\\.js)[\`"']`,
    "g",
  );
  const chunks = new Set<string>();
  return blockCode(
    page,
    file,
    (path) => source.test(path) || chunks.has(path),
    (body) => {
      for (const [, chunk] of body.matchAll(globEntry)) chunks.add(`/assets/${chunk}`);
    },
  );
}

/**
 * Makes the Japanese strings of one namespace (`src/i18n/ja/<namespace>.ts`
 * or `packages/i18n/src/ja/<namespace>.ts`) fail to arrive. As with
 * `failToLoad`, a build's chunk is found where the strings' glob map imports
 * it. Returns what lets them through again, once the app has asked for them.
 */
export async function failToLoadStrings(
  page: Page,
  namespace: string,
): Promise<() => Promise<void>> {
  const source = new RegExp(`/i18n/(src/)?ja/${namespace}\\.ts(\\?|$)`);
  const globEntry = new RegExp(
    `"(?:\\.\\./i18n|\\.)/ja/${namespace}\\.ts":[^\`"']*[\`"']\\./([^\`"']+\\.js)[\`"']`,
    "g",
  );
  const chunks = new Set<string>();
  return blockCode(
    page,
    `the ${namespace} strings`,
    (path) => source.test(path) || chunks.has(path),
    (body) => {
      for (const [, chunk] of body.matchAll(globEntry)) chunks.add(`/assets/${chunk}`);
    },
  );
}

/**
 * Makes a file of a dependency that the app imports on demand
 * (`emojibase-data/en/shortcodes/github.json`) fail to arrive. The
 * development server serves it under its path in `node_modules`; a build
 * names its chunk after the file (`github-<hash>.js`), so pick a file whose
 * name nothing else has.
 * Returns what lets it through again.
 */
export async function failToLoadDependency(page: Page, file: string): Promise<() => Promise<void>> {
  const base =
    file
      .split("/")
      .pop()
      ?.replace(/\.\w+$/, "") ?? file;
  const chunk = new RegExp(`^/assets/${base}-[\\w-]{8}\\.js$`);
  return blockCode(page, file, (path) => path.includes(`/${file}`) || chunk.test(path));
}

/**
 * Makes the code of an `onDemand` part, `features/<area>/<file>`, fail to
 * arrive. The development server serves the file under its own path; a
 * build names the part's chunk after the file (`<name>-<hash>.js`), so pick
 * a file whose name no other module has. Returns what lets it through again.
 */
export async function failToLoadPart(
  page: Page,
  area: string,
  file: string,
): Promise<() => Promise<void>> {
  const source = `/src/features/${area}/${file}`;
  const chunk = new RegExp(`^/assets/${file.replace(/\.tsx?$/, "")}-[\\w-]{8}\\.js$`);
  return blockCode(page, file, (path) => path === source || chunk.test(path));
}

/** Fails every script `blocked` names (`learn` reads the others first), until let through. */
async function blockCode(
  page: Page,
  file: string,
  blocked: (path: string) => boolean,
  learn?: (body: string) => void,
): Promise<() => Promise<void>> {
  let failed = 0;
  let released = false;
  const handler = async (route: Route) => {
    const path = new URL(route.request().url()).pathname;
    if (!released && blocked(path)) {
      failed += 1;
      return route.abort("internetdisconnected");
    }
    if (released || !learn || !path.startsWith("/assets/")) return route.fallback();
    const response = await route.fetch().catch(() => null);
    // A connection the server dropped: the browser asks again by itself.
    if (!response) return route.fallback();
    const body = await response.text();
    learn(body);
    return route.fulfill({ response, body });
  };
  await page.context().route(/\.(js|ts|tsx)(\?|$)/, handler);
  // Let through by switching the block off, not by removing the handler: a chunk it is reading
  // for `learn` right then would be answered twice ("Route is already handled", #1016).
  return async () => {
    await expect.poll(() => failed, { message: `the app asks for ${file}` }).toBeGreaterThan(0);
    released = true;
  };
}

/**
 * What a device says when its connection comes back: the `online` event.
 * Not `context.setOffline(false)`: that reaches the service worker a moment
 * after the page, so what the page loads right on the event can still fail
 * there.
 */
export async function backOnline(page: Page): Promise<void> {
  await page.evaluate(() => window.dispatchEvent(new Event("online")));
}

/**
 * Makes the code of the page `routes/_app/<file>` fail to arrive. The
 * development server serves the page's code under the file's path; a build
 * names its chunk after the file (`announcements.index-<hash>.js`). Routed on
 * the context, so the chunk is blocked when the service worker fetches it
 * too. Returns what lets it through again, once the app has asked for it.
 */
export async function failToLoadPage(page: Page, file: string): Promise<() => Promise<void>> {
  const source = `/src/routes/_app/${file}`;
  const chunk = new RegExp(
    `^/assets/${file.replace(/\.tsx$/, "").replaceAll(".", "\\.")}-[\\w-]{8}\\.js$`,
  );
  let failed = 0;
  const handler = (route: Route) => {
    const path = new URL(route.request().url()).pathname;
    if (path !== source && !chunk.test(path)) return route.fallback();
    failed += 1;
    return route.abort("internetdisconnected");
  };
  await page.context().route(/\.(js|tsx)(\?|$)/, handler);
  return async () => {
    await expect.poll(() => failed, { message: `the app asks for ${file}` }).toBeGreaterThan(0);
    await page.context().unroute(/\.(js|tsx)(\?|$)/, handler);
  };
}

/**
 * The app is deployed while the page is open: the server no longer has this
 * page's build, so its entry answers 404 to the app's check (a `HEAD`, which
 * the service worker leaves to the network). With `until: "reload"`, the page
 * that loads next is the new build and the check passes again; with
 * `"never"` the build stays gone. Counts the page's loads from now on.
 */
export async function deployWhileOpen(
  page: Page,
  until: "reload" | "never",
): Promise<{ loads(): number }> {
  let loads = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest() && request.frame() === page.mainFrame()) loads += 1;
  });
  await page
    .context()
    .route(/\/assets\/.+\.js$/, (route) =>
      route.request().method() === "HEAD" && (until === "never" || loads === 0)
        ? route.fulfill({ status: 404 })
        : route.fallback(),
    );
  return { loads: () => loads };
}

/**
 * Loads the page again under the service worker's control, as for anyone
 * who has used the app before: its scripts, the entry too, are then in the
 * worker's cache.
 */
export async function asReturningVisitor(page: Page): Promise<void> {
  await expect
    .poll(() => page.evaluate(() => navigator.serviceWorker.controller !== null))
    .toBe(true);
  await page.reload();
}

/**
 * What the browser refused (or, under a report-only policy, would have) because of the
 * Content-Security-Policy or the Permissions-Policy while the current test ran.
 */
const policyViolations: string[] = [];

/**
 * Takes the violations matching `pattern` out of the current test's list: for
 * a test that provokes a refusal on purpose (a hostile frame) and checks it.
 */
export function takePolicyViolations(pattern: RegExp): string[] {
  const taken = policyViolations.filter((violation) => pattern.test(violation));
  const kept = policyViolations.filter((violation) => !pattern.test(violation));
  policyViolations.splice(0, policyViolations.length, ...kept);
  return taken;
}

function guardPages(context: BrowserContext): void {
  // Chrome does not log every refusal to the console (a blocked frame, a WebRTC peer); the
  // event fires for all of them.
  void context.addInitScript(() => {
    document.addEventListener("securitypolicyviolation", (event) => {
      console.warn(
        `Content Security Policy: ${event.effectiveDirective} refused ${event.blockedURI || "(inline)"}`,
      );
    });
  });
  context.on("page", (page) => {
    void letHoveredToastsGo(page);
    page.on("console", (message) => {
      const text = message.text();
      if (/content security policy|permissions[- ]policy/i.test(text))
        policyViolations.push(`${page.url()}: ${text}`);
    });
  });
}

/**
 * `test` with a signed-in browser: `me` is a fresh account and `page` is
 * already signed in as it. Every page it opens, in its own context or in one
 * a test makes with `browser.newContext()`, lets hovered toasts go (see
 * `letHoveredToastsGo`), and the test fails when one of them broke the
 * app's Content-Security-Policy or Permissions-Policy.
 */
export const test = base.extend<{ me: Account; policies: undefined }>({
  policies: [
    // biome-ignore lint/correctness/noEmptyPattern: Playwright reads a fixture's dependencies from this pattern.
    async ({}, use) => {
      policyViolations.length = 0;
      await use(undefined);
      expect(policyViolations, "violations of the security policies").toEqual([]);
    },
    { auto: true },
  ],
  context: async ({ context }, use) => {
    guardPages(context);
    await use(context);
  },
  browser: [
    async ({ browser }, use) => {
      const newContext = browser.newContext.bind(browser);
      browser.newContext = async (options) => {
        const context = await newContext(options);
        guardPages(context);
        return context;
      };
      await use(browser);
    },
    { scope: "worker" },
  ],
  me: async ({ page, request }, use) => {
    const account = await createAccount(request, "me");
    await signInAs(page, account);
    await use(account);
  },
});
