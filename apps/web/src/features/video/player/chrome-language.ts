import { addTranslation, setLanguage } from "media-chrome/dist/utils/i18n.js";
import i18n from "#/lib/i18n";

/**
 * media-chrome's controls speak the app's language, with the player's own
 * words (`video` namespace): the labels its buttons and ranges read out.
 * Set before the controls connect; each language is registered once.
 */
const registered = new Set<string>();

export function speakAppLanguage(language: string): void {
  if (!registered.has(language)) {
    const t = i18n.getFixedT(language, "video");
    const both = (words: string, label: string) => ({
      [words]: label,
      [words.charAt(0).toUpperCase() + words.slice(1)]: label,
    });
    addTranslation(language, {
      ...both("play", t("player.play")),
      ...both("pause", t("player.pause")),
      ...both("mute", t("player.mute")),
      ...both("unmute", t("player.unmute")),
      ...both("enter fullscreen mode", t("player.fullscreenOn")),
      ...both("exit fullscreen mode", t("player.fullscreenOff")),
      ...both("enter picture in picture mode", t("player.pip")),
      ...both("exit picture in picture mode", t("player.pip")),
      seek: t("player.seek"),
      volume: t("player.volume"),
      "video player": t("player.label"),
      "playback time": t("player.seek"),
      "{currentTime} of {totalTime}": t("player.timeOf", {
        current: "{currentTime}",
        total: "{totalTime}",
        interpolation: { escapeValue: false },
      }),
      "video not loaded, unknown time.": t("player.timeUnknown"),
    });
    registered.add(language);
  }
  setLanguage(language);
}
