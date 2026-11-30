import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

export default [
  { name: "ask/index", options: () => ({ title: i18n.t("ask:title") }) },
  { name: "ask/inbox", options: () => ({ title: i18n.t("ask:inbox.title") }) },
  { name: "ask/flames", options: () => ({ title: i18n.t("ask:flames.title") }) },
  { name: "ask/prompts", options: () => ({ title: i18n.t("ask:prompts.title") }) },
  { name: "ask/p/[id]", options: () => ({ title: i18n.t("ask:prompts.title") }) },
  {
    name: "ask/new-prompt",
    options: () => ({ title: i18n.t("ask:prompts.form.title"), presentation: "modal" }),
  },
  { name: "ask/polls", options: () => ({ title: i18n.t("ask:polls.title") }) },
  { name: "ask/sent", options: () => ({ title: i18n.t("ask:sent.title") }) },
  { name: "ask/u/[handle]", options: () => ({ title: i18n.t("ask:title") }) },
  { name: "ask/q/[id]", options: () => ({ title: i18n.t("ask:question.title") }) },
  {
    name: "ask/answer/[id]",
    options: () => ({ title: i18n.t("ask:answer.title"), presentation: "modal" }),
  },
] satisfies ScreenEntry[];
