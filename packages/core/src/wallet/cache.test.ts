import { QueryClient } from "@tanstack/query-core";
import { create, wallet } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { applyWalletEvent, rememberBalance, rememberPurchase } from "./cache";
import { walletKeys } from "./keys";
import { walletQueries } from "./queries";

const balance = (coins: bigint, revision: bigint) =>
  create(wallet.BalanceSchema, { coins, earnings: 0n, revision });

const ledgerPage = (...ids: string[]) =>
  create(wallet.ListLedgerEntriesResponseSchema, {
    entries: ids.map((id) => create(wallet.LedgerEntrySchema, { id, coinsDelta: -1n })),
  });

describe("rememberBalance", () => {
  it("keeps the snapshot with the highest revision, whatever order they arrive in", () => {
    const queryClient = new QueryClient();
    rememberBalance(queryClient, balance(50n, 7n));
    rememberBalance(queryClient, balance(80n, 5n));
    expect(queryClient.getQueryData<wallet.Balance>(walletKeys.balance)?.coins).toBe(50n);
    rememberBalance(queryClient, balance(20n, 8n));
    expect(queryClient.getQueryData<wallet.Balance>(walletKeys.balance)?.coins).toBe(20n);
  });
});

describe("walletQueries.balance", () => {
  it("lets a snapshot pushed while the request was on its way win over its older answer", async () => {
    const queryClient = new QueryClient();
    const client = () =>
      ({
        getBalance: async () => {
          rememberBalance(queryClient, balance(30n, 9n));
          return create(wallet.GetBalanceResponseSchema, { balance: balance(100n, 4n) });
        },
      }) as never;
    await queryClient.fetchQuery(walletQueries.balance(client, queryClient));
    expect(queryClient.getQueryData<wallet.Balance>(walletKeys.balance)?.coins).toBe(30n);
  });
});

describe("applyWalletEvent", () => {
  it("puts a pushed movement on top of the loaded history once, with its balance", () => {
    const queryClient = new QueryClient();
    const key = walletKeys.ledger(wallet.LedgerAccount.UNSPECIFIED);
    queryClient.setQueryData(key, { pages: [ledgerPage("old")], pageParams: [""] });
    const event = create(wallet.WalletEventSchema, {
      event: {
        case: "balanceChanged",
        value: {
          balance: balance(9n, 3n),
          entry: create(wallet.LedgerEntrySchema, { id: "new", coinsDelta: -1n }),
        },
      },
    });

    applyWalletEvent(queryClient, event);
    applyWalletEvent(queryClient, event);

    const pages = queryClient.getQueryData<{ pages: wallet.ListLedgerEntriesResponse[] }>(key);
    expect(pages?.pages[0]?.entries.map((entry) => entry.id)).toEqual(["new", "old"]);
    expect(queryClient.getQueryData<wallet.Balance>(walletKeys.balance)?.coins).toBe(9n);
  });
});

