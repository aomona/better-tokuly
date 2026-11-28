import type { InfiniteData } from "@tanstack/query-core";

/*
 * Taking someone's rows out of cached lists. Each helper hands back what it
 * was given when nothing in it is theirs, so an update that changes nothing
 * does not write the cache.
 */

/** `items` without those `theirs` picks. */
export function without<T>(items: T[], theirs: (item: T) => boolean): T[] {
  return items.some(theirs) ? items.filter((item) => !theirs(item)) : items;
}

/** `items` without the rows of `userId`, by `user` (what most lists of people name them by). */
export function withoutUser<T extends { user?: { id: string } }>(items: T[], userId: string): T[] {
  return without(items, (item) => item.user?.id === userId);
}

/** Changes the list `field` of every page of an infinite query; a page without it stays as it is. */
export function changePages<P extends Partial<Record<K, unknown[]>>, K extends keyof P>(
  data: InfiniteData<P>,
  field: K,
  change: (items: NonNullable<P[K]>) => NonNullable<P[K]>,
): InfiniteData<P> {
  let changed = false;
  const pages = data.pages.map((page) => {
    const items = page[field];
    if (!items) return page;
    const next = change(items);
    if (next === items) return page;
    changed = true;
    return { ...page, [field]: next };
  });
  return changed ? { ...data, pages } : data;
}
