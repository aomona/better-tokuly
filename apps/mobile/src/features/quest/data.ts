import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type common, quest, wallet } from "@tokuly/api";
import { localized, questQueries } from "@tokuly/core/quest";
import { walletQueries } from "@tokuly/core/wallet";
import { useTranslation } from "react-i18next";
import { asAccount } from "#/features/session/as-account";
import { api } from "#/lib/api";

export { asAccount };

/**
 * Quests in the query cache. The keys, query options, rules and cache edits
 * are `@tokuly/core/quest`; this file wires them to the phone's API client
 * (`api()` when called: whoever is signed in now).
 */
export const questClient = () => api().service(quest.QuestService);
export const missionClient = () => api().service(quest.MissionService);
export const badgeClient = () => api().service(quest.BadgeService);
export const leaderboardClient = () => api().service(quest.LeaderboardService);
const walletClient = () => api().service(wallet.WalletService);

/**
 * The caller's coins: the wallet's own balance in the cache
 * (`walletKeys.balance`), so a bonus claimed in the wallet or a push shows
 * here too. Read again after every claim.
 */
export function useCoins() {
  const queryClient = useQueryClient();
  return useQuery({
    ...walletQueries.balance(walletClient, queryClient),
    select: (balance) => balance.coins,
  });
}

export const useProgress = () => useQuery(questQueries.progress(questClient));
export const useMissions = () => useQuery(questQueries.missions(missionClient));
export const useBadgeCatalog = () => useQuery(questQueries.catalog(badgeClient));
export const useBadge = (key: string) => useQuery(questQueries.badge(badgeClient, key));
/** A player's badges, showcase and title (`""` = the caller). */
export const useUserBadges = (userId: string) =>
  useQuery(questQueries.userBadges(badgeClient, userId));

/** `localized` bound to the language the app is shown in. */
export function useLocalized(): (text: common.LocalizedText | undefined) => string {
  const { i18n } = useTranslation();
  return (text) => localized(text, i18n.language);
}
