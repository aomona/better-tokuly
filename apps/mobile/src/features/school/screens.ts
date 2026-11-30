import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

export default [
  { name: "school/index", options: () => ({ title: i18n.t("school:title") }) },
  { name: "school/study", options: () => ({ title: i18n.t("school:timer.title") }) },
  { name: "school/friends", options: () => ({ title: i18n.t("school:friends.title") }) },
  { name: "school/friend", options: () => ({ title: i18n.t("school:friends.title") }) },
  { name: "school/timetable", options: () => ({ title: i18n.t("school:timetable.grid") }) },
  {
    name: "school/term",
    options: () => ({ title: i18n.t("mobile:school.termTitle"), presentation: "modal" }),
  },
  {
    name: "school/subject",
    options: () => ({ title: i18n.t("school:subjects.add"), presentation: "modal" }),
  },
  { name: "school/rooms", options: () => ({ title: i18n.t("school:rooms.one") }) },
  { name: "school/room", options: () => ({ title: i18n.t("school:rooms.one") }) },
  {
    name: "school/new-room",
    options: () => ({ title: i18n.t("school:rooms.createTitle"), presentation: "modal" }),
  },
  { name: "school/assignments", options: () => ({ title: i18n.t("school:assignments.title") }) },
  {
    name: "school/new-assignment",
    options: () => ({ title: i18n.t("school:assignments.add"), presentation: "modal" }),
  },
] satisfies ScreenEntry[];
