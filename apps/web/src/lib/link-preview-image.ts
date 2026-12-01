import { linkPreviewImage as fromInstance } from "@tokuly/core/media";

/**
 * The address to load a link preview's picture from, or `undefined` when there
 * is none to show: only through this instance, never from the linked site
 * (`@tokuly/core/media`). The web app's instance is its own origin.
 */
export function linkPreviewImage(url: string | undefined): string | undefined {
  return fromInstance(url, window.location.origin);
}
