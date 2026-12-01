import i18n from "#/lib/i18n";
import type { ScreenEntry } from "#/seams/screens";

const playerOptions = () => ({
  title: "",
  headerTransparent: true,
  headerTintColor: "#ffffff",
  contentStyle: { backgroundColor: "#000000" },
});

export default [
  { name: "shorts/watch", options: playerOptions },
  { name: "shorts/shared/[id]", options: playerOptions },
  { name: "shorts/tag/[tag]", options: () => ({ title: "" }) },
  { name: "shorts/sound/[id]", options: () => ({ title: i18n.t("shorts:sound.pageTitle") }) },
  {
    name: "shorts/new",
    options: () => ({ title: i18n.t("shorts:create.title"), presentation: "modal" }),
  },
  { name: "shorts/mine", options: () => ({ title: i18n.t("shorts:studio.title") }) },
  { name: "shorts/saved", options: () => ({ title: i18n.t("shorts:saved.title") }) },
] satisfies ScreenEntry[];
