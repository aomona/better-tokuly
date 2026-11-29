import { type IDBPDatabase, openDB } from "idb";

/**
 * Where the catalogue copy rests between visits: one record in IndexedDB
 * (through `idb`).
 *
 * IndexedDB can fail in more ways than "not available": an `open` may never
 * answer (a database held by a tab running older code, a profile on a slow
 * or broken disk) or be blocked. The catalogue must not wait on any of that,
 * so every operation here gives up after a moment: a read then finds
 * nothing (the catalogue is fetched whole) and a write is dropped.
 */

/** The catalogue as it is stored: plain data, the version as a decimal string (older browsers cannot store BigInt). */
export interface StoredCatalog<Emoji = unknown, Category = unknown> {
  version: string;
  emojis: Emoji[];
  categories: Category[];
}

export interface CatalogStore<Emoji, Category> {
  /** The stored copy, or `undefined` when there is none or the database does not answer in time. */
  read(): Promise<StoredCatalog<Emoji, Category> | undefined>;
  /** Replaces the stored copy. Never rejects. */
  write(record: StoredCatalog<Emoji, Category>): Promise<void>;
}

const DB_NAME = "tokuly.emoji";
const STORE = "catalog";
const RECORD = "approved";
/** How long the database gets to open, and a read or write to finish. */
export const STORE_TIMEOUT_MS = 1500;

function withTimeout<T>(work: Promise<T>, ms: number): Promise<T> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const late = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("the emoji database did not answer")), ms);
  });
  return Promise.race([work, late]).finally(() => clearTimeout(timer));
}

/** What the database says while a connection is open (`openDB`'s callbacks). */
export interface ConnectionEvents {
  /** Another connection holds an older version open. */
  blocked(): void;
  /** Another tab (newer code) wants to change the database. */
  blocking(): void;
  /** The browser closed the connection. */
  terminated(): void;
}

/** Opens the catalogue's database in the browser's IndexedDB. */
function openCatalog(events: ConnectionEvents): Promise<IDBPDatabase> {
  if (typeof indexedDB === "undefined") return Promise.reject(new Error("no IndexedDB"));
  return openDB(DB_NAME, 1, {
    upgrade: (db) => void db.createObjectStore(STORE),
    blocked: events.blocked,
    blocking: events.blocking,
    terminated: events.terminated,
  });
}

/**
 * A store on the browser's IndexedDB (tests hand in their own `connect`).
 * One connection serves every read and write; it is closed when another tab
 * wants to upgrade the database, and opened again on next use.
 */
export function createCatalogStore<Emoji, Category>(
  connect: (events: ConnectionEvents) => Promise<IDBPDatabase> = openCatalog,
  timeoutMs = STORE_TIMEOUT_MS,
): CatalogStore<Emoji, Category> {
  let connection: Promise<IDBPDatabase> | null = null;

  const open = (): Promise<IDBPDatabase> => {
    if (connection) return connection;
    let abandoned = false;
    const forget = () => {
      if (connection === attempt) connection = null;
    };
    const opening = new Promise<IDBPDatabase>((resolve, reject) => {
      connect({
        // Waiting for the other connection could take the whole visit.
        blocked: () => reject(new Error("the emoji database is blocked")),
        // Get out of the newer code's way.
        blocking: () => {
          void attempt.then((db) => db.close());
          forget();
        },
        terminated: forget,
      }).then((db) => {
        // Too late: nobody waits for this connection any more.
        if (abandoned) db.close();
        else resolve(db);
      }, reject);
    });
    const attempt = withTimeout(opening, timeoutMs);
    connection = attempt;
    // A failed or silent open is not remembered: the next use tries again.
    attempt.catch(() => {
      abandoned = true;
      forget();
    });
    return attempt;
  };

  return {
    async read() {
      try {
        const db = await open();
        return (await withTimeout(db.get(STORE, RECORD), timeoutMs)) as
          | StoredCatalog<Emoji, Category>
          | undefined;
      } catch {
        // Private mode, a blocked, broken or silent database: the catalogue is simply fetched again.
        return undefined;
      }
    },
    async write(record) {
      try {
        const db = await open();
        await withTimeout(db.put(STORE, record, RECORD), timeoutMs);
      } catch {
        // Nothing to keep it in: this visit works from memory.
      }
    },
  };
}
