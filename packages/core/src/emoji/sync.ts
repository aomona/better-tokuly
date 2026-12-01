/**
 * One sync of an app's catalogue copy at a time, and none lost. `run` brings
 * the copy up to date (it asks for the changes since the version it holds,
 * so one more run costs little); `held` says which version the copy has.
 */
export function catalogSyncer(
  run: () => Promise<void>,
  held: () => { version: bigint; ready: boolean },
) {
  let syncing: Promise<void> | null = null;
  /** A version announced while a sync was running: sync once more when it finishes, unless it got there. */
  let announced = 0n;
  /** Asked for a sync that starts after now while one was running: that one may have read too early. */
  let again = false;

  const start = (): Promise<void> => {
    const running = run()
      .catch(() => {})
      .finally(() => {
        syncing = null;
        if (again || announced > held().version) {
          again = false;
          announced = 0n;
          void start();
        }
      });
    syncing = running;
    return running;
  };

  return {
    /**
     * Brings the copy up to date; calls made while one runs share it.
     * `version` is the one an announcement named: a copy that has it is left
     * alone, and a sync running is followed by another if it ends short of it.
     */
    sync(version?: bigint): Promise<void> {
      const copy = held();
      if (version !== undefined && copy.ready && version <= copy.version) return Promise.resolve();
      if (syncing) {
        if (version !== undefined && version > announced) announced = version;
        return syncing;
      }
      return start();
    },

    /**
     * A sync whose read starts from now (`docs/domains/realtime.md#client-contract`, rule 1:
     * the catalogue topic's `onSubscribed`). A sync already running does not
     * count, its read may predate the subscription: another one follows it.
     */
    syncAfterNow(): Promise<void> {
      if (!syncing) return start();
      again = true;
      return syncing.then(() => syncing ?? undefined);
    },
  };
}
