import { router } from "expo-router";
import { Plus } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { webScreenHref } from "#/features/web/handoff";
import { useTheme } from "#/lib/theme";
import { usePlanZone, usePolls } from "../data";
import { PollCard } from "./poll-card";

/** The viewer's date polls, open ones first, and the way to a new one (on the web for now). */
export function PollList() {
  const { t } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const { polls, paging } = usePolls();
  return (
    <View testID="poll-list" className="gap-3">
      <Button
        testID="polls-new"
        variant="secondary"
        icon={<Plus size={18} color={colors.ink} />}
        onPress={() => router.push(webScreenHref("/plans/polls/new") as never)}
      >
        {t("mobile:plans.newPollOnWeb")}
      </Button>
      {paging.isPending ? (
        <Spinner />
      ) : polls?.length ? (
        <>
          {polls.map((poll) => (
            <PollCard key={poll.id} poll={poll} zone={zone} />
          ))}
          {paging.hasNextPage && (
            <Button
              variant="secondary"
              block
              loading={paging.isFetchingNextPage}
              onPress={() => void paging.fetchNextPage()}
            >
              {t("mobile:plans.more")}
            </Button>
          )}
        </>
      ) : (
        <EmptyState emoji="🗳️" title={t("plans:poll.empty")} body={t("plans:poll.emptyBody")} />
      )}
    </View>
  );
}
