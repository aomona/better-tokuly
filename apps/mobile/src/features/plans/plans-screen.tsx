import { plans } from "@tokuly/api";
import { router } from "expo-router";
import { CalendarDays, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Page, Row, Section, Spinner } from "#/components/page";
import { Tabs } from "#/components/tabs";
import { webScreenHref } from "#/features/web/handoff";
import { useTheme } from "#/lib/theme";
import { CountdownList } from "./countdowns/countdown-list";
import { usePlanList, usePlanZone, usePolls } from "./data";
import { FreeStrip } from "./free";
import { PlanCard } from "./plan-card";
import { PollList } from "./polls/poll-list";

type Tab = "plans" | "polls" | "moments";
type Filter = "upcoming" | "invited" | "past";
const FILTERS: Record<Filter, plans.PlanListFilter> = {
  upcoming: plans.PlanListFilter.UPCOMING,
  invited: plans.PlanListFilter.INVITED,
  past: plans.PlanListFilter.PAST,
};
const EMPTY_EMOJI: Record<Filter, string> = { upcoming: "🎈", invited: "💌", past: "📼" };

/** The rest of "あそぶ", on the web for now. */
const WEB_TOOLS = [
  { key: "calendar", label: "calendar.title", path: "/plans/calendar", Icon: CalendarDays },
] as const;

/**
 * "あそぶ": who is free right now, then the viewer's plans or their date
 * polls (with how many wait for an answer), and the rest on the web.
 */
export function PlansScreen() {
  const { t } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const [tab, setTab] = useState<Tab>("plans");
  const { polls } = usePolls();
  const waiting = polls?.filter(
    (poll) => poll.status === plans.PollStatus.OPEN && !poll.answeredByMe,
  ).length;

  return (
    <Page testID="plans-screen">
      <FreeStrip />
      <Tabs<Tab>
        testID="plans-tab"
        value={tab}
        onChange={setTab}
        items={[
          { value: "plans", label: t("plans:tabs.plans") },
          { value: "polls", label: t("plans:tabs.polls"), badge: waiting },
          { value: "moments", label: t("plans:tabs.moments") },
        ]}
      />
      {tab === "plans" ? <PlanList /> : tab === "polls" ? <PollList /> : <CountdownList />}
      <Section title={t("mobile:plans.onWeb")}>
        {WEB_TOOLS.map(({ key, label, path, Icon }) => (
          <Row
            key={key}
            testID={`plans-web-${key}`}
            icon={<Icon size={20} color={colors.ink} />}
            label={t(`plans:${label}`)}
            onPress={() => router.push(webScreenHref(path) as never)}
          />
        ))}
      </Section>
    </Page>
  );
}

/**
 * The viewer's plans — what is coming (their own and the ones friends asked
 * them to), invitations waiting for an answer, what is over — and the way
 * to a new one.
 */
function PlanList() {
  const { t } = useTranslation(["plans", "mobile"]);
  const { colors } = useTheme();
  const zone = usePlanZone();
  const [filter, setFilter] = useState<Filter>("upcoming");
  const invited = usePlanList(plans.PlanListFilter.INVITED);
  const list = usePlanList(FILTERS[filter]);

  return (
    <View className="gap-4">
      <Button
        testID="plans-new"
        icon={<Plus size={18} color={colors["on-brand"]} />}
        onPress={() => router.push("/plans/new")}
      >
        {t("plans:plan.new")}
      </Button>
      <Tabs<Filter>
        testID="plans-filter"
        value={filter}
        onChange={setFilter}
        items={[
          { value: "upcoming", label: t("plans:plan.filter.upcoming") },
          {
            value: "invited",
            label: t("plans:plan.filter.invited"),
            badge: invited.plans?.length,
          },
          { value: "past", label: t("plans:plan.filter.past") },
        ]}
      />
      {list.paging.isPending ? (
        <Spinner />
      ) : list.plans?.length ? (
        <View className="gap-3">
          {list.plans.map((plan) => (
            <PlanCard key={plan.id} plan={plan} zone={zone} />
          ))}
          {list.paging.hasNextPage && (
            <Button
              variant="secondary"
              block
              loading={list.paging.isFetchingNextPage}
              onPress={() => void list.paging.fetchNextPage()}
            >
              {t("mobile:plans.more")}
            </Button>
          )}
        </View>
      ) : (
        <EmptyState
          emoji={EMPTY_EMOJI[filter]}
          title={t(`plans:plan.empty.${filter}`)}
          body={t(`plans:plan.emptyBody.${filter}`)}
        />
      )}
    </View>
  );
}
