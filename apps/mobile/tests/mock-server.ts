import {
  create,
  type DescMessage,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import {
  AuthResponseSchema,
  CancelAccountDeletionResponseSchema,
  GetAuthCapabilitiesResponseSchema,
  GetMeResponseSchema,
  type Me,
  MeSchema,
  RemoveDeviceAccountRequestSchema,
  RemoveDeviceAccountResponseSchema,
  RequestAccountDeletionResponseSchema,
  SetBirthdateRequestSchema,
  SetBirthdateResponseSchema,
  SignInRequestSchema,
  SignOutResponseSchema,
  SignUpRequestSchema,
  SwitchAccountRequestSchema,
} from "../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  ClientFrameSchema,
  GetEndpointsResponseSchema,
  ServerFrameSchema,
} from "../../../packages/api/src/gen/tokuly/realtime/v1/realtime_pb.ts";

interface MockUserRecord {
  id: string;
  handle: string;
  displayName: string;
  email: string;
  password: string;
  birthdate: string;
  minor: boolean;
  tooYoung: boolean;
  deletionScheduled: boolean;
}

interface MockSessionRecord {
  sessionId: string;
  userId: string;
  accessToken: string;
  refreshToken: string;
}

const CORS_HEADERS: Record<string, string> = {
  "access-control-allow-origin": "*",
  "access-control-allow-headers":
    "authorization, content-type, x-tokuly-client, accept-language, connect-protocol-version, connect-timeout-ms",
  "access-control-expose-headers": "x-tokuly-error, content-type",
  "access-control-allow-methods": "GET, POST, OPTIONS",
};

const users = new Map<string, MockUserRecord>();
const sessionsByAccess = new Map<string, MockSessionRecord>();
const sessionsByRefresh = new Map<string, MockSessionRecord>();
const revokedTokens = new Set<string>();
let seq = 1;

function seedUsers(): void {
  const initial: MockUserRecord[] = [
    {
      id: "u_alice",
      handle: "alice",
      displayName: "Alice",
      email: "alice@example.com",
      password: "password123",
      birthdate: "1995-05-10",
      minor: false,
      tooYoung: false,
      deletionScheduled: false,
    },
    {
      id: "u_bob",
      handle: "bob",
      displayName: "Bob",
      email: "bob@example.com",
      password: "password123",
      birthdate: "1992-08-20",
      minor: false,
      tooYoung: false,
      deletionScheduled: false,
    },
    {
      id: "u_young",
      handle: "younguser",
      displayName: "Young User",
      email: "young@example.com",
      password: "password123",
      birthdate: "2016-01-01",
      minor: true,
      tooYoung: true,
      deletionScheduled: false,
    },
    {
      id: "u_nobirth",
      handle: "nobirth",
      displayName: "No Birthdate",
      email: "nobirth@example.com",
      password: "password123",
      birthdate: "",
      minor: true,
      tooYoung: false,
      deletionScheduled: false,
    },
  ];
  for (const user of initial) {
    users.set(user.id, user);
  }
}

seedUsers();

function ageFlags(birthdate: string): { valid: boolean; minor: boolean; tooYoung: boolean } {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(birthdate);
  if (!m) return { valid: false, minor: false, tooYoung: false };
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const now = new Date();
  let age = now.getUTCFullYear() - y;
  const nowMo = now.getUTCMonth() + 1;
  const nowDay = now.getUTCDate();
  if (nowMo < mo || (nowMo === mo && nowDay < d)) age -= 1;
  return { valid: true, minor: age < 18, tooYoung: age < 13 };
}

function toProtoMe(u: MockUserRecord): Me {
  return create(MeSchema, {
    user: {
      id: u.id,
      handle: u.handle,
      displayName: u.displayName,
      avatarVideoUrl: "",
      verified: false,
      deleted: false,
      bot: false,
    },
    email: u.email,
    emailVerified: true,
    bio: "",
    totpEnabled: false,
    passkeyCount: 0,
    hasPassword: true,
    roles: [],
    deletionScheduledAt: u.deletionScheduled ? { seconds: 1800000000n, nanos: 0 } : undefined,
    birthdate: u.birthdate,
    features: {},
    locale: "ja",
    timeZone: "Asia/Tokyo",
    bot: false,
    schoolName: "",
    minor: u.minor,
    tooYoung: u.tooYoung,
  });
}

function issueSession(user: MockUserRecord): MockSessionRecord {
  const n = seq++;
  const session: MockSessionRecord = {
    sessionId: `sess_${user.handle}_${n}`,
    userId: user.id,
    accessToken: `tok_access_${user.handle}_${n}`,
    refreshToken: `tok_refresh_${user.handle}_${n}`,
  };
  sessionsByAccess.set(session.accessToken, session);
  sessionsByRefresh.set(session.refreshToken, session);
  return session;
}

