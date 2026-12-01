export type AsyncLifecycleHook = () => Promise<void>;
export type SyncForgetHook = () => void;
export type ForgetUserHook = (serverUrl: string, accountId: string) => Promise<void> | void;

const beforeLeaveHooks = new Map<string, AsyncLifecycleHook>();
const beforeEndHooks = new Map<string, AsyncLifecycleHook>();
const forgetHooks = new Map<string, SyncForgetHook>();
const forgetUserHooks = new Map<string, ForgetUserHook>();

export function registerBeforeLeave(name: string, hook: AsyncLifecycleHook): () => void {
  beforeLeaveHooks.set(name, hook);
  return () => beforeLeaveHooks.delete(name);
}

export function registerBeforeEnd(name: string, hook: AsyncLifecycleHook): () => void {
  beforeEndHooks.set(name, hook);
  return () => beforeEndHooks.delete(name);
}

export function registerForget(name: string, hook: SyncForgetHook): () => void {
  forgetHooks.set(name, hook);
  return () => forgetHooks.delete(name);
}

export function registerForgetUser(name: string, hook: ForgetUserHook): () => void {
  forgetUserHooks.set(name, hook);
  return () => forgetUserHooks.delete(name);
}

/** Runs all beforeLeave hooks with an overall timeout so account switch never hangs. */
export async function runBeforeLeave(timeoutMs = 3000): Promise<void> {
  if (beforeLeaveHooks.size === 0) return;
  const tasks = [...beforeLeaveHooks.values()].map((fn) => fn().catch(() => undefined));
  await Promise.race([
    Promise.all(tasks),
    new Promise<void>((resolve) => {
      setTimeout(resolve, timeoutMs);
    }),
  ]);
}

/** Runs sign-out cleanup hooks sequentially with one retry per hook. */
export async function runBeforeEnd(): Promise<void> {
  for (const hook of beforeEndHooks.values()) {
    try {
      await hook();
    } catch {
      try {
        await hook();
      } catch {
        // Best-effort cleanup during sign-out.
      }
    }
  }
}

/** Clears synchronous in-memory feature state when leaving or switching sessions. */
export function runForget(): void {
  for (const hook of forgetHooks.values()) {
    try {
      hook();
    } catch {
      // Never let one feature crash session teardown.
    }
  }
}

/** Purges persisted per-user state when signing out or removing an account. */
export async function runForgetUser(serverUrl: string, accountId: string): Promise<void> {
  for (const hook of forgetUserHooks.values()) {
    try {
      await hook(serverUrl, accountId);
    } catch {
      // Continue clearing remaining user data.
    }
  }
}

export function resetLifecycleForTests(): void {
  beforeLeaveHooks.clear();
  beforeEndHooks.clear();
  forgetHooks.clear();
  forgetUserHooks.clear();
}
