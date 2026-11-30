import type { ReactNode } from "react";
import { useRef } from "react";
import { Pressable, Text } from "react-native";

import { Sheet, type SheetRef } from "./sheet";

export interface SheetAction {
  key: string;
  label: string;
  onPress(): void;
  destructive?: boolean;
}

/**
 * A list of choices in a [`Sheet`] (Android's alerts hold three buttons at
 * most). A choice closes it; `children` go above the choices (a row of
 * reactions).
 */
export function ActionSheet({
  visible,
  title,
  actions,
  onClose,
  children,
}: {
  visible: boolean;
  title?: string;
  actions: SheetAction[];
  onClose(): void;
  children?: ReactNode;
}) {
  const sheet = useRef<SheetRef>(null);
  const pendingAction = useRef<(() => void) | null>(null);

  return (
    <Sheet
      ref={sheet}
      visible={visible}
      onClose={() => {
        // Keep the parent mounted until the dismissal callback can run the
        // selected action after the native transition finishes.
        if (pendingAction.current === null) onClose();
      }}
      onDismiss={() => {
        const action = pendingAction.current;
        if (action === null) return;

        pendingAction.current = null;
        onClose();
        action();
      }}
      testID="action-sheet"
    >
      {title && (
        <Text numberOfLines={1} className="px-4 pb-2 text-center font-black text-ink-soft">
          {title}
        </Text>
      )}
      {children}
      {actions.map((action) => (
        <Pressable
          key={action.key}
          testID={`sheet-${action.key}`}
          accessibilityRole="button"
          onPress={() => {
            if (pendingAction.current !== null) return;

            pendingAction.current = action.onPress;
            sheet.current?.close();
          }}
          className="rounded-2xl px-4 py-3.5 active:bg-surface-2"
        >
          <Text
            className={`text-base font-black ${action.destructive ? "text-danger" : "text-ink"}`}
          >
            {action.label}
          </Text>
        </Pressable>
      ))}
    </Sheet>
  );
}
