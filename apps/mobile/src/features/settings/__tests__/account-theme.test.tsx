import { QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react-native";
import { create, identity } from "@tokuly/api";
import { accentTokens } from "@tokuly/core/theme";
import { colors } from "@tokuly/core/tokens";
import { Text } from "react-native";
import { api } from "#/lib/api";
import { useTheme } from "#/lib/theme";
import { testQueryClient } from "#/testing/query";
import { AccountTheme } from "../account-theme";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));

/** What a component inside reads as its colours. */
function Probe() {
  const { colors } = useTheme();
  return <Text testID="probe">{JSON.stringify(colors)}</Text>;
}

async function themed(
  appearance: Parameters<typeof create<typeof identity.AppearanceSettingsSchema>>[1],
) {
  const settings = create(identity.SettingsSchema, {
    appearance: create(identity.AppearanceSettingsSchema, appearance),
  });
  jest
    .mocked(api)
    .mockReturnValue({ service: () => ({ getSettings: async () => ({ settings }) }) } as never);
  await render(
    <QueryClientProvider client={testQueryClient()}>
      <AccountTheme>
        <Probe />
      </AccountTheme>
    </QueryClientProvider>,
  );
}

/** The colours inside, once the settings have loaded. */
const colorsInside = () =>
  JSON.parse(String(screen.getByTestId("probe").props.children)) as Record<string, string>;

describe("the account's colours on the phone", () => {
  it("recolour the tokens the theme editor changed, and keep only valid ones", async () => {
    await themed({
      accentColor: "#12a36b",
      customColors: {
        light: { bg: "#FFF4E0", ink: "red", sparkle: "#000000" },
        dark: { ink: "#ffe0f0" },
      },
    });
    const accent = accentTokens("#12a36b").light;
    await waitFor(() =>
      expect(colorsInside()).toEqual({
        ...colors.light,
        brand: accent.brand,
        "brand-strong": accent.brandStrong,
        "brand-soft": accent.brandSoft,
        "on-brand": accent.onBrand,
        bg: "#fff4e0",
      }),
    );
  });

  it("are the shipped tokens for an account that changed nothing", async () => {
    await themed({ accentColor: "" });
    await screen.findByTestId("probe");
    expect(colorsInside()).toEqual(colors.light);
  });
});
