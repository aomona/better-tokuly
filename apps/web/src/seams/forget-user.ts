import type { QueryClient } from "@tanstack/react-query";

/**
 * Forgetting a person: what a feature does when a friendship ends — the
 * viewer unfriends or blocks someone, or the other side does (or deletes
 * their account) — so that nothing of theirs stays on screen from the cache.
 *
 * A feature that keeps content of other people in its queries
 * default-exports a function from `src/features/<area>/forget-user.ts`:
 *
 *   export default ((queryClient, userId) => {
 *     queryClient.removeQueries({ queryKey: notesKeys.userTimelines(userId) });
 *   }) satisfies ForgetUser;
 *
 * The unfriend action calls `forgetUser(queryClient, userId)`, which runs
 * every one of them, and so does the `friendRemovedUserId` push
 * (`features/friends/frames.ts`): a feature never listens for it itself.
 */
export type ForgetUser = (queryClient: QueryClient, userId: string) => void;

/**
 * What only a block hides (their community posts, comments, search hits,
 * them among likers and in rooms) is forgotten from
 * `src/features/<area>/forget-blocked-user.ts`, the same way. The viewer's
 * own block runs it (`forgetBlockedUser`): the block action in the tab that
 * blocked, and the `blockedUserId` push in their other tabs and devices,
 * which only the blocker receives. `friendRemovedUserId` never does: to the
 * person blocked, a block must look like an unfriend.
 */
export type ForgetBlockedUser = ForgetUser;

const modules = import.meta.glob<{ default: ForgetUser }>("../features/*/forget-user.ts", {
  eager: true,
});

const FORGETTERS = Object.values(modules).map((module) => module.default);

const blockModules = import.meta.glob<{ default: ForgetBlockedUser }>(
  "../features/*/forget-blocked-user.ts",
  { eager: true },
);

const BLOCK_FORGETTERS = Object.values(blockModules).map((module) => module.default);

/** Takes everything of `userId` out of what this browser has loaded. */
export function forgetUser(queryClient: QueryClient, userId: string): void {
  if (!userId) return;
  for (const forget of FORGETTERS) forget(queryClient, userId);
}

/** After the viewer blocked `userId`: what an unfriend forgets, and what only a block hides. */
export function forgetBlockedUser(queryClient: QueryClient, userId: string): void {
  if (!userId) return;
  forgetUser(queryClient, userId);
  for (const forget of BLOCK_FORGETTERS) forget(queryClient, userId);
}
