import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

export default [
  { name: "plans/index", options: () => ({ title: i18n.t("plans:plan.title") }) },
  {
    name: "plans/new",
    options: () => ({ title: i18n.t("plans:plan.newTitle"), presentation: "modal" }),
  },
  { name: "plans/[id]/index", options: () => ({ title: "" }) },
  { name: "plans/[id]/checklist", options: () => ({ title: i18n.t("plans:checklist.title") }) },
  { name: "plans/[id]/split", options: () => ({ title: i18n.t("plans:split.title") }) },
  { name: "plans/[id]/comments", options: () => ({ title: i18n.t("mobile:plans.commentsTitle") }) },
  { name: "plans/polls/[id]", options: () => ({ title: i18n.t("plans:poll.title") }) },
  { name: "plans/countdowns/[id]", options: () => ({ title: i18n.t("plans:countdown.title") }) },
  { name: "plans/anniversaries/[id]", options: () => ({ title: i18n.t("plans:anniv.title") }) },
  { name: "plans/calendar", options: () => ({ title: i18n.t("plans:calendar.title") }) },
  {
    name: "plans/polls/new",
    options: () => ({ title: i18n.t("plans:poll.newTitle"), presentation: "modal" }),
  },
  {
    name: "plans/[id]/edit",
    options: () => ({ title: i18n.t("plans:plan.editTitle"), presentation: "modal" }),
  },
] satisfies ScreenEntry[];
