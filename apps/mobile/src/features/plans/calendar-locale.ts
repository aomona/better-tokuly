import { useTranslation } from "react-i18next";
import { LocaleConfig } from "react-native-calendars";

LocaleConfig.locales.ja = {
  monthNames: Array.from({ length: 12 }, (_, month) => `${month + 1}月`),
  monthNamesShort: Array.from({ length: 12 }, (_, month) => `${month + 1}月`),
  dayNames: ["日曜日", "月曜日", "火曜日", "水曜日", "木曜日", "金曜日", "土曜日"],
  dayNamesShort: ["日", "月", "火", "水", "木", "金", "土"],
  today: "今日",
};
LocaleConfig.locales.en = LocaleConfig.locales[""];

/**
 * `react-native-calendars` in the app's language: its day and month names
 * (a setting of the library's own, for every calendar on screen) and the
 * format of a month's title.
 */
export function useCalendarLocale(): { monthFormat: string } {
  const { i18n } = useTranslation();
  const ja = i18n.language.startsWith("ja");
  LocaleConfig.defaultLocale = ja ? "ja" : "en";
  return { monthFormat: ja ? "yyyy年 M月" : "MMMM yyyy" };
}
