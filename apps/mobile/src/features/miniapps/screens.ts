import type { ScreenEntry } from "#/seams/screens";

/** The mini app draws Tokuly's bar itself, with the mini app's name and menu. */
export default [
  { name: "miniapps/[id]", options: () => ({ headerShown: false }) },
] satisfies ScreenEntry[];
