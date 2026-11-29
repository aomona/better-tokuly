import * as v from "valibot";

/**
 * Reading back what an app wrote down itself (browser or device storage, a
 * file) or a person handed it (an imported file): JSON text checked against
 * a valibot schema. Such text may be from an older or newer app, edited by
 * hand or cut short, so nothing here throws: what does not fit is
 * `undefined`, and the caller falls back to its default.
 */
export function parseJson<const Schema extends v.GenericSchema>(
  schema: Schema,
  text: string | null | undefined,
): v.InferOutput<Schema> | undefined {
  if (!text) return undefined;
  let value: unknown;
  try {
    value = JSON.parse(text);
  } catch {
    return undefined;
  }
  const read = v.safeParse(schema, value);
  return read.success ? read.output : undefined;
}

/**
 * An entry of a key-value storage read back through `schema`. `storage`
 * hands the storage over (`() => window.localStorage`), so that reaching
 * for it can fail too: `undefined` when the entry is missing, does not fit,
 * or the storage cannot be read (private mode, a server render).
 */
export function readStorage<const Schema extends v.GenericSchema>(
  storage: () => { getItem(key: string): string | null } | null | undefined,
  key: string,
  schema: Schema,
): v.InferOutput<Schema> | undefined {
  let text: string | null | undefined;
  try {
    text = storage?.()?.getItem(key);
  } catch {
    return undefined;
  }
  return parseJson(schema, text);
}

/** A list whose entries that do not fit `item` are left out, instead of the whole list. */
export function listOf<const Item extends v.GenericSchema>(item: Item) {
  return v.pipe(
    v.array(v.unknown()),
    v.transform((entries) =>
      entries.flatMap((entry): v.InferOutput<Item>[] => {
        const read = v.safeParse(item, entry);
        return read.success ? [read.output] : [];
      }),
    ),
  );
}

/** A string-keyed record whose values that do not fit `value` are left out. */
export function recordOf<const Value extends v.GenericSchema>(value: Value) {
  return v.pipe(
    v.custom<Record<string, unknown>>(
      (entries) => typeof entries === "object" && entries !== null && !Array.isArray(entries),
    ),
    // `fromEntries` defines each key as its own, a `__proto__` one included.
    v.transform(
      (entries) =>
        Object.fromEntries(
          Object.entries(entries).flatMap(([key, entry]) => {
            const read = v.safeParse(value, entry);
            return read.success ? [[key, read.output]] : [];
          }),
        ) as Record<string, v.InferOutput<Value>>,
    ),
  );
}
