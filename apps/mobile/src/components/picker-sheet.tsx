import DateTimePicker, { DateTimePickerAndroid } from "@react-native-community/datetimepicker";
import { type ReactNode, useEffect, useRef } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { Sheet } from "./sheet";

/**
 * A date or a time on the platform's own picker, in `zone`: on iOS a sheet
 * around the spinner and a confirm button, on Android the system dialog.
 * `testID` names its parts (`<testID>-date-picker`, `<testID>-picker-confirm`…).
 */
export function PickerSheet({
  visible,
  title,
  value,
  zone,
  mode,
  minimumDate,
  maximumDate,
  confirmLabel,
  testID,
  minuteInterval = 5,
  onSelect,
  onClose,
}: {
  visible: boolean;
  testID: string;
  minuteInterval?: 1 | 5;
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
        testID={testID}
        minuteInterval={minuteInterval}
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
      testID={testID}
      minuteInterval={minuteInterval}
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
  testID,
  minuteInterval,
  value,
  zone,
  mode,
  minimumDate,
  maximumDate,
  onSelect,
  onClose,
}: {
  visible: boolean;
  testID: string;
  minuteInterval: 1 | 5;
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
      minuteInterval,
      ...(mode === "date" ? { minimumDate, maximumDate, testID: `${testID}-date-picker` } : {}),
      onValueChange: (_event, selectedDate) => {
        onSelect(selectedDate);
        onClose();
      },
      onDismiss: onClose,
      onError: onClose,
    });
  }, [
    visible,
    testID,
    minuteInterval,
    value,
    zone,
    mode,
    minimumDate,
    maximumDate,
    onSelect,
    onClose,
  ]);

  useEffect(
    () => () => {
      if (opened.current) void DateTimePickerAndroid.dismiss(mode);
    },
    [mode],
  );

  return null;
}

function IOSPickerSheet({
  testID,
  minuteInterval,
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
  testID: string;
  minuteInterval: 1 | 5;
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
    <PickerFrame
      testID={testID}
      title={title}
      confirmLabel={confirmLabel}
      onConfirm={() => {
        onSelect(value);
        onClose();
      }}
      onClose={onClose}
    >
      <DateTimePicker
        testID={`${testID}-${mode}-picker`}
        mode={mode}
        display="spinner"
        value={value}
        timeZoneName={zone}
        minuteInterval={minuteInterval}
        minimumDate={minimumDate}
        maximumDate={maximumDate}
        onValueChange={(_event, selectedDate) => onSelect(selectedDate)}
        style={{ width: "100%" }}
      />
    </PickerFrame>
  );
}

function PickerFrame({
  testID,
  title,
  confirmLabel,
  onConfirm,
  onClose,
  children,
}: {
  testID: string;
  title: string;
  confirmLabel: string;
  onConfirm(): void;
  onClose(): void;
  children: ReactNode;
}) {
  return (
    <Sheet visible onClose={onClose} testID={`${testID}-picker-sheet`}>
      <View className="gap-3 px-2 pt-1">
        <Text className="text-center font-black text-ink-soft">{title}</Text>
        {children}
        <Pressable
          testID={`${testID}-picker-confirm`}
          accessibilityRole="button"
          onPress={onConfirm}
          className="items-center rounded-2xl bg-brand px-4 py-3"
        >
          <Text className="font-black text-on-brand">{confirmLabel}</Text>
        </Pressable>
      </View>
    </Sheet>
  );
}
