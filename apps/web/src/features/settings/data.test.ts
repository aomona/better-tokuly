import { QueryClient } from "@tanstack/react-query";
import { create, identity } from "@tokuly/api";
import { describe, expect, it, vi } from "vitest";

/** The account server: a save answers when the test says so. */
const saves: ((settings: identity.Settings) => void)[] = [];
vi.mock("#/lib/api", () => ({
  api: () => ({ service: () => ({}) }),
  authClient: () => ({}),
  accountClient: () => ({
    updateSettings: () =>
      new Promise((resolve) =>
        saves.push((settings) =>
          resolve(create(identity.UpdateSettingsResponseSchema, { settings })),
        ),
      ),
  }),
}));
vi.mock("sonner", () => ({ toast: { error: vi.fn() } }));

const { changeSettings, keys } = await import("./data");

const settings = (theme: string) =>
  create(identity.SettingsSchema, { appearance: { theme }, privacy: {} });

const theme = (queryClient: QueryClient) =>
  queryClient.getQueryData<identity.Settings>(keys.settings)?.appearance?.theme;

describe("a settings change", () => {
  it("is not undone by a read that began before it and answers after it", async () => {
    const queryClient = new QueryClient();
    queryClient.setQueryData(keys.settings, settings("light"));
    // A refetch (the tab came back into focus) on its way with the value from before.
    let answerRead: (value: identity.Settings) => void = () => {};
    const read = queryClient
      .fetchQuery({
        queryKey: keys.settings,
        queryFn: () => new Promise<identity.Settings>((resolve) => (answerRead = resolve)),
        staleTime: 0,
      })
      .catch(() => undefined);

    const saved = changeSettings(queryClient, "appearance", { theme: "dark" });
    expect(theme(queryClient)).toBe("dark");
    answerRead(settings("light"));
    await read;
    expect(theme(queryClient)).toBe("dark");

    saves.shift()?.(settings("dark"));
    expect(await saved).toBe(true);
    expect(theme(queryClient)).toBe("dark");
  });
});
