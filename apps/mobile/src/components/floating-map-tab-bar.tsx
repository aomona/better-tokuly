import type { BottomTabBarProps } from "expo-router/build/layouts/Tabs";
import { useEffect, useState } from "react";
import { Keyboard, Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { useMe } from "#/features/session/store";
import { sticker, useTheme } from "#/lib/theme";

/** The map's destinations, in the web app's floating, icon-only mobile chrome. */
export function FloatingMapTabBar({
  state,
  descriptors,
  emitter,
  navigateToTab,
}: BottomTabBarProps) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const me = useMe();
  const [pressedKey, setPressedKey] = useState<string | null>(null);
  const [keyboardVisible, setKeyboardVisible] = useState(false);

  useEffect(() => {
    const show = Keyboard.addListener("keyboardDidShow", () => setKeyboardVisible(true));
    const hide = Keyboard.addListener("keyboardDidHide", () => setKeyboardVisible(false));
    return () => {
      show.remove();
      hide.remove();
    };
  }, []);

  if (keyboardVisible) return null;

  return (
    <View
      pointerEvents="box-none"
      style={[
        StyleSheet.absoluteFill,
        {
          justifyContent: "flex-end",
          alignItems: "center",
          paddingHorizontal: 12,
          paddingBottom: insets.bottom + 8,
          zIndex: 30,
        },
      ]}
    >
      <View
        accessibilityRole="tablist"
        style={[
          sticker(colors, "sm"),
          {
            width: "100%",
            maxWidth: 320,
            flexDirection: "row",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 1,
            padding: 5,
            borderRadius: 999,
            backgroundColor: `${colors.surface}E8`,
          },
        ]}
      >
        {state.routes.map((route, index) => {
          const { options } = descriptors[route.key]!;
          const focused = state.index === index;
          const color = focused ? colors["on-brand"] : colors["ink-soft"];
          const eventTarget = route.key;
          const badge = options.tabBarBadge;
          const icon =
            route.name === "me" && me?.user ? (
              <Avatar user={me.user} size="sm" outlined />
            ) : (
              options.tabBarIcon?.({ focused, color, size: 24 })
            );
          const label = options.tabBarAccessibilityLabel ?? options.title ?? route.name;

          return (
            <Pressable
              key={route.key}
              accessibilityRole="tab"
              accessibilityLabel={label}
              accessibilityState={{ selected: focused }}
              testID={options.tabBarButtonTestID}
              onPress={() => {
                const event = emitter.emit({
                  type: "tabPress",
                  target: eventTarget,
                  canPreventDefault: true,
                });
                if (!focused && !event.defaultPrevented) navigateToTab(eventTarget);
              }}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: eventTarget })}
              onPressIn={() => setPressedKey(eventTarget)}
              onPressOut={() => setPressedKey(null)}
              style={[
                {
                  flex: 1,
                  maxWidth: 48,
                  minWidth: 38,
                  height: 44,
                  alignItems: "center",
                  justifyContent: "center",
                  borderRadius: 999,
                  backgroundColor: focused ? colors.brand : "transparent",
                  opacity: pressedKey === eventTarget ? 0.75 : 1,
                },
                focused && sticker(colors, "sm"),
              ]}
            >
              {icon}
              {badge !== undefined && badge !== null && (
                <View
                  accessible={false}
                  style={[
                    {
                      position: "absolute",
                      top: -2,
                      right: -3,
                      minWidth: 18,
                      height: 18,
                      paddingHorizontal: 4,
                      alignItems: "center",
                      justifyContent: "center",
                      borderRadius: 9,
                      backgroundColor: colors.danger,
                      borderWidth: 1,
                      borderColor: colors.surface,
                    },
                  ]}
                >
                  <Text
                    style={[
                      { color: "#ffffff", fontSize: 10, fontWeight: "900" },
                      options.tabBarBadgeStyle,
                    ]}
                  >
                    {badge}
                  </Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
