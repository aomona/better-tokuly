import { afterEach, describe, expect, it } from "bun:test";
import {
  create,
  type DescMessage,
  fromBinary,
  type MessageInitShape,
  type MessageShape,
  toBinary,
} from "@bufbuild/protobuf";
import { GetMeResponseSchema } from "../../../../../packages/api/src/gen/tokuly/identity/v1/identity_pb.ts";
import {
  GetGiftTiersResponseSchema,
  ListReceivedGiftsResponseSchema,
  ListSentGiftsResponseSchema,
  SendGiftRequestSchema,
  SendGiftResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/live/v1/live_pb.ts";
import { ListMyChannelsResponseSchema } from "../../../../../packages/api/src/gen/tokuly/video/v1/video_pb.ts";
import {
  CancelPayoutRequestRequestSchema,
  CancelPayoutRequestResponseSchema,
  CancelPurchaseRequestSchema,
  CancelPurchaseResponseSchema,
  ClaimDailyBonusResponseSchema,
  ConfirmPurchaseRequestSchema,
  ConfirmPurchaseResponseSchema,
  EarningsBucket,
  EntryKind,
  GetBalanceResponseSchema,
  GetDailyBonusResponseSchema,
  GetEarningsSummaryRequestSchema,
  GetEarningsSummaryResponseSchema,
  GetSpendingLimitResponseSchema,
  LedgerAccount,
  ListCoinPackagesResponseSchema,
  ListLedgerEntriesRequestSchema,
  ListLedgerEntriesResponseSchema,
  ListPayoutRequestsResponseSchema,
  ListPurchasesResponseSchema,
  PackageBadge,
  PayoutMethod,
  PayoutStatus,
  PurchaseStatus,
  RequestPayoutRequestSchema,
  RequestPayoutResponseSchema,
  SetSpendingLimitRequestSchema,
  SetSpendingLimitResponseSchema,
  StartPurchaseRequestSchema,
  StartPurchaseResponseSchema,
} from "../../../../../packages/api/src/gen/tokuly/wallet/v1/wallet_pb.ts";
import type { Store } from "../../../app.contract.d.ts";
import { getWalletRuntimeSnapshotForTests, walletHandlers } from "../features/wallet.ts";
import { runForget } from "../lifecycle.ts";
import { resetAuthGenForTests } from "../rpc.ts";
import { upsertAccountInVault, VAULT_SECRET_KEY } from "../vault.ts";

function createMemoryStore(initial: Record<string, string> = {}): Store {
  const map = new Map<string, string>(Object.entries(initial));
  return {
    get: (k) => map.get(k) ?? null,
    set: (k, v) => {
      map.set(k, v);
    },
    forget: (k) => {
      map.delete(k);
    },
    has: (k) => map.has(k),
    locked: () => false,
    unlock: async (k) => map.get(k) ?? null,
    protect: async () => {},
    unprotect: async () => {},
    keepKey: async () => {},
    key: async () => null,
  };
}

function makeAuthedStore(
  serverUrl: string,
  account = { accountId: "u_alice", handle: "alice", token: "tok_alice" },
): Store {
  const vault = upsertAccountInVault(
    { version: 1, currentServer: serverUrl, servers: {} },
    serverUrl,
    {
      accountId: account.accountId,
      handle: account.handle,
      displayName: account.handle,
      avatarUrl: "",
      token: account.token,
      refreshToken: "ref_1",
      sessionId: "sess_1",
      updatedAt: 1000,
    },
    true,
  );
  return createMemoryStore({ [VAULT_SECRET_KEY]: JSON.stringify(vault) });
}

function protoOk<S extends DescMessage>(schema: S, value: MessageInitShape<S>): Response {
  const bytes = toBinary(schema, create(schema, value));
  return new Response(bytes.slice(), {
    status: 200,
    headers: { "content-type": "application/proto" },
  });
}

function connectError(status: number, code: string, message: string, tokulyCode = ""): Response {
  const headers: Record<string, string> = { "content-type": "application/json" };
  if (tokulyCode) headers["x-tokuly-error"] = tokulyCode;
  return new Response(
    JSON.stringify({
      code,
      message,
      details: tokulyCode ? [{ debug: { code: tokulyCode } }] : [],
    }),
    { status, headers },
  );
}

async function decodeReq<S extends DescMessage>(req: Request, schema: S): Promise<MessageShape<S>> {
  return fromBinary(schema, new Uint8Array(await req.arrayBuffer()));
}

interface MockWalletState {
  minor: boolean;
  features: Record<string, boolean>;
  coins: bigint;
  earnings: bigint;
  revision: bigint;
  bonusClaimable: boolean;
  bonusStreak: number;
  ownLimitYen: bigint | undefined;
  ceilingYen: bigint | undefined;
  spentYen: bigint;
  emptyProtoMode: boolean;
  forceUnavailable: boolean;
  includePassPackage: boolean;
  startPurchaseStatus: PurchaseStatus;
  rpcLog: string[];
  ledgerCalls: Array<{ account: LedgerAccount; cursor: string; limit: number }>;
  startPurchaseCalls: Array<{ packageId: string; provider: string; idempotencyKey: string }>;
  payoutRequestCalls: Array<{
    coins: bigint;
    method: PayoutMethod;
    destination: string;
    note: string;
  }>;
  sendGiftCalls: Array<{
    streamId: string;
    coins: bigint;
    message: string;
    idempotencyKey: string;
  }>;
}

function createMockState(minor = false): MockWalletState {
  return {
    minor,
    features: {},
    coins: 1250n,
    earnings: 3400n,
    revision: 7n,
    bonusClaimable: true,
    bonusStreak: 3,
    ownLimitYen: 5000n,
    ceilingYen: minor ? 5000n : undefined,
    spentYen: 1200n,
    emptyProtoMode: false,
    forceUnavailable: false,
    includePassPackage: false,
    startPurchaseStatus: PurchaseStatus.COMPLETED,
    rpcLog: [],
    ledgerCalls: [],
    startPurchaseCalls: [],
    payoutRequestCalls: [],
    sendGiftCalls: [],
  };
}

function resolveMockLimitYen(
  ceilingYen: bigint | undefined,
  ownLimitYen: bigint | undefined,
): bigint | undefined {
  if (ceilingYen !== undefined && ownLimitYen !== undefined) {
    if (ceilingYen < ownLimitYen) return ceilingYen;
    return ownLimitYen;
  }
  return ownLimitYen ?? ceilingYen;
}

function startMockServer(state: MockWalletState) {
  let buySeq = 1;
  let paySeq = 1;
  let giftSeq = 1;

  const activePayouts = [
    {
      id: "pay_old_1",
      status: PayoutStatus.PAID,
      coins: 2000n,
      payoutMinor: 2000n,
      currency: "JPY",
      method: PayoutMethod.BANK_TRANSFER,
      destination: "みずほ銀行 渋谷支店 1234567",
      note: "",
      reviewNote: "振込完了",
      paymentReference: "TRF-9988",
      createdAt: { seconds: 1700000000n, nanos: 0 },
      paidAt: { seconds: 1700086400n, nanos: 0 },
    },
  ];

  return Bun.serve({
    hostname: "127.0.0.1",
    port: 0,
    async fetch(req) {
      const url = new URL(req.url);
      if (req.headers.get("authorization") !== "Bearer tok_alice") {
        return connectError(401, "unauthenticated", "bad token", "UNAUTHENTICATED");
      }

      state.rpcLog.push(url.pathname);

      if (state.forceUnavailable) {
        return connectError(503, "unavailable", "");
      }

      if (state.emptyProtoMode) {
        return new Response(new Uint8Array(0), {
          status: 200,
          headers: { "content-type": "application/proto" },
        });
      }

      switch (url.pathname) {
        case "/tokuly.identity.v1.AccountService/GetMe":
          return protoOk(GetMeResponseSchema, {
            me: {
              user: {
                id: "u_alice",
                handle: "alice",
                displayName: "Alice",
                avatarVideoUrl: "",
                verified: true,
                deleted: false,
                bot: false,
              },
              minor: state.minor,
              features: state.features,
              locale: "ja",
              timeZone: "Asia/Tokyo",
            },
          });

        case "/tokuly.wallet.v1.WalletService/GetBalance":
          return protoOk(GetBalanceResponseSchema, {
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision,
            },
          });

        case "/tokuly.wallet.v1.WalletService/GetDailyBonus":
          return protoOk(GetDailyBonusResponseSchema, {
            bonus: {
              claimable: state.bonusClaimable,
              streak: state.bonusStreak,
              nextCoins: 50n,
              nextCycleDay: 4,
              nextClaimAt: state.bonusClaimable ? undefined : { seconds: 1700100000n, nanos: 0 },
              cycle: [10n, 20n, 30n, 50n, 60n, 80n, 150n],
              longestStreak: 12,
              totalClaims: 40,
            },
          });

        case "/tokuly.wallet.v1.WalletService/ClaimDailyBonus":
          if (!state.bonusClaimable) {
            return connectError(
              409,
              "failed_precondition",
              "already claimed",
              "DAILY_BONUS_ALREADY_CLAIMED",
            );
          }
          state.bonusClaimable = false;
          state.bonusStreak += 1;
          state.coins += 50n;
          state.revision += 1n;
          return protoOk(ClaimDailyBonusResponseSchema, {
            coins: 50n,
            bonus: {
              claimable: false,
              streak: state.bonusStreak,
              nextCoins: 60n,
              nextCycleDay: 5,
              nextClaimAt: { seconds: 1700100000n, nanos: 0 },
              cycle: [10n, 20n, 30n, 50n, 60n, 80n, 150n],
              longestStreak: 12,
              totalClaims: 41,
            },
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision,
            },
          });

        case "/tokuly.wallet.v1.WalletService/GetSpendingLimit": {
          const limitYen = resolveMockLimitYen(state.ceilingYen, state.ownLimitYen);
          const remainingYen =
            limitYen !== undefined
              ? limitYen > state.spentYen
                ? limitYen - state.spentYen
                : 0n
              : undefined;
          return protoOk(GetSpendingLimitResponseSchema, {
            limit: {
              ceilingYen: state.ceilingYen,
              ownLimitYen: state.ownLimitYen,
              limitYen,
              spentYen: state.spentYen,
              remainingYen,
              resetsAt: { seconds: 1701388800n, nanos: 0 },
            },
          });
        }

        case "/tokuly.wallet.v1.WalletService/SetSpendingLimit": {
          const reqBody = await decodeReq(req, SetSpendingLimitRequestSchema);
          if (state.minor && reqBody.limitYen === undefined) {
            return connectError(
              403,
              "permission_denied",
              "cannot clear under 18",
              "SPENDING_LIMIT_RESTRICTED",
            );
          }
          if (
            state.ceilingYen !== undefined &&
            reqBody.limitYen !== undefined &&
            reqBody.limitYen > state.ceilingYen
          ) {
            return connectError(
              403,
              "permission_denied",
              "above ceiling",
              "SPENDING_LIMIT_RESTRICTED",
            );
          }
          state.ownLimitYen = reqBody.limitYen;
          const limitYen = resolveMockLimitYen(state.ceilingYen, state.ownLimitYen);
          return protoOk(SetSpendingLimitResponseSchema, {
            limit: {
              ceilingYen: state.ceilingYen,
              ownLimitYen: state.ownLimitYen,
              limitYen,
              spentYen: state.spentYen,
              remainingYen:
                limitYen !== undefined
                  ? limitYen > state.spentYen
                    ? limitYen - state.spentYen
                    : 0n
                  : undefined,
            },
          });
        }

        case "/tokuly.wallet.v1.WalletService/ListCoinPackages": {
          const pkgs = [
            {
              id: "pkg_500",
              sku: "coins_500",
              coins: 500n,
              bonusCoins: 50n,
              priceMinor: 500n,
              currency: "JPY",
              badge: PackageBadge.POPULAR,
              sortOrder: 1,
              active: true,
            },
            {
              id: "pkg_5000",
              sku: "coins_5000",
              coins: 5000n,
              bonusCoins: 800n,
              priceMinor: 4800n,
              currency: "JPY",
              badge: PackageBadge.BEST_VALUE,
              sortOrder: 2,
              active: true,
            },
          ];
          if (state.includePassPackage) {
            pkgs.push({
              id: "pkg_pass_monthly",
              sku: "pass_monthly",
              coins: 300n,
              bonusCoins: 0n,
              priceMinor: 580n,
              currency: "JPY",
              badge: PackageBadge.LIMITED,
              sortOrder: 3,
              active: true,
            });
          }
          return protoOk(ListCoinPackagesResponseSchema, {
            packages: pkgs,
            providers: ["development", "stripe"],
          });
        }

        case "/tokuly.wallet.v1.WalletService/StartPurchase": {
          const body = await decodeReq(req, StartPurchaseRequestSchema);
          state.startPurchaseCalls.push({
            packageId: body.packageId,
            provider: body.provider,
            idempotencyKey: body.idempotencyKey,
          });
          const id = `pur_${buySeq++}`;
          const completed = state.startPurchaseStatus === PurchaseStatus.COMPLETED;
          if (completed) {
            state.coins += 550n;
            state.revision += 1n;
          }
          return protoOk(StartPurchaseResponseSchema, {
            purchase: {
              id,
              status: state.startPurchaseStatus,
              packageId: body.packageId,
              sku: body.packageId === "pkg_pass_monthly" ? "pass_monthly" : "coins_500",
              coins: 500n,
              bonusCoins: 50n,
              priceMinor: 500n,
              currency: "JPY",
              provider: body.provider || "development",
              checkoutUrl: completed ? "" : "https://pay.example/checkout/1",
              createdAt: { seconds: 1700001000n, nanos: 0 },
              completedAt: completed ? { seconds: 1700001001n, nanos: 0 } : undefined,
            },
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision,
            },
          });
        }

        case "/tokuly.wallet.v1.WalletService/ConfirmPurchase": {
          const body = await decodeReq(req, ConfirmPurchaseRequestSchema);
          state.coins += 550n;
          state.revision += 1n;
          return protoOk(ConfirmPurchaseResponseSchema, {
            purchase: {
              id: body.purchaseId,
              status: PurchaseStatus.COMPLETED,
              packageId: "pkg_500",
              sku: "coins_500",
              coins: 500n,
              bonusCoins: 50n,
              priceMinor: 500n,
              currency: "JPY",
              provider: "stripe",
              createdAt: { seconds: 1700001000n, nanos: 0 },
              completedAt: { seconds: 1700001050n, nanos: 0 },
            },
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision,
            },
          });
        }

        case "/tokuly.wallet.v1.WalletService/CancelPurchase": {
          const body = await decodeReq(req, CancelPurchaseRequestSchema);
          return protoOk(CancelPurchaseResponseSchema, {
            purchase: {
              id: body.purchaseId,
              status: PurchaseStatus.CANCELLED,
              packageId: "pkg_500",
              sku: "coins_500",
              coins: 500n,
              bonusCoins: 50n,
              priceMinor: 500n,
              currency: "JPY",
              provider: "stripe",
            },
          });
        }

        case "/tokuly.wallet.v1.WalletService/ListPurchases":
          return protoOk(ListPurchasesResponseSchema, {
            purchases: [
              {
                id: "pur_done_1",
                status: PurchaseStatus.COMPLETED,
                packageId: "pkg_500",
                sku: "coins_500",
                coins: 500n,
                bonusCoins: 50n,
                priceMinor: 500n,
                currency: "JPY",
                provider: "development",
                createdAt: { seconds: 1700000100n, nanos: 0 },
                completedAt: { seconds: 1700000101n, nanos: 0 },
              },
            ],
            page: { nextCursor: "", hasMore: false },
          });

        case "/tokuly.wallet.v1.WalletService/ListLedgerEntries": {
          const body = await decodeReq(req, ListLedgerEntriesRequestSchema);
          state.ledgerCalls.push({
            account: body.account,
            cursor: body.page?.cursor ?? "",
            limit: body.page?.limit ?? 0,
          });
          if (body.page?.cursor === "bad_cursor") {
            return connectError(400, "invalid_argument", "bad cursor", "INVALID_CURSOR");
          }
          if (body.page?.cursor === "page_2") {
            return protoOk(ListLedgerEntriesResponseSchema, {
              entries: [
                {
                  id: "ent_page2",
                  kind: EntryKind.GRANT,
                  reason: "daily_bonus",
                  description: "ログインボーナス",
                  coinsDelta: 20n,
                  earningsDelta: 0n,
                  amount: 20n,
                  fee: 0n,
                  memoJson: '{"streak":2}',
                  createdAt: { seconds: 1699900000n, nanos: 0 },
                },
              ],
              page: { nextCursor: "", hasMore: false },
            });
          }
          return protoOk(ListLedgerEntriesResponseSchema, {
            entries: [
              {
                id: "ent_gift_in",
                kind: EntryKind.TRANSFER,
                reason: "live.gift",
                description: "ライブギフトを受け取りました",
                coinsDelta: 0n,
                earningsDelta: 450n,
                amount: 500n,
                fee: 50n,
                counterpart: {
                  id: "u_bob",
                  handle: "bob",
                  displayName: "Bob",
                  avatarVideoUrl: "",
                  verified: false,
                  deleted: false,
                  bot: false,
                },
                memoJson: '{"channel_id":"ch_1"}',
                createdAt: { seconds: 1700004000n, nanos: 0 },
              },
              {
                id: "ent_gift_out",
                kind: EntryKind.TRANSFER,
                reason: "live.gift",
                description: "ライブギフトを送りました",
                coinsDelta: -100n,
                earningsDelta: 0n,
                amount: 100n,
                fee: 0n,
                counterpartHidden: true,
                memoJson: '{"channel_id":"ch_9"}',
                createdAt: { seconds: 1700003000n, nanos: 0 },
              },
              {
                id: "ent_spend_stamp",
                kind: EntryKind.SPEND,
                reason: "stamp.pack",
                description: "スタンプパックを購入しました",
                coinsDelta: -200n,
                earningsDelta: 0n,
                amount: 200n,
                fee: 0n,
                memoJson: '{"pack_name":"もちもちねこ"}',
                createdAt: { seconds: 1700002000n, nanos: 0 },
              },
            ],
            page: { nextCursor: "page_2", hasMore: true },
          });
        }

        case "/tokuly.wallet.v1.EarningsService/GetEarningsSummary": {
          const body = await decodeReq(req, GetEarningsSummaryRequestSchema);
          return protoOk(GetEarningsSummaryResponseSchema, {
            available: state.earnings,
            pendingPayout: 0n,
            lifetimeEarned: 12400n,
            lifetimePaidOut: 9000n,
            period: {
              gross: body.bucket === EarningsBucket.MONTH ? 12000n : 4000n,
              fee: body.bucket === EarningsBucket.MONTH ? 1200n : 400n,
              net: body.bucket === EarningsBucket.MONTH ? 10800n : 3600n,
              count: 14,
            },
            byReason: [
              {
                reason: "live.gift",
                label: "ライブギフト",
                totals: { gross: 3000n, fee: 300n, net: 2700n, count: 9 },
              },
              {
                reason: "stamp.pack",
                label: "スタンプ売上",
                totals: { gross: 1000n, fee: 100n, net: 900n, count: 5 },
              },
            ],
            series: [
              {
                periodStart: { seconds: 1700000000n, nanos: 0 },
                totals: { gross: 4000n, fee: 400n, net: 3600n, count: 14 },
              },
            ],
            payoutTerms: {
              minCoins: 1000n,
              currency: "JPY",
              minorPer100Coins: 100n,
              platformFeePercent: 10,
            },
          });
        }

        case "/tokuly.wallet.v1.EarningsService/ListPayoutRequests":
          return protoOk(ListPayoutRequestsResponseSchema, {
            payouts: activePayouts,
            page: { nextCursor: "", hasMore: false },
          });

        case "/tokuly.wallet.v1.EarningsService/RequestPayout": {
          const body = await decodeReq(req, RequestPayoutRequestSchema);
          state.payoutRequestCalls.push({
            coins: body.coins,
            method: body.method,
            destination: body.destination,
            note: body.note,
          });
          if (body.coins < 1000n) {
            return connectError(400, "invalid_argument", "below minimum", "PAYOUT_BELOW_MINIMUM");
          }
          if (body.coins > state.earnings) {
            return connectError(
              409,
              "failed_precondition",
              "insufficient",
              "INSUFFICIENT_EARNINGS",
            );
          }
          state.earnings -= body.coins;
          const payoutId = `pay_${paySeq++}`;
          const created = {
            id: payoutId,
            status: PayoutStatus.PENDING,
            coins: body.coins,
            payoutMinor: body.coins,
            currency: "JPY",
            method: body.method,
            destination: body.destination,
            note: body.note,
            reviewNote: "",
            paymentReference: "",
            createdAt: { seconds: 1700010000n, nanos: 0 },
          };
          activePayouts.unshift(created);
          return protoOk(RequestPayoutResponseSchema, {
            payout: created,
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision + 1n,
            },
          });
        }

        case "/tokuly.wallet.v1.EarningsService/CancelPayoutRequest": {
          const body = await decodeReq(req, CancelPayoutRequestRequestSchema);
          const target = activePayouts.find((p) => p.id === body.payoutId);
          if (!target) {
            return connectError(404, "not_found", "missing", "PAYOUT_NOT_FOUND");
          }
          target.status = PayoutStatus.CANCELLED;
          state.earnings += target.coins;
          return protoOk(CancelPayoutRequestResponseSchema, {
            payout: target,
            balance: {
              coins: state.coins,
              earnings: state.earnings,
              revision: state.revision + 1n,
            },
          });
        }

        case "/tokuly.live.v1.LiveGiftService/GetGiftTiers":
          return protoOk(GetGiftTiersResponseSchema, {
            tiers: [
              {
                level: 1,
                minCoins: 100n,
                color: "#22c55e",
                backgroundColor: "#dcfce7",
                textColor: "#14532d",
                maxMessageLength: 100,
                highlightSeconds: 30,
              },
            ],
            minCoins: 10n,
            maxCoins: 50000n,
            platformFeePercent: 10,
          });

        case "/tokuly.video.v1.ChannelService/ListMyChannels":
          return protoOk(ListMyChannelsResponseSchema, {
            channels: [
              {
                summary: {
                  id: "ch_alice",
                  handle: "alice_ch",
                  name: "Alice Channel",
                  verified: true,
                  subscriberCount: 420n,
                },
              },
            ],
          });

        case "/tokuly.live.v1.LiveGiftService/ListSentGifts":
          return protoOk(ListSentGiftsResponseSchema, {
            gifts: [
              {
                id: "gift_s1",
                streamId: "str_bob_1",
                streamTitle: "夜ふかし雑談",
                channel: {
                  id: "ch_bob",
                  handle: "bob_ch",
                  name: "Bob Stream",
                  verified: false,
                  subscriberCount: 120n,
                },
                coins: 300n,
                tier: 2,
                message: "応援してます！",
                createdAt: { seconds: 1700005000n, nanos: 0 },
                offsetMs: 12000n,
                netCoins: 0n,
              },
            ],
            page: { nextCursor: "", hasMore: false },
          });

        case "/tokuly.live.v1.LiveGiftService/ListReceivedGifts":
          return protoOk(ListReceivedGiftsResponseSchema, {
            gifts: [
              {
                id: "gift_r1",
                streamId: "str_alice_1",
                streamTitle: "お絵かき配信",
                channel: {
                  id: "ch_alice",
                  handle: "alice_ch",
                  name: "Alice Channel",
                  verified: true,
                  subscriberCount: 420n,
                },
                sender: {
                  id: "u_bob",
                  handle: "bob",
                  displayName: "Bob",
                  avatarVideoUrl: "",
                  verified: false,
                  deleted: false,
                  bot: false,
                },
                coins: 500n,
                tier: 3,
                message: "すごいイラスト！",
                createdAt: { seconds: 1700006000n, nanos: 0 },
                offsetMs: 55000n,
                netCoins: 450n,
              },
            ],
            page: { nextCursor: "", hasMore: false },
            totalCoins: 500n,
            totalNetCoins: 450n,
          });

        case "/tokuly.live.v1.LiveGiftService/SendGift": {
          const body = await decodeReq(req, SendGiftRequestSchema);
          state.sendGiftCalls.push({
            streamId: body.streamId,
            coins: body.coins,
            message: body.message,
            idempotencyKey: body.idempotencyKey,
          });
          if (body.coins > state.coins) {
            return connectError(409, "failed_precondition", "low coins", "INSUFFICIENT_COINS");
          }
          state.coins -= body.coins;
          return protoOk(SendGiftResponseSchema, {
            gift: {
              id: `gift_${giftSeq++}`,
              streamId: body.streamId,
              streamTitle: "Live Stream",
              coins: body.coins,
              tier: 1,
              message: body.message,
              createdAt: { seconds: 1700012000n, nanos: 0 },
              offsetMs: 1000n,
              netCoins: 0n,
            },
            balance: state.coins,
          });
        }

        default:
          return connectError(404, "not_found", `Unhandled RPC: ${url.pathname}`);
      }
    },
  });
}

