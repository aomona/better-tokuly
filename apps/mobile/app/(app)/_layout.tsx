import { Redirect, Stack, usePathname } from "expo-router";
import { useEffect } from "react";
import { useTranslation } from "react-i18next";
import { ModalSheetHost } from "#/components/sheet";
import { routeFor, usePendingLink } from "#/features/session/routing";
import { useSessionStore } from "#/features/session/store";
import { AccountTheme } from "#/features/settings/account-theme";
import { BirthdateGate } from "#/features/settings/birthdate-gate";
import { TooYoungGate } from "#/features/settings/too-young-gate";
import { useTheme } from "#/lib/theme";
import { BackgroundFeatures } from "#/seams/background";
import { BadgeSourceRunner } from "#/seams/badges";
import { SCREENS } from "#/seams/screens";

/**
 * Signed in: the tabs, the screens pushed over them, and what runs on every one of them.
 * All three come from the features (`#/seams`): nothing is listed here. An
 * account without a birthdate is asked for it first (`BirthdateGate`); one under 13
 * sees nothing of the app, background work included (`TooYoungGate`). Everything
 * here wears the account's colours (`AccountTheme`). A screen presented as a modal draws
 * its own sheets (`ModalSheetHost`).
 */
export const unstable_settings = { initialRouteName: "(tabs)" };

/** Someone signed out who opened a link in here signs in first; the link waits for them. */
export default function AppLayout() {
  const status = useSessionStore((s) => s.state.status);
  const path = usePathname();
  const to = routeFor(status, "app");
  useEffect(() => {
    if (to) usePendingLink.getState().remember(path);
  }, [to, path]);
  if (to) return <Redirect href={to} />;
  return (
    <AccountTheme>
      <SignedIn />
    </AccountTheme>
  );
}

function SignedIn() {
  // The titles are read below in the language of this render. Opted out of the React Compiler:
  // `screen.options()` has no input it could see change, so it would keep the first language's titles.
  "use no memo";
  useTranslation();
  const { colors } = useTheme();
  return (
    <TooYoungGate>
      <BackgroundFeatures />
      <BadgeSourceRunner />
      <BirthdateGate>
        <Stack
          screenOptions={{
            headerTintColor: colors.ink,
            headerStyle: { backgroundColor: colors.bg },
            headerShadowVisible: false,
            headerTitleStyle: { fontWeight: "900" },
            contentStyle: { backgroundColor: colors.bg },
          }}
          screenLayout={({ options, children }) =>
            options.presentation && options.presentation !== "card" ? (
              <ModalSheetHost>{children}</ModalSheetHost>
            ) : (
              children
            )
          }
        >
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          {SCREENS.map((screen) => (
            <Stack.Screen key={screen.name} name={screen.name} options={screen.options()} />
          ))}
        </Stack>
      </BirthdateGate>
    </TooYoungGate>
  );
}