describe("lists read while a movement or a status was pushed", () => {
  it("keeps a pushed movement on top when an older page of the history lands", async () => {
    const queryClient = new QueryClient();
    let answer: (page: wallet.ListLedgerEntriesResponse) => void = () => {};
    const client = () =>
      ({ listLedgerEntries: () => new Promise((resolve) => (answer = resolve)) }) as never;
    const query = walletQueries.ledger(client, wallet.LedgerAccount.UNSPECIFIED, 20);
    const loading = queryClient.fetchInfiniteQuery(query);
    applyWalletEvent(
      queryClient,
      create(wallet.WalletEventSchema, {
        event: {
          case: "balanceChanged",
          value: { entry: create(wallet.LedgerEntrySchema, { id: "new", coinsDelta: 5n }) },
        },
      }),
    );
    answer(ledgerPage("old"));
    await loading;
    const pages = queryClient.getQueryData<{ pages: wallet.ListLedgerEntriesResponse[] }>(
      query.queryKey,
    );
    expect(pages?.pages[0]?.entries.map((entry) => entry.id)).toEqual(["new", "old"]);
  });

  it("does not take a completed purchase back to pending, from an older page or an older push", async () => {
    const queryClient = new QueryClient();
    const purchase = (status: wallet.PurchaseStatus) =>
      create(wallet.PurchaseSchema, { id: "p1", status });
    let answer: (page: wallet.ListPurchasesResponse) => void = () => {};
    const client = () =>
      ({ listPurchases: () => new Promise((resolve) => (answer = resolve)) }) as never;
    const query = walletQueries.purchases(client, 20);
    const pending = create(wallet.ListPurchasesResponseSchema, {
      purchases: [purchase(wallet.PurchaseStatus.PENDING)],
    });
    // The list shows it pending and is being read again when the payment goes through.
    queryClient.setQueryData(query.queryKey, { pages: [pending], pageParams: [""] });
    const loading = queryClient.fetchInfiniteQuery({ ...query, staleTime: 0 });
    rememberPurchase(queryClient, purchase(wallet.PurchaseStatus.COMPLETED));
    answer(pending);
    await loading;
    const status = () =>
      queryClient.getQueryData<{ pages: wallet.ListPurchasesResponse[] }>(query.queryKey)?.pages[0]
        ?.purchases[0]?.status;
    expect(status()).toBe(wallet.PurchaseStatus.COMPLETED);
    // The pending state, answered by a request that started before the payment, arrives last.
    rememberPurchase(queryClient, purchase(wallet.PurchaseStatus.PENDING));
    expect(status()).toBe(wallet.PurchaseStatus.COMPLETED);
    expect(queryClient.getQueryData<wallet.Purchase>(walletKeys.purchase("p1"))?.status).toBe(
      wallet.PurchaseStatus.COMPLETED,
    );
  });
});

describe("a purchase closed unpaid, then paid after all", () => {
  const { PurchaseStatus } = wallet;
  const purchase = (status: wallet.PurchaseStatus) =>
    create(wallet.PurchaseSchema, { id: "p1", status });
  const status = (queryClient: QueryClient) =>
    queryClient.getQueryData<wallet.Purchase>(walletKeys.purchase("p1"))?.status;

  it.each([PurchaseStatus.EXPIRED, PurchaseStatus.FAILED, PurchaseStatus.CANCELLED])(
    "stays completed when the older %s arrives last",
    (closed) => {
      const queryClient = new QueryClient();
      rememberPurchase(queryClient, purchase(PurchaseStatus.PENDING));
      rememberPurchase(queryClient, purchase(closed));
      // The money was taken at the last moment: asked again, the purchase completes.
      rememberPurchase(queryClient, purchase(PurchaseStatus.COMPLETED));
      expect(status(queryClient)).toBe(PurchaseStatus.COMPLETED);
      // The state from before, answered by a request that started earlier, arrives last.
      rememberPurchase(queryClient, purchase(closed));
      expect(status(queryClient)).toBe(PurchaseStatus.COMPLETED);
    },
  );

  it("is completed on its own page when a read made before the payment lands", async () => {
    const queryClient = new QueryClient();
    let answer: (response: wallet.GetPurchaseResponse) => void = () => {};
    const client = () =>
      ({ getPurchase: () => new Promise((resolve) => (answer = resolve)) }) as never;
    queryClient.setQueryData(walletKeys.purchase("p1"), purchase(PurchaseStatus.PENDING));
    const loading = queryClient.fetchQuery({
      ...walletQueries.purchase(client, "p1"),
      staleTime: 0,
    });
    rememberPurchase(queryClient, purchase(PurchaseStatus.COMPLETED));
    answer(
      create(wallet.GetPurchaseResponseSchema, { purchase: purchase(PurchaseStatus.PENDING) }),
    );
    await loading;
    expect(status(queryClient)).toBe(PurchaseStatus.COMPLETED);
  });
});