function bearerUser(req: Request): { session: MockSessionRecord; user: MockUserRecord } | null {
  const auth = req.headers.get("authorization") ?? "";
  const token = auth.replace(/^Bearer\s+/i, "").trim();
  if (!token || revokedTokens.has(token)) return null;
  const session = sessionsByAccess.get(token);
  if (session) {
    const user = users.get(session.userId);
    return user ? { session, user } : null;
  }
  // Support seeded account tokens across stateless mock-server restarts (e.g. exact verify relaunch).
  const seeded = /^tok_access_(alice|bob|nobirth)_\d+$/.exec(token);
  if (seeded) {
    const user = findUserByIdentifier(seeded[1]!);
    if (user) {
      return {
        session: {
          sessionId: `sess_${user.handle}_relaunch`,
          userId: user.id,
          accessToken: token,
          refreshToken: `tok_refresh_${user.handle}_relaunch`,
        },
        user,
      };
    }
  }
  return null;
}

function connectError(status: number, code: string, message: string, tokulyCode = ""): Response {
  const headers: Record<string, string> = {
    ...CORS_HEADERS,
    "content-type": "application/json",
  };
  if (tokulyCode) {
    headers["x-tokuly-error"] = tokulyCode;
  }
  return new Response(
    JSON.stringify({
      code,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    { status, headers },
  );
}

function protoOk<S extends DescMessage>(schema: S, value: MessageInitShape<S>): Response {
  const bytes = toBinary(schema, create(schema, value));
  return new Response(bytes.slice(), {
    status: 200,
    headers: {
      ...CORS_HEADERS,
      "content-type": "application/proto",
    },
  });
}

async function decodeReq<S extends DescMessage>(req: Request, schema: S): Promise<MessageShape<S>> {
  const buf = new Uint8Array(await req.arrayBuffer());
  return fromBinary(schema, buf);
}

function findUserByIdentifier(identifier: string): MockUserRecord | undefined {
  const clean = identifier.trim().replace(/^@/, "").toLowerCase();
  for (const user of users.values()) {
    if (user.handle.toLowerCase() === clean || user.email.toLowerCase() === clean) {
      return user;
    }
  }
  return undefined;
}

const port = Number(process.env.PORT ?? 8787);

const server = Bun.serve({
  hostname: "127.0.0.1",
  port,
  async fetch(req, srv) {
    const url = new URL(req.url);

    if (req.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: CORS_HEADERS });
    }

    if (url.pathname === "/health") {
      return new Response("ok", { status: 200, headers: CORS_HEADERS });
    }

    if (url.pathname === "/ws") {
      if (srv.upgrade(req)) return undefined;
      return new Response("WebSocket upgrade failed", { status: 400, headers: CORS_HEADERS });
    }

    if (req.method !== "POST") {
      return connectError(404, "not_found", "Unknown endpoint");
    }

    switch (url.pathname) {
      case "/tokuly.identity.v1.AuthService/GetAuthCapabilities":
        return protoOk(GetAuthCapabilitiesResponseSchema, {
          capabilities: { passkeysAvailable: false },
        });

      case "/tokuly.identity.v1.AuthService/SignIn": {
        const body = await decodeReq(req, SignInRequestSchema);
        const user = findUserByIdentifier(body.identifier);
        if (!user || user.password !== body.password) {
          return connectError(
            401,
            "unauthenticated",
            "ユーザー名またはパスワードが正しくありません。",
            "INVALID_CREDENTIALS",
          );
        }
        const sess = issueSession(user);
        return protoOk(AuthResponseSchema, {
          accessToken: sess.accessToken,
          refreshToken: sess.refreshToken,
          me: toProtoMe(user),
          mfaRequired: false,
          sessionId: sess.sessionId,
        });
      }

      case "/tokuly.identity.v1.AuthService/SignUp": {
        const body = await decodeReq(req, SignUpRequestSchema);
        if (findUserByIdentifier(body.handle)) {
          return connectError(
            409,
            "already_exists",
            "このハンドルはすでに使われています。",
            "HANDLE_TAKEN",
          );
        }
        const flags = ageFlags(body.birthdate);
        if (!flags.valid) {
          return connectError(
            400,
            "invalid_argument",
            "有効な生年月日を入力してください。",
            "BIRTHDATE_INVALID",
          );
        }
        if (flags.tooYoung) {
          return connectError(
            403,
            "permission_denied",
            "13歳未満の方はご利用いただけません。",
            "ACCOUNT_TOO_YOUNG",
          );
        }
        const id = `u_${body.handle}_${seq++}`;
        const user: MockUserRecord = {
          id,
          handle: body.handle,
          displayName: body.displayName || body.handle,
          email: body.email || `${body.handle}@example.com`,
          password: body.password,
          birthdate: body.birthdate,
          minor: flags.minor,
          tooYoung: false,
          deletionScheduled: false,
        };
        users.set(user.id, user);
        const sess = issueSession(user);
        return protoOk(AuthResponseSchema, {
          accessToken: sess.accessToken,
          refreshToken: sess.refreshToken,
          me: toProtoMe(user),
          mfaRequired: false,
          sessionId: sess.sessionId,
        });
      }

      case "/tokuly.identity.v1.AuthService/SignOut": {
        const current = bearerUser(req);
        if (current) {
          revokedTokens.add(current.session.accessToken);
          sessionsByAccess.delete(current.session.accessToken);
          sessionsByRefresh.delete(current.session.refreshToken);
        }
        return protoOk(SignOutResponseSchema, {});
      }

      case "/tokuly.identity.v1.AuthService/SwitchAccount": {
        const body = await decodeReq(req, SwitchAccountRequestSchema);
        const target = sessionsByRefresh.get(body.refreshToken) ?? bearerUser(req)?.session ?? null;
        if (!target) {
          return connectError(
            401,
            "unauthenticated",
            "Account not on device",
            "ACCOUNT_NOT_ON_DEVICE",
          );
        }
        const user = users.get(target.userId);
        if (!user) {
          return connectError(404, "not_found", "User not found");
        }
        const fresh = issueSession(user);
        return protoOk(AuthResponseSchema, {
          accessToken: fresh.accessToken,
          refreshToken: fresh.refreshToken,
          me: toProtoMe(user),
          mfaRequired: false,
          sessionId: fresh.sessionId,
        });
      }

      case "/tokuly.identity.v1.AuthService/RemoveDeviceAccount": {
        const body = await decodeReq(req, RemoveDeviceAccountRequestSchema);
        const target = sessionsByRefresh.get(body.refreshToken);
        if (target) {
          sessionsByAccess.delete(target.accessToken);
          sessionsByRefresh.delete(target.refreshToken);
        }
        return protoOk(RemoveDeviceAccountResponseSchema, {});
      }

      case "/tokuly.identity.v1.AccountService/GetMe": {
        const current = bearerUser(req);
        if (!current) {
          return connectError(401, "unauthenticated", "Sign in required", "UNAUTHENTICATED");
        }
        return protoOk(GetMeResponseSchema, {
          me: toProtoMe(current.user),
        });
      }

      case "/tokuly.identity.v1.AccountService/SetBirthdate": {
        const current = bearerUser(req);
        if (!current) {
          return connectError(401, "unauthenticated", "Sign in required", "UNAUTHENTICATED");
        }
        const body = await decodeReq(req, SetBirthdateRequestSchema);
        const flags = ageFlags(body.birthdate);
        if (!flags.valid) {
          return connectError(
            400,
            "invalid_argument",
            "有効な生年月日を入力してください。",
            "BIRTHDATE_INVALID",
          );
        }
        current.user.birthdate = body.birthdate;
        current.user.minor = flags.minor;
        current.user.tooYoung = flags.tooYoung;
        return protoOk(SetBirthdateResponseSchema, {
          me: toProtoMe(current.user),
        });
      }

      case "/tokuly.identity.v1.AccountService/RequestAccountDeletion": {
        const current = bearerUser(req);
        if (!current) {
          return connectError(401, "unauthenticated", "Sign in required", "UNAUTHENTICATED");
        }
        current.user.deletionScheduled = true;
        return protoOk(RequestAccountDeletionResponseSchema, {});
      }

      case "/tokuly.identity.v1.AccountService/CancelAccountDeletion": {
        const current = bearerUser(req);
        if (!current) {
          return connectError(401, "unauthenticated", "Sign in required", "UNAUTHENTICATED");
        }
        current.user.deletionScheduled = false;
        return protoOk(CancelAccountDeletionResponseSchema, {});
      }

      case "/tokuly.realtime.v1.RealtimeService/GetEndpoints": {
        return protoOk(GetEndpointsResponseSchema, {
          webtransportUrl: "",
          webtransportCertHashes: [],
          websocketUrl: `ws://127.0.0.1:${port}/ws`,
        });
      }

      default: {
        // Known Tokuly Connect-RPC services return empty valid proto3 frames so
        // signed-in tab resources load gracefully in UI smoke/verify tests.
        const knownDomain =
          /^\/tokuly\.(geo|chat|social|notify|notes|feed|video|shorts|live|engagement|plans|quest|stamp|ask|community|emoji|federation|moments|school|search|spaces|wallet|media|dev)\.v1\./.test(
            url.pathname,
          ) || /^\/tokuly\.identity\.v1\.(AccountService|ProfileService)\//.test(url.pathname);
        if (knownDomain && bearerUser(req)) {
          return new Response(new Uint8Array(0), {
            status: 200,
            headers: {
              ...CORS_HEADERS,
              "content-type": "application/proto",
            },
          });
        }
        return connectError(404, "not_found", `Unhandled RPC: ${url.pathname}`);
      }
    }
  },
  websocket: {
    open() {},
    message(ws, message) {
      if (typeof message === "string") return;
      try {
        const frame = fromBinary(ClientFrameSchema, new Uint8Array(message));
        if (frame.body.case === "hello") {
          const sess = sessionsByAccess.get(frame.body.value.accessToken);
          const reply = create(ServerFrameSchema, {
            replyTo: frame.id,
            topic: "",
            body: {
              case: "welcome",
              value: {
                connectionId: `mock-conn-${seq++}`,
                userId: sess?.userId ?? "",
                heartbeatIntervalMs: 30000,
              },
            },
          });
          ws.send(toBinary(ServerFrameSchema, reply));
        }
      } catch {
        // Ignore malformed test frames.
      }
    },
  },
});

console.log(`mock-server listening on http://127.0.0.1:${server.port}`);
