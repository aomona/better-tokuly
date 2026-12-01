import { formatterLocale } from "./language";

const PLURAL = /^(.*?)(_(?:ordinal_)?)((?:zero|one|two|few|many|other))$/;

function leaves(value: unknown, path = ""): [string, string][] {
  if (typeof value === "string") return [[path, value]];
  if (!value || typeof value !== "object") throw new Error(`Expected strings at ${path}`);
  return Object.entries(value).flatMap(([key, child]) =>
    leaves(child, path ? `${path}.${key}` : key),
  );
}

function placeholders(value: string): string[] {
  return [
    ...new Set(
      Array.from(
        value.matchAll(/{{\s*-?\s*([^,}\s]+)[^}]*}}|<\/?(\d+)>/g),
        ([, name, tag]) => name ?? `<${tag}>`,
      ),
    ),
  ].sort();
}

/** Compare a translated namespace against English using the target's CLDR plural forms. */
export function catalogProblems(
  reference: object,
  translation: object,
  language: string,
): string[] {
  const source = new Map(leaves(reference));
  const target = new Map(leaves(translation));
  const expected = new Map<string, string>();
  const intl = formatterLocale(language, Intl.PluralRules);
  const plurals = {
    _: new Intl.PluralRules(intl).resolvedOptions().pluralCategories,
    _ordinal_: new Intl.PluralRules(intl, { type: "ordinal" }).resolvedOptions().pluralCategories,
  };

  for (const [key, value] of source) {
    const match = PLURAL.exec(key);
    if (!match) {
      expected.set(key, value);
      continue;
    }
    const [, base, separator] = match;
    const prefix = `${base}${separator}`;
    const categories = plurals[separator as keyof typeof plurals];
    for (const category of categories) {
      const path = prefix + category;
      expected.set(path, source.get(path) ?? source.get(`${prefix}other`) ?? value);
    }
    // i18next's explicit zero override is separate from CLDR's cardinal zero.
    const zero = source.get(`${prefix}zero`);
    if (separator === "_" && zero !== undefined) {
      expected.set(`${prefix}zero`, zero);
    }
  }

  const problems: string[] = [];
  for (const [key, english] of expected) {
    const local = target.get(key);
    if (local === undefined || (english.trim() && !local.trim())) problems.push(`missing ${key}`);
    else if (JSON.stringify(placeholders(english)) !== JSON.stringify(placeholders(local))) {
      problems.push(`different placeholders in ${key}`);
    }
  }
  for (const key of target.keys()) {
    if (!expected.has(key)) problems.push(`unexpected ${key}`);
  }
  return problems;
}
