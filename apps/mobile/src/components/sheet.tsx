import type { BottomSheetMethods } from "@expo/ui/community/bottom-sheet";
import BottomSheet from "@expo/ui/community/bottom-sheet";
import { forwardRef, type ReactNode, useImperativeHandle, useRef } from "react";
import { useWindowDimensions, View } from "react-native";

import { useTheme } from "#/lib/theme";

/**
 * A sheet rising from the bottom, drawn by the platform (Jetpack Compose's
 * `ModalBottomSheet`, SwiftUI's sheet) through `@expo/ui`: it can be dragged
 * down, closes on the back button and a tap outside, and fits its content up
 * to most of the screen (a `ScrollView` inside scrolls the rest).
 * `onClose` fires after a shown sheet closes from a gesture or `SheetRef.close()`;
 * changing `visible` directly does not call it.
 */
export type SheetRef = Pick<BottomSheetMethods, "close">;

export const Sheet = forwardRef<
  SheetRef,
  {
    visible: boolean;
    onClose(): void;
    onDismiss?(): void;
    testID?: string;
    children: ReactNode;
  }
>(function Sheet({ visible, onClose, onDismiss, testID, children }, ref) {
  const { colors } = useTheme();
  const { height } = useWindowDimensions();
  // The sheet also reports closing when `visible` is taken away.
  const shown = useRef(visible);
  const bottomSheet = useRef<BottomSheetMethods>(null);
  shown.current = visible;

  useImperativeHandle(ref, () => ({
    close: () => bottomSheet.current?.close(),
  }));

  return (
    <BottomSheet
      ref={bottomSheet}
      index={visible ? 0 : -1}
      enablePanDownToClose
      onClose={() => shown.current && onClose()}
      onDismiss={onDismiss}
      backgroundStyle={{ backgroundColor: colors.surface }}
    >
      <View testID={testID} className="bg-surface px-2 pb-3" style={{ maxHeight: height * 0.85 }}>
        {children}
      </View>
    </BottomSheet>
  );
});
