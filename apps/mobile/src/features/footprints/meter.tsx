import { View } from "react-native";

/** A progress bar, 0..1: towards the next level, or how far an import is read. */
export function Meter({ value, label }: { value: number; label: string }) {
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityLabel={label}
      accessibilityValue={{ min: 0, max: 100, now: Math.round(value * 100) }}
      className="h-3 overflow-hidden rounded-full bg-surface-3"
    >
      <View
        className="h-full rounded-full bg-lime"
        style={{ width: `${Math.max(2, Math.min(100, value * 100))}%` }}
      />
    </View>
  );
}
