import { type CatalogEmoji, searchEmoji } from "@tokuly/core/emoji";
import { IDBFactory } from "fake-indexeddb";
import type { IDBPDatabase } from "idb";
import "fake-indexeddb/auto";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { type ConnectionEvents, createCatalogStore, STORE_TIMEOUT_MS } from "./catalog-store";
import { UNICODE_EMOJI, UNICODE_GROUPS } from "./unicode-data";

function custom(name: string, fields: Partial<CatalogEmoji> = {}): CatalogEmoji {
  return {
    id: `id-${name}`,
    name,
    url: `/${name}.webp`,
    stills: [],
    animated: false,
    category: "",
    aliases: [],
    sensitive: false,
    localOnly: false,
    addedAt: 0,
    ...fields,
  };
}

describe("searchEmoji with the Unicode table", () => {
  const customs = [
    custom("neko", { aliases: ["ねこ", "cat"] }),
    custom("neko_love", { aliases: ["猫"] }),
    custom("inu", { aliases: ["いぬ", "catdog"] }),
  ];

  it("ranks exact matches before prefixes before substrings, custom before Unicode", () => {
    const found = searchEmoji("cat", customs, UNICODE_EMOJI).map((choice) => choice.emoji);
    expect(found.slice(0, 2)).toEqual([":neko:", "🐱"]);
    expect(found).toContain(":inu:");
    expect(found.indexOf(":inu:")).toBeGreaterThan(found.indexOf("🐱"));
  });

  it("finds Unicode emoji in Japanese and English", () => {
    expect(searchEmoji("ねこ", [], UNICODE_EMOJI)[0]?.emoji).toBe("🐱");
    expect(searchEmoji("すし", [], UNICODE_EMOJI)[0]?.emoji).toBe("🍣");
    expect(searchEmoji("thumbsup", [], UNICODE_EMOJI)[0]?.emoji).toBe("👍");
  });
});

describe("the Unicode table", () => {
  it("lists every emoji once, each with words in both languages", () => {
    const seen = new Set<string>();
    for (const entry of UNICODE_EMOJI) {
      expect(seen.has(entry.emoji), entry.emoji).toBe(false);
      seen.add(entry.emoji);
      expect(entry.en.length, entry.emoji).toBeGreaterThan(0);
      expect(entry.ja.length, entry.emoji).toBeGreaterThan(0);
    }
    expect(UNICODE_GROUPS.every((group) => group.emoji.length > 0)).toBe(true);
  });
});

describe("the stored catalogue copy", () => {
  beforeEach(() => vi.stubGlobal("indexedDB", new IDBFactory()));
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  /** A `connect` the test answers by hand (or never), with what the store asked to hear about. */
  function manualConnect() {
    const calls: { events: ConnectionEvents; answer(db: IDBPDatabase): void }[] = [];
    const connect = vi.fn(
      (events: ConnectionEvents) =>
        new Promise<IDBPDatabase>((resolve) => calls.push({ events, answer: resolve })),
    );
    return { connect, calls };
  }

  it("keeps one copy, read back as written", async () => {
    const store = createCatalogStore<string, string>();
    await expect(store.read()).resolves.toBeUndefined();
    await store.write({ version: "7", emojis: ["neko"], categories: [] });
    await store.write({ version: "8", emojis: ["neko", "inu"], categories: [] });
    await expect(createCatalogStore<string, string>().read()).resolves.toEqual({
      version: "8",
      emojis: ["neko", "inu"],
      categories: [],
    });
  });

  it("gives up on an open that never answers, and tries again the next time", async () => {
    vi.useFakeTimers();
    const { connect, calls } = manualConnect();
    const store = createCatalogStore(connect);

    const first = store.read();
    await vi.advanceTimersByTimeAsync(STORE_TIMEOUT_MS + 1);
    await expect(first).resolves.toBeUndefined();

    // A write while the database is silent is dropped instead of hanging.
    const write = store.write({ version: "3", emojis: [], categories: [] });
    await vi.advanceTimersByTimeAsync(STORE_TIMEOUT_MS + 1);
    await expect(write).resolves.toBeUndefined();
    expect(connect).toHaveBeenCalledTimes(2);

    // An open that answers after everyone stopped waiting is closed again.
    const close = vi.fn();
    calls[0]?.answer({ close } as unknown as IDBPDatabase);
    await vi.advanceTimersByTimeAsync(0);
    expect(close).toHaveBeenCalled();
  });

  it("treats a blocked open as no stored copy", async () => {
    const { connect, calls } = manualConnect();
    const reading = createCatalogStore(connect).read();
    calls[0]?.events.blocked();
    await expect(reading).resolves.toBeUndefined();
  });

  it("works without IndexedDB at all", async () => {
    vi.stubGlobal("indexedDB", undefined);
    const store = createCatalogStore();
    await expect(store.read()).resolves.toBeUndefined();
    await expect(
      store.write({ version: "1", emojis: [], categories: [] }),
    ).resolves.toBeUndefined();
  });

  it("lets go of its connection when another tab upgrades the database", async () => {
    const store = createCatalogStore<string, string>();
    await store.write({ version: "8", emojis: ["neko"], categories: [] });
    // Opening version 2 elsewhere finishes only once this store has closed its connection.
    const newer = await withTimeoutForTest(
      new Promise<IDBDatabase>((resolve, reject) => {
        const request = indexedDB.open("tokuly.emoji", 2);
        request.onsuccess = () => resolve(request.result);
        request.onerror = () => reject(request.error);
      }),
    );
    newer.close();
    await expect(store.read()).resolves.toBeUndefined();
  });
});

function withTimeoutForTest<T>(work: Promise<T>): Promise<T> {
  return Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("still blocked")), 1000)),
  ]);
}
