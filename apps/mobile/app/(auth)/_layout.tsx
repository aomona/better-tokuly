import { Redirect, Stack, useSegments } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { routeFor, SIGNED_OUT_HOME, usePendingLink } from "#/features/session/routing";
import { useSessionStore } from "#/features/session/store";
import { SERVER_URL } from "#/lib/config";
import { useTheme } from "#/lib/theme";

export const unstable_settings = { initialRouteName: SIGNED_OUT_HOME.slice(1) };

/**
 * Signed out: welcome, sign-in, sign-up, and the server they are on. Someone
 * signed in goes on to the app (or the link they opened); with no server
 * chosen yet, every way in starts by choosing one.
 */
export default function AuthLayout() {
  const status = useSessionStore((s) => s.state.status);
  const link = usePendingLink((s) => s.link);
  const segments = useSegments();
  const to = routeFor(status, "auth", link);
  useEffect(() => {
    if (to) usePendingLink.getState().clear();
  }, [to]);
  if (to) return <Redirect href={to} />;
  if (!SERVER_URL && segments.at(-1) !== "server") return <Redirect href="/server" />;
  return <AuthStack />;
}

function AuthStack() {
  const { t } = useTranslation("mobile");
  const { colors } = useTheme();
  return (
    <Stack
      screenOptions={{
        headerTintColor: colors.ink,
        headerStyle: { backgroundColor: colors.bg },
        headerShadowVisible: false,
        headerTitle: "",
        contentStyle: { backgroundColor: colors.bg },
      }}
    >
      <Stack.Screen name="welcome" options={{ headerShown: false }} />
      {/* First launch: the first screen, with nothing to go back to. */}
      <Stack.Screen name="server" options={{ headerShown: Boolean(SERVER_URL) }} />
      <Stack.Screen name="sign-in" options={{ headerBackTitle: t("welcome.signIn") }} />
      <Stack.Screen name="sign-up" />
    </Stack>
  );
}
