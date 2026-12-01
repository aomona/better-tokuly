import {
  type InfiniteData,
  type QueryClient,
  useInfiniteQuery,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { type Api, create, identity, social } from "@tokuly/api";
import { Alert } from "react-native";
import { type Account, currentAccount, isActive } from "#/features/session/account";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";

const accountService = (from: Api) => from.service(identity.AccountService);

export const settingsKeys = {
  settings: ["identity", "settings"] as const,
  blocked: ["social", "blocked"] as const,
};

/** Users the caller blocked, most recent first. */
export function useBlockedUsers() {
  return useInfiniteQuery({
    queryKey: settingsKeys.blocked,
    queryFn: ({ pageParam, signal }) =>
      api()
        .service(social.FriendService)
        .listBlockedUsers({ page: { limit: 30, cursor: pageParam } }, { signal }),
    initialPageParam: "",
    getNextPageParam: (last) => last.page?.nextCursor || undefined,
  });
}

/**
 * Lifts a block and drops the row at once; friendship is not restored. The
 * write is the account's that is signed in now: once another took over, its
 * answer (or refusal) is not shown, and that account's cache is not touched
 * (`false`).
 */
export async function unblockUser(query: QueryClient, userId: string): Promise<boolean> {
  const account = currentAccount();
  if (!account) return false;
  try {
    await account.api.service(social.FriendService).unblockUser({ userId });
  } catch (error) {
    if (isActive(account)) throw error;
    return false;
  }
  if (!isActive(account)) return false;
  query.setQueryData<InfiniteData<social.ListBlockedUsersResponse>>(settingsKeys.blocked, (data) =>
    data
      ? {
          ...data,
          pages: data.pages.map((page) => ({
            ...page,
            users: page.users.filter((blocked) => blocked.id !== userId),
          })),
        }
      : data,
  );
  await query.invalidateQueries({ queryKey: ["social"] });
  return true;
}

/** The account's privacy and appearance settings. */
export function useSettings() {
  return useQuery({
    queryKey: settingsKeys.settings,
    queryFn: async () =>
      (await accountService(api()).getSettings({})).settings ?? create(identity.SettingsSchema),
    staleTime: 5 * 60_000,
  });
}

/**
 * Saves run one after another: the server replaces a settings group as a
 * whole, so two overlapping requests could otherwise land in the wrong order
 * and undo each other.
 */
let saving: Promise<void> = Promise.resolve();
let unsaved = 0;

/**
 * Changes fields of the privacy settings. The screen shows the new value at
 * once; if the server refuses it, the screen reads what the server has and
 * says why. The save speaks as the account that made the change, even when
 * it waits behind another one past a switch (`query` is that account's cache);
 * once that account is no longer the active one, its answer is not shown.
 */
export function changePrivacy(query: QueryClient, patch: Partial<identity.PrivacySettings>): void {
  const account = currentAccount();
  const current = query.getQueryData<identity.Settings>(settingsKeys.settings);
  if (!account || !current?.privacy) return;
  const privacy = create(identity.PrivacySettingsSchema, { ...current.privacy, ...patch });
  query.setQueryData<identity.Settings>(settingsKeys.settings, { ...current, privacy });

  unsaved += 1;
  saving = saving.then(async () => {
    try {
      const response = await accountService(account.api).updateSettings({ privacy });
      unsaved -= 1;
      // While later changes are still queued the screen is ahead of this response.
      if (unsaved === 0 && response.settings && isActive(account))
        query.setQueryData(settingsKeys.settings, response.settings);
    } catch (error) {
      unsaved -= 1;
      if (!isActive(account)) return;
      Alert.alert(errorMessage(error, { namespace: "settings" }));
      await query.invalidateQueries({ queryKey: settingsKeys.settings });
    }
  });
}

/** `changePrivacy` bound to the account's query client. */
export function useChangePrivacy() {
  const query = useQueryClient();
  return (patch: Partial<identity.PrivacySettings>) => changePrivacy(query, patch);
}

/**
 * Two-step verification was just turned on or off as `account`: its screens
 * get the fresh `Me`. When that cannot be read (the change went through, the
 * next request did not), the `Me` they have is kept with what is known to
 * have changed, so the screen never offers what was just done once more.
 */
export async function adoptTotp(account: Account, enabled: boolean): Promise<void> {
  const fresh = await accountService(account.api)
    .getMe({})
    .catch(() => null);
  if (!isActive(account)) return;
  const { state } = useSessionStore.getState();
  if (fresh?.me) account.api.session.updateMe(fresh.me);
  else if (state.status === "signedIn")
    account.api.session.updateMe({ ...state.me, totpEnabled: enabled });
}

/**
 * Puts the account the server answered with into the session, while that
 * account is still the active one; `false` once another took over.
 */
export function adoptMe(account: Account, me: identity.Me | undefined): boolean {
  if (!isActive(account)) return false;
  if (me) account.api.session.updateMe(me);
  return true;
}

/** Reads the account again after a change that moved more than the answer carried (`false` once another took over). */
export async function refreshMe(account: Account): Promise<boolean> {
  const fresh = await accountService(account.api)
    .getMe({})
    .catch(() => null);
  return adoptMe(account, fresh?.me);
}
