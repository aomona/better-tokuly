import type { ComponentProps } from "react";
import { View } from "react-native";

type PickerProps = {
  testID?: string;
  timeZoneName?: string;
  minimumDate?: Date;
  maximumDate?: Date;
  minuteInterval?: number;
  onValueChange?: (...args: [unknown, Date]) => void;
};

export default function DateTimePickerMock(props: PickerProps) {
  const viewProps = {
    testID: props.testID,
    onValueChange: props.onValueChange,
    accessibilityLabel: JSON.stringify({
      timeZoneName: props.timeZoneName,
      minimumDate: props.minimumDate?.toISOString(),
      maximumDate: props.maximumDate?.toISOString(),
      minuteInterval: props.minuteInterval,
    }),
  } as ComponentProps<typeof View>;
  return <View {...viewProps} />;
}

export const DateTimePickerAndroid = {
  open: jest.fn(),
  dismiss: jest.fn().mockResolvedValue(true),
};
