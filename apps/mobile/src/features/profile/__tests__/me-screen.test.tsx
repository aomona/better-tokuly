import { fireEvent, render, screen, within } from "@testing-library/react-native";
import { router } from "expo-router";
import Me from "../../../../app/(app)/(tabs)/me";

jest.mock("expo-router", () => ({ router: { push: jest.fn() } }));
jest.mock("react-i18next", () => ({ useTranslation: () => ({ t: (key: string) => key }) }));
jest.mock("#/features/profile/profile-screen", () => ({
  ProfileScreen: ({ footer }: { footer: React.ReactNode }) => footer,
}));
jest.mock("#/features/session/store", () => ({
  useMe: () => ({ user: { handle: "me" } }),
}));
jest.mock("#/seams/badges", () => ({ useBadges: () => ({ friends: 2 }) }));
jest.mock("#/seams/hub", () => {
  const { Users, Settings } = require("lucide-react-native");
  return {
    HUB_SECTION_ENTRIES: [
      {
        id: "play",
        entries: [
          {
            id: "friends",
            href: "/friends",
            label: () => "ともだち",
            icon: Users,
            tint: "sky",
            badge: "friends",
          },
        ],
      },
      {
        id: "me",
        entries: [
          { id: "settings", href: "/settings", label: () => "設定", icon: Settings, tint: "mint" },
        ],
      },
    ],
  };
});

test("the profile hub shows each entry under its section and opens its destination", async () => {
  await render(<Me />);

  expect(screen.getByText("hub.sections.play")).toBeOnTheScreen();
  expect(screen.getByText("hub.sections.me")).toBeOnTheScreen();
  const friends = screen.getByTestId("me-friends");
  expect(within(friends).getByText("ともだち")).toBeOnTheScreen();
  expect(within(friends).getByText("2")).toBeOnTheScreen();
  expect(within(screen.getByTestId("me-settings")).getByText("設定")).toBeOnTheScreen();

  await fireEvent.press(friends);
  expect(router.push).toHaveBeenLastCalledWith("/friends");
  await fireEvent.press(screen.getByTestId("me-settings"));
  expect(router.push).toHaveBeenLastCalledWith("/settings");
});
