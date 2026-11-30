import type { common } from "@tokuly/api";

/**
 * The URL of `image` (served by this server: the original, or a resized
 * variant) for `pixels` CSS pixels: the smallest variant at least twice as
 * wide, for sharp screens, else the original.
 */
export function imageUrl(image: common.Image | undefined, pixels: number): string | undefined {
  if (!image) return undefined;
  const fitting = image.variants
    .filter((variant) => variant.size >= pixels * 2)
    .sort((a, b) => a.size - b.size)[0];
  return fitting?.url ?? (image.url || undefined);
}
