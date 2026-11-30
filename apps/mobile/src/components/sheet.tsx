import BottomSheet from "@expo/ui/community/bottom-sheet";
import { type ReactNode, useRef } from "react";
import { View } from "react-native";

import { useTheme } from "#/lib/theme";

/**
 * A sheet rising from the bottom, drawn by the platform (Jetpack Compose's
 * `ModalBottomSheet`, SwiftUI's sheet) through `@expo/ui`: it can be dragged
 * down, closes on the back button and a tap outside, and fits its content.
 * `onClose` is called when the person closes it, not when `visible` turns
 * false.
 */
export function Sheet({
  visible,
  onClose,
  testID,
  children,
}: {
  visible: boolean;
  onClose(): void;
  testID?: string;
  children: ReactNode;
}) {
  const { colors } = useTheme();
  // The sheet also reports closing when `visible` is taken away.
  const shown = useRef(visible);
  shown.current = visible;
  return (
    <BottomSheet
      index={visible ? 0 : -1}
      enablePanDownToClose
      onClose={() => shown.current && onClose()}
      backgroundStyle={{ backgroundColor: colors.surface }}
    >
      <View testID={testID} className="bg-surface px-2 pb-3">
        {children}
      </View>
    </BottomSheet>
  );
}