let serversToStop: Array<{ stop(closeActiveConnections?: boolean): void }> = [];

afterEach(() => {
  for (const srv of serversToStop) {
    srv.stop(true);
  }
  serversToStop = [];
  runForget();
  resetAuthGenForTests();
});

describe("wallet data handlers", () => {
  it("returns empty home data safely when authGen <= 0 and error when signed out", async () => {
    const emptyStore = createMemoryStore();
    const idle = await walletHandlers.walletLoadHome([0, false], emptyStore);
    expect(idle.balance.coins).toBe(0);
    expect(idle.error).toBe("");

    const unauth = await walletHandlers.walletLoadHome([1, false], emptyStore);
    expect(unauth.error).toBe("ログインが必要です。");
  });

  it("loads wallet home overview, daily bonus, spending limit, pass summary, and recent ledger with JSON-safe values", async () => {
    const state = createMockState(false);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const home = await walletHandlers.walletLoadHome([1, false], store);
    expect(home.error).toBe("");
    expect(home.balance.coins).toBe(1250);
    expect(home.balance.coinsLabel).toBe("1,250 コイン");
    expect(home.balance.earnings).toBe(3400);
    expect(home.bonus.available).toBe(true);
    expect(home.bonus.claimable).toBe(true);
    expect(home.bonus.streak).toBe(3);
    expect(home.bonus.cycle).toEqual([10, 20, 30, 50, 60, 80, 150]);
    expect(home.limit.ownLimitYen).toBe(5000);
    expect(home.limit.remainingYen).toBe(3800);
    expect(home.earningsAvailable).toBe(3400);
    expect(home.minPayoutCoins).toBe(1000);
    expect(home.featuredPackages.length).toBe(2);
    expect(home.featuredPackages[1]?.overLimit).toBe(true);
    expect(home.recentEntries.length).toBe(3);
    expect(home.minorBlocked).toBe(false);

    // Ensure zero BigInt or non-serializable values.
    expect(() => JSON.stringify(home)).not.toThrow();
  });

  it("handles empty proto3 mock responses and server 503 errors gracefully", async () => {
    const state = createMockState(false);
    state.emptyProtoMode = true;
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const home = await walletHandlers.walletLoadHome([1, false], store);
    expect(home.error).toBe("");
    expect(home.balance.coins).toBe(0);
    expect(home.featuredPackages).toEqual([]);

    state.emptyProtoMode = false;
    state.forceUnavailable = true;
    const failed = await walletHandlers.walletLoadHome([1, false], store);
    expect(failed.error).toContain("サーバー");
  });

  it("allows claiming daily login bonus even for minors, and maps already-claimed errors", async () => {
    const state = createMockState(true);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const claimOk = await walletHandlers.walletClaimDailyBonus([], store);
    expect(claimOk.ok).toBe(true);
    expect(claimOk.balanceCoins).toBe(1300);

    const claimDup = await walletHandlers.walletClaimDailyBonus([], store);
    expect(claimDup.ok).toBe(false);
    expect(claimDup.error).toContain("受け取り済み");
  });

  it("enforces under-18 spending limit rules and blocks clearing or exceeding ceiling before RPC", async () => {
    const state = createMockState(true);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    await walletHandlers.walletLoadPass([1, true], store);
    state.rpcLog = [];

    const clearBlocked = await walletHandlers.walletSetSpendingLimit([0, true, true], store);
    expect(clearBlocked.ok).toBe(false);
    expect(clearBlocked.error).toContain("解除できません");
    expect(state.rpcLog).toEqual([]);

    const aboveCeiling = await walletHandlers.walletSetSpendingLimit([10000, false, true], store);
    expect(aboveCeiling.ok).toBe(false);
    expect(aboveCeiling.error).toContain("¥5,000");
    expect(state.rpcLog).toEqual([]);

    const lowerOk = await walletHandlers.walletSetSpendingLimit([3000, false, true], store);
    expect(lowerOk.ok).toBe(true);
    expect(state.ownLimitYen).toBe(3000n);
  });

  it("blocks minors from coin bundle purchases and paid Tokuly Pass subscriptions BEFORE any RPC call", async () => {
    const state = createMockState(true);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const subBlocked = await walletHandlers.walletManagePass(
      ["subscribe", "pass_monthly", "development", true, 1700000000000],
      store,
    );
    expect(subBlocked.ok).toBe(false);
    expect(subBlocked.error).toContain("未成年保護モード");

    const buyBlocked = await walletHandlers.walletStartPurchase(
      ["pkg_500", "development", true, 1700000000000],
      store,
    );
    expect(buyBlocked.ok).toBe(false);
    expect(buyBlocked.error).toContain("未成年保護モード");

    const confirmBlocked = await walletHandlers.walletConfirmPurchase(["pur_1", "", true], store);
    expect(confirmBlocked.ok).toBe(false);
    expect(confirmBlocked.error).toContain("未成年保護モード");

    expect(state.rpcLog).toEqual([]);
    expect(state.startPurchaseCalls).toEqual([]);
  });

  it("supports adult Tokuly Pass subscribe/cancel/restore and coin bundle purchase/confirm/cancel", async () => {
    const state = createMockState(false);
    state.includePassPackage = true;
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const sub = await walletHandlers.walletManagePass(
      ["subscribe", "pass_monthly", "development", false, 1700000000000],
      store,
    );
    expect(sub.ok).toBe(true);
    expect(sub.active).toBe(true);
    expect(sub.planId).toBe("pass_monthly");
    expect(state.startPurchaseCalls.length).toBe(1);
    expect(state.startPurchaseCalls[0]?.packageId).toBe("pkg_pass_monthly");

    const passStatus = await walletHandlers.walletLoadPass([1, false], store);
    expect(passStatus.active).toBe(true);
    expect(passStatus.packages.some((p) => p.sku.includes("pass"))).toBe(false);

    const cancel = await walletHandlers.walletManagePass(
      ["cancel", "pass_monthly", "", false, 1700000001000],
      store,
    );
    expect(cancel.ok).toBe(true);
    expect(cancel.active).toBe(false);
    expect(cancel.status).toBe("cancelled");

    state.features = { tokuly_pass_yearly: true };
    const restored = await walletHandlers.walletManagePass(
      ["restore", "", "", false, 1700000002000],
      store,
    );
    expect(restored.ok).toBe(true);
    expect(restored.active).toBe(true);
    expect(restored.planId).toBe("pass_yearly");

    // Coin purchase pending -> confirm -> cancel
    state.startPurchaseStatus = PurchaseStatus.PENDING;
    const started = await walletHandlers.walletStartPurchase(
      ["pkg_500", "stripe", false, 1700000003000],
      store,
    );
    expect(started.ok).toBe(true);
    expect(started.status).toBe("pending");
    expect(started.checkoutUrl).toBe("https://pay.example/checkout/1");

    const confirmed = await walletHandlers.walletConfirmPurchase(
      [started.purchaseId, "proof_xyz", false],
      store,
    );
    expect(confirmed.ok).toBe(true);
    expect(confirmed.status).toBe("completed");
    expect(confirmed.coinsAdded).toBe(550);

    const cancelled = await walletHandlers.walletCancelPurchase(["pur_pending_2"], store);
    expect(cancelled.ok).toBe(true);
    expect(cancelled.status).toBe("cancelled");
  });

  it("loads filtered ledger history with pagination and hides counterpartHidden handles", async () => {
    const state = createMockState(false);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const allPage1 = await walletHandlers.walletLoadHistory([1, "all", "", 30], store);
    expect(allPage1.error).toBe("");
    expect(allPage1.entries.length).toBe(3);
    expect(allPage1.hasMore).toBe(true);
    expect(allPage1.nextCursor).toBe("page_2");

    const hiddenGift = allPage1.entries.find((e) => e.id === "ent_gift_out");
    expect(hiddenGift?.counterpartHidden).toBe(true);
    expect(hiddenGift?.counterpartHandle).toBe("");
    expect(hiddenGift?.counterpartName).toBe("ライブ配信チャンネル");

    const earn = await walletHandlers.walletLoadHistory([1, "earn", "", 30], store);
    expect(state.ledgerCalls.at(-1)?.account).toBe(LedgerAccount.EARNINGS);
    expect(earn.entries.map((e) => e.id)).toEqual(["ent_gift_in"]);

    const spend = await walletHandlers.walletLoadHistory([1, "spend", "", 30], store);
    expect(state.ledgerCalls.at(-1)?.account).toBe(LedgerAccount.COINS);
    expect(spend.entries.map((e) => e.id)).toEqual(["ent_gift_out", "ent_spend_stamp"]);

    const gift = await walletHandlers.walletLoadHistory([1, "gift", "", 30], store);
    expect(gift.entries.map((e) => e.id)).toEqual(["ent_gift_in", "ent_gift_out"]);

    const page2 = await walletHandlers.walletLoadHistory([1, "all", "page_2", 30], store);
    expect(page2.hasMore).toBe(false);
    expect(page2.entries[0]?.id).toBe("ent_page2");

    const badCursor = await walletHandlers.walletLoadHistory([1, "all", "bad_cursor", 30], store);
    expect(badCursor.error).toContain("読み込み位置");
  });

  it("blocks minors from payout account configuration and payout requests BEFORE RPC, and handles adult payouts", async () => {
    const minorState = createMockState(true);
    const minorSrv = startMockServer(minorState);
    serversToStop.push(minorSrv);
    const minorStore = makeAuthedStore(`http://127.0.0.1:${minorSrv.port}`);

    const accBlocked = await walletHandlers.walletSavePayoutAccount(
      [PayoutMethod.BANK_TRANSFER, "Test Bank 123", "", true, 1700000000000],
      minorStore,
    );
    expect(accBlocked.ok).toBe(false);
    expect(accBlocked.error).toContain("未成年保護モード");

    const reqBlocked = await walletHandlers.walletRequestPayout(
      [1500, PayoutMethod.BANK_TRANSFER, "Test Bank 123", "", true, 1700000000000],
      minorStore,
    );
    expect(reqBlocked.ok).toBe(false);
    expect(reqBlocked.error).toContain("未成年保護モード");
    expect(minorState.rpcLog).toEqual([]);
    expect(minorState.payoutRequestCalls).toEqual([]);

    // Adult flow
    const state = createMockState(false);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const saveAcc = await walletHandlers.walletSavePayoutAccount(
      [PayoutMethod.PAYPAL, "alice-pay@example.com", "メイン口座", false, 1700000000000],
      store,
    );
    expect(saveAcc.ok).toBe(true);

    const belowMin = await walletHandlers.walletRequestPayout(
      [500, PayoutMethod.PAYPAL, "alice-pay@example.com", "", false, 1700000001000],
      store,
    );
    expect(belowMin.ok).toBe(false);
    expect(belowMin.error).toContain("最低出金コイン数");

    const reqOk = await walletHandlers.walletRequestPayout(
      [1500, PayoutMethod.PAYPAL, "alice-pay@example.com", "お願いします", false, 1700000002000],
      store,
    );
    expect(reqOk.ok).toBe(true);
    expect(reqOk.coins).toBe(1500);
    expect(reqOk.balanceEarnings).toBe(1900);

    const loaded = await walletHandlers.walletLoadPayouts([1, false, "12m", ""], store);
    expect(loaded.account.configured).toBe(true);
    expect(loaded.account.destination).toBe("alice-pay@example.com");
    expect(loaded.summary.hasOpenRequest).toBe(true);
    expect(loaded.summary.byReason.length).toBe(2);

    const cancelled = await walletHandlers.walletCancelPayout([reqOk.payoutId], store);
    expect(cancelled.ok).toBe(true);
    expect(cancelled.balanceEarnings).toBe(3400);
  });

  it("loads sent/received gifts & creator stats and blocks minor gift transfers before RPC", async () => {
    const state = createMockState(false);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const gifts = await walletHandlers.walletLoadGifts([1, false, "received", "", ""], store);
    expect(gifts.error).toBe("");
    expect(gifts.channels.length).toBe(1);
    expect(gifts.selectedChannelId).toBe("ch_alice");
    expect(gifts.receivedGifts.length).toBe(1);
    expect(gifts.sentGifts.length).toBe(1);
    expect(gifts.receivedTotalCoins).toBe(500);
    expect(gifts.receivedTotalNetCoins).toBe(450);
    expect(gifts.earningsGiftNet).toBe(2700);
    expect(gifts.platformFeePercent).toBe(10);

    const minorGiftBlocked = await walletHandlers.walletSendGift(
      ["str_bob_1", 100, "がんばれ！", true, 1700000000000],
      store,
    );
    expect(minorGiftBlocked.ok).toBe(false);
    expect(minorGiftBlocked.error).toContain("未成年保護モード");
    expect(state.sendGiftCalls).toEqual([]);

    const sentOk = await walletHandlers.walletSendGift(
      ["str_bob_1", 200, "応援してます！", false, 1700000001000],
      store,
    );
    expect(sentOk.ok).toBe(true);
    expect(sentOk.coins).toBe(200);
    expect(sentOk.balanceCoins).toBe(1050);
    expect(state.sendGiftCalls[0]?.idempotencyKey).toMatch(/^[A-Za-z0-9_-]{8,64}$/);
  });

  it("clears runtime cache cleanly on runForget()", async () => {
    const state = createMockState(true);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    await walletHandlers.walletLoadHome([1, true], store);
    const before = getWalletRuntimeSnapshotForTests();
    expect(before.minor).toBe(true);
    expect(before.ceilingYen).toBe(5000);
    expect(before.ownerKey).not.toBe("");

    runForget();
    const after = getWalletRuntimeSnapshotForTests();
    expect(after.ownerKey).toBe("");
    expect(after.minor).toBe(false);
    expect(after.ceilingYen).toBe(0);
    expect(after.passActive).toBe(false);
    expect(after.payoutConfigured).toBe(false);
  });

  it("blocks paid actions when AccountService.GetMe marks the account minor even if client flag is false", async () => {
    const state = createMockState(true);
    const srv = startMockServer(state);
    serversToStop.push(srv);
    const store = makeAuthedStore(`http://127.0.0.1:${srv.port}`);

    const home = await walletHandlers.walletLoadHome([1, false], store);
    expect(home.minorBlocked).toBe(true);
    state.rpcLog = [];

    const buyBlocked = await walletHandlers.walletStartPurchase(
      ["pkg_500", "development", false, 1700000000000],
      store,
    );
    expect(buyBlocked.ok).toBe(false);
    expect(buyBlocked.error).toContain("未成年保護モード");
    expect(state.rpcLog).toEqual([]);
  });
});
