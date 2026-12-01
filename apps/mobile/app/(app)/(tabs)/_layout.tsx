import { Tabs } from "expo-router";
import { BottomTabBar } from "expo-router/build/layouts/Tabs";
import { useTranslation } from "react-i18next";
import { FloatingMapTabBar } from "#/components/floating-map-tab-bar";
import { useTheme } from "#/lib/theme";
import { tabLogListeners } from "#/lib/touch-log";
import { useBadges } from "#/seams/badges";
import { TABS } from "#/seams/tabs";

/** The primary destinations, one tap away: the features' tabs (`#/seams/tabs`). */
export const unstable_settings = { initialRouteName: "map" };

const badgeText = (count = 0) => (count > 0 ? (count > 99 ? "99+" : count) : undefined);

export default function TabsLayout() {
  // The titles are read below in the language of this render.
  useTranslation();
  const { colors } = useTheme();
  const badges = useBadges();
  return (
    <Tabs
      tabBar={(props) =>
        props.state.routes[props.state.index]?.name === "map" ? (
          <FloatingMapTabBar {...props} />
        ) : (
          <BottomTabBar {...props} />
        )
      }
      screenListeners={tabLogListeners}
      screenOptions={{
        tabBarActiveTintColor: colors.brand,
        tabBarInactiveTintColor: colors["ink-faint"],
        tabBarStyle: { backgroundColor: colors.surface, borderTopColor: colors.line },
        tabBarLabelStyle: { fontWeight: "800" },
        headerStyle: { backgroundColor: colors.bg },
        headerTintColor: colors.ink,
        headerShadowVisible: false,
        headerTitleStyle: { fontWeight: "900" },
        sceneStyle: { backgroundColor: colors.bg },
      }}
    >
      {TABS.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title(),
            headerShown: !tab.noHeader,
            tabBarButtonTestID: `tab-${tab.name}`,
            tabBarBadge: tab.badge ? badgeText(badges[tab.badge]) : undefined,
            tabBarIcon: ({ color, size }) => <tab.icon color={color} size={size} />,
            ...(tab.name === "map"
              ? {
                  tabBarStyle: {
                    position: "absolute" as const,
                    backgroundColor: "transparent",
                    borderTopWidth: 0,
                    elevation: 0,
                  },
                }
              : {}),
          }}
        />
      ))}
    </Tabs>
  );
}
