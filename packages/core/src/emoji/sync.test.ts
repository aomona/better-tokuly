import { describe, expect, it } from "vitest";
import { catalogSyncer } from "./sync";

/** A catalogue copy whose syncs the test finishes one by one: each brings it to `server`'s version. */
function copy() {
  let version = 0n;
  let server = 1n;
  const pending: (() => void)[] = [];
  const syncer = catalogSyncer(
    () =>
      new Promise<void>((resolve) => {
        // What this sync will read is what the server has when it reads, at its start.
        const read = server;
        pending.push(() => {
          version = read;
          resolve();
        });
      }),
    () => ({ version, ready: true }),
  );
  return {
    syncer,
    runs: () => pending.length,
    finish: async (run: number) => {
      pending[run]?.();
      await new Promise((resolve) => setTimeout(resolve));
    },
    publish: (next: bigint) => {
      server = next;
    },
    version: () => version,
  };
}

describe("catalogue syncs", () => {
  it("share one sync between callers", async () => {
    const catalogue = copy();
    void catalogue.syncer.sync();
    void catalogue.syncer.sync();
    expect(catalogue.runs()).toBe(1);
    await catalogue.finish(0);
    expect(catalogue.runs()).toBe(1);
  });

  it("syncs again after the topic took effect while a sync that read earlier was running", async () => {
    const catalogue = copy();
    // The sync at start-up reads the catalogue; then a change is published, before the
    // subscription is in place (so it is not announced); then the subscription takes effect.
    const first = catalogue.syncer.sync();
    catalogue.publish(2n);
    const after = catalogue.syncer.syncAfterNow();
    await catalogue.finish(0);
    await first;
    expect(catalogue.runs()).toBe(2);
    await catalogue.finish(1);
    await after;
    expect(catalogue.version()).toBe(2n);
  });

  it("follows up an announcement the running sync falls short of, and skips one it reached", async () => {
    const catalogue = copy();
    void catalogue.syncer.sync();
    void catalogue.syncer.sync(1n);
    await catalogue.finish(0);
    expect(catalogue.runs()).toBe(1);
    catalogue.publish(3n);
    void catalogue.syncer.sync();
    void catalogue.syncer.sync(3n);
    await catalogue.finish(1);
    expect(catalogue.version()).toBe(3n);
    await expect(catalogue.syncer.sync(2n)).resolves.toBeUndefined();
  });
});
