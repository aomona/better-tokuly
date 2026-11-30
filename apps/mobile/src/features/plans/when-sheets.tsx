import { combine, timeOf, ymd } from "@tokuly/core/plans";
import { PickerSheet } from "#/components/picker-sheet";

/** Chooses one day on the plan owner's calendar, bounded by the API's accepted range. */
export function DaySheet({
  visible,
  title,
  value,
  today,
  minDay,
  maxDay,
  zone,
  confirmLabel,
  onChange,
  onClose,
}: {
  visible: boolean;
  title: string;
  value: string;
  today: string;
  minDay: string;
  maxDay: string;
  zone: string;
  confirmLabel: string;
  onChange(day: string): void;
  onClose(): void;
}) {
  const selectedDay = value || today;
  const pickerValue = combine(selectedDay, "12:00", zone) ?? new Date();
  const minimumDate = combine(minDay, "00:00", zone) ?? undefined;
  const maximumDate = combine(maxDay, "23:59", zone) ?? undefined;

  return (
    <PickerSheet
      testID="plan"
      visible={visible}
      title={title}
      value={pickerValue}
      zone={zone}
      mode="date"
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      confirmLabel={confirmLabel}
      onSelect={(date) => onChange(ymd(date, zone))}
      onClose={onClose}
    />
  );
}

/** Chooses a time on the plan owner's calendar in five-minute steps. */
export function TimeSheet({
  visible,
  title,
  date,
  value,
  zone,
  confirmLabel,
  onChange,
  onClose,
}: {
  visible: boolean;
  title: string;
  date: string;
  value: string;
  zone: string;
  confirmLabel: string;
  onChange(time: string): void;
  onClose(): void;
}) {
  const pickerValue = combine(date, value || "18:00", zone) ?? new Date();
  return (
    <PickerSheet
      testID="plan"
      visible={visible}
      title={title}
      value={pickerValue}
      zone={zone}
      mode="time"
      confirmLabel={confirmLabel}
      onSelect={(selectedDate) => onChange(timeOf(selectedDate, zone))}
      onClose={onClose}
    />
  );
}
