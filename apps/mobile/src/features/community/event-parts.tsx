import { community, toMillis } from "@tokuly/api";
import { DEFAULT_TIME_ZONE } from "@tokuly/core/format";
import { formatterLocale } from "@tokuly/i18n/language";
import { useTranslation } from "react-i18next";
import { Text } from "react-native";
import { useMe } from "#/features/session/store";
import { INK_ON_BRIGHT } from "#/lib/theme";
import { NS } from "./data";

const A = community.AttendanceStatus;

/** "行く" / "キャンセル待ち 2番目" … the viewer's own answer as a chip; nothing when they have not answered. */
export function MyAnswerChip({ event }: { event: community.CalendarEvent }) {
  const { t } = useTranslation(NS);
  const viewer = event.viewer;
  const chip = (fill: string, label: string) => (
    <Text
      className={`overflow-hidden rounded-full px-2 py-0.5 text-[11px] font-black ${fill}`}
      style={{ color: INK_ON_BRIGHT }}
    >
      {label}
    </Text>
  );
  switch (viewer?.status) {
    case A.GOING:
      return chip("bg-lime", t("event.status.going"));
    case A.WAITLISTED:
      return chip("bg-sun", t("event.status.waitlisted", { position: viewer.waitlistPosition }));
    case A.INTERESTED:
      return chip("bg-sky", t("event.status.interested"));
    default:
      return null;
  }
}

/** When an event is, on the account's clock: "12月1日(月) 18:00 – 20:00". */
export function useEventTime(): (event: community.CalendarEvent) => string {
  const { i18n } = useTranslation(NS);
  const zone = useMe()?.timeZone || DEFAULT_TIME_ZONE;
  const format = (ms: number, options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(formatterLocale(i18n.language, Intl.DateTimeFormat), {
      ...options,
      timeZone: zone,
    }).format(new Date(ms));
  return (event) => {
    const start = event.startsAt ? toMillis(event.startsAt) : 0;
    const end = event.endsAt ? toMillis(event.endsAt) : 0;
    const day = { month: "short", day: "numeric", weekday: "short" } as const;
    const time = { hour: "2-digit", minute: "2-digit" } as const;
    const from = format(start, { ...day, ...time });
    if (!end) return from;
    const sameDay = format(start, day) === format(end, day);
    return `${from} – ${format(end, sameDay ? time : { ...day, ...time })}`;
  };
}
