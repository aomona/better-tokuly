import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { combine, timeOf, ymd } from "@tokuly/core/plans";
import { type ReactNode, useEffect, useRef } from "react";
import { Modal, Platform, Pressable, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

/** A sheet around iOS's native picker; Android presents its native dialog instead. */
function PickerSheet({
  visible,
  title,
  value,
  zone,
  mode,
  minimumDate,
  maximumDate,
  confirmLabel,
  onSelect,
  onClose,
}: {
  visible: boolean;
  title: string;
  value: Date;
  zone: string;
  mode: "date" | "time";
  minimumDate?: Date;
  maximumDate?: Date;
  confirmLabel: string;
  onSelect(date: Date): void;
  onClose(): void;
}) {
  if (Platform.OS === "android") {
    return (
      <AndroidPicker
        visible={visible}
        value={value}
        zone={zone}
        mode={mode}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onSelect={onSelect}
        onClose={onClose}
      />
    );
  }

  if (!visible) return null;
  return (
    <IOSPickerSheet
      title={title}
      value={value}
      zone={zone}
      mode={mode}
      minimumDate={minimumDate}
      maximumDate={maximumDate}
      confirmLabel={confirmLabel}
      onSelect={onSelect}
      onClose={onClose}
    />
  );
}

function AndroidPicker({
  visible,
  value,
  zone,
  mode,
  minimumDate,
  maximumDate,
  onSelect,
  onClose,
}: {
  visible: boolean;
  value: Date;
  zone: string;
  mode: "date" | "time";
  minimumDate?: Date;
  maximumDate?: Date;
  onSelect(date: Date): void;
  onClose(): void;
}) {
  const opened = useRef(false);

  useEffect(() => {
    if (!visible) {
      opened.current = false;
      return;
    }
    if (opened.current) return;

    opened.current = true;
    DateTimePickerAndroid.open({
      value,
      mode,
      timeZoneName: zone,
      minuteInterval: 5,
      ...(mode === "date" ? { minimumDate, maximumDate, testID: "plan-date-picker" } : {}),
      onValueChange: (_event, selectedDate) => {
        onSelect(selectedDate);
        onClose();
      },
      onDismiss: onClose,
      onError: onClose,
    });
  }, [visible, value, zone, mode, minimumDate, maximumDate, onSelect, onClose]);

  useEffect(
    () => () => {
      if (opened.current) void DateTimePickerAndroid.dismiss(mode);
    },
    [mode],
  );

  return null;
}

function IOSPickerSheet({
  title,
  value,
  zone,
  mode,
  minimumDate,
  maximumDate,
  confirmLabel,
  onSelect,
  onClose,
}: {
  title: string;
  value: Date;
  zone: string;
  mode: "date" | "time";
  minimumDate?: Date;
  maximumDate?: Date;
  confirmLabel: string;
  onSelect(date: Date): void;
  onClose(): void;
}) {
  return (
    <PickerModal
      title={title}
      confirmLabel={confirmLabel}
      onConfirm={() => {
        onSelect(value);
        onClose();
      }}
      onClose={onClose}
    >
      <DateTimePicker
        testID={mode === "date" ? "plan-date-picker" : "plan-time-picker"}
        mode={mode}
        display="spinner"
        value={value}
        timeZoneName={zone}
        minuteInterval={5}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={(_event, selectedDate) => onSelect(selectedDate)}
        style={{ width: "100%" }}
      />
    </PickerModal>
  );
}

function PickerModal({
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
}: {
  title: string;
  confirmLabel: string;
  onConfirm(): void;
  onClose(): void;
  children: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  return (
    <Modal transparent animationType="slide" onRequestClose={onClose}>
      <Pressable accessibilityRole="none" className="flex-1 bg-black/40" onPress={onClose} />
      <View
        testID="plan-picker-sheet"
        className="gap-3 rounded-t-3xl bg-surface px-4 pt-4"
        style={{ paddingBottom: insets.bottom + 16 }}
      >
        <Text className="text-center font-black text-ink-soft">{title}</Text>
        {children}
        <Pressable
          testID="plan-picker-confirm"
          accessibilityRole="button"
          onPress={onConfirm}
          className="items-center rounded-2xl bg-brand px-4 py-3"
        >
          <Text className="font-black text-on-brand">{confirmLabel}</Text>
        </Pressable>
      </View>
    </Modal>
  );
}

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
