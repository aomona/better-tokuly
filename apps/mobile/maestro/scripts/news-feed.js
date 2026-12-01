// Arranges state through the API (Connect RPC with JSON), the way the web's browser tests
// do. SERVER and FEED (the feed server on the host, `node maestro/news-feed.mjs`) come
// from the command line, MAILPIT too when it is not the dev machine's; PASSWORD from the
// flow. Without FEED, or where the API refuses a loopback feed (CI's stack), only `me` is
// made and the flow opens an empty or someone else's list.
function call(method, body, token) {
  const headers = { "content-type": "application/json" };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = http.post(`${SERVER}/api/${method}`, { headers, body: JSON.stringify(body) });
  if (!response.ok) throw new Error(`${method}: ${response.status} ${response.body}`);
  return json(response.body);
}

function signUp(prefix) {
  const handle = `${prefix}${Date.now().toString(36)}${Math.floor(Math.random() * 1000)}`;
  const response = call("tokuly.identity.v1.AuthService/SignUp", {
    email: `${handle}@e2e.tokuly.test`,
    password: PASSWORD,
    handle,
    displayName: `${prefix} ${handle.slice(-4)}`,
    birthdate: "2007-05-05",
    acceptTerms: true,
    client: { deviceId: `maestro-${handle}` },
  });
  return { handle, token: response.accessToken, id: response.me.user.id };
}

function wait(ms) {
  const until = Date.now() + ms;
  while (Date.now() < until) {}
}

// The deployment's admin (TOKULY_ADMIN_USER), the browser tests' account with their
// password, so both can run against one API: the role comes once its address is verified,
// through the link Mailpit caught.
const ADMIN = "e2e-admin@e2e.tokuly.test";
const ADMIN_PASSWORD = "correct horse battery";
const MAIL = typeof MAILPIT === "undefined" ? "http://127.0.0.1:58025" : MAILPIT;
function admin() {
  const signIn = () =>
    call("tokuly.identity.v1.AuthService/SignIn", { identifier: ADMIN, password: ADMIN_PASSWORD });
  try {
    call("tokuly.identity.v1.AuthService/SignUp", {
      email: ADMIN,
      password: ADMIN_PASSWORD,
      handle: "e2e_admin",
      displayName: "Admin",
      birthdate: "1990-01-01",
      acceptTerms: true,
    });
  } catch (error) {
    // Made by an earlier run, or by the browser tests.
    if (!/already_exists|TAKEN/i.test(String(error))) throw error;
  }
  let auth = signIn();
  if ((auth.me.roles || []).indexOf("admin") >= 0) return auth.accessToken;
  if (!auth.me.emailVerified) {
    const found = json(
      http.get(`${MAIL}/api/v1/search?query=${encodeURIComponent(`to:${ADMIN}`)}&limit=5`).body,
    );
    for (const { ID } of found.messages) {
      const text = json(http.get(`${MAIL}/api/v1/message/${ID}`).body).Text || "";
      const link = /\/verify-email\?token=([\w.~%-]+)/.exec(text);
      if (!link) continue;
      try {
        call("tokuly.identity.v1.AuthService/VerifyEmail", { token: decodeURIComponent(link[1]) });
      } catch (error) {
        if (!/TOKEN_INVALID/.test(String(error))) throw error;
      }
      break;
    }
  }
  for (let attempt = 0; attempt < 20; attempt++) {
    auth = signIn();
    if ((auth.me.roles || []).indexOf("admin") >= 0) return auth.accessToken;
    wait(1000);
  }
  throw new Error("the admin account never got its role");
}

// A source of three articles of its own, fetched by the API in the background; `null`
// where it cannot be.
function arrange(me) {
  if (typeof FEED === "undefined") return null;
  const token = admin();
  const id = Date.now().toString(36) + Math.floor(Math.random() * 1000);
  let source;
  try {
    source = call(
      "tokuly.feed.v1.NewsAdminService/CreateNewsSource",
      { feedUrl: `${FEED}/feed-${id}.xml` },
      token,
    ).source;
  } catch (error) {
    if (/FEED_URL_NOT_ALLOWED/.test(String(error))) return null;
    throw error;
  }
  for (let attempt = 0; attempt < 60; attempt++) {
    const listed = call(
      "tokuly.feed.v1.NewsService/ListNews",
      { sourceId: source.id, page: { limit: 20 } },
      me.token,
    );
    if ((listed.articles || []).length === 3)
      return { source, tag: `e2e${id}`, articles: listed.articles };
    wait(1000);
  }
  throw new Error("the feed's articles never arrived");
}

const me = signUp("me");
const feed = arrange(me);
output.me = me.handle;
output.run = feed ? "yes" : "no";
if (feed) {
  output.source = feed.source.id;
  output.tag = feed.tag;
  // Newest first: the one the flow reads.
  output.article = feed.articles[0].id;
}
