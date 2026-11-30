import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { MutedUsersScreen } from "../muted-users-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));

const user = (id: string) => ({ id, handle: id, displayName: id.toUpperCase(), deleted: false });

function signIn(sessionId: string) {
  useSessionStore.setState({ state: { status: "signedIn", sessionId, me: {} } } as never);
}

function service(onUnmute = () => {}) {
  const calls: { method: string; request: unknown }[] = [];
  let users = [
    { user: user("aoi"), mutedAt: { seconds: 1n, nanos: 0 } },
    { user: user("ren"), mutedAt: { seconds: 2n, nanos: 0 } },
  ];
  const object = {
    service: () => ({
      listMutedUsers: async () => ({ users, page: {} }),
      unmuteUser: async (request: { userId: string }) => {
        calls.push({ method: "unmuteUser", request });
        onUnmute();
        users = users.filter((entry) => entry.user?.id !== request.userId);
        return {};
      },
    }),
  };
  jest.mocked(api).mockReturnValue(object as never);
  signIn("session-a");
  return calls;
}

describe("muted users settings", () => {
  it("lists muted users and lets their notifications through again", async () => {
    const calls = service();
    await render(
      <QueryClientProvider client={testQueryClient()}>
        <MutedUsersScreen />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("AOI")).toBeOnTheScreen();
    expect(screen.getByText("REN")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("unmute-aoi"));

    await waitFor(() =>
      expect(calls).toEqual([{ method: "unmuteUser", request: { userId: "aoi" } }]),
    );
    await waitFor(() => expect(screen.queryByText("AOI")).toBeNull());
    expect(screen.getByText("REN")).toBeOnTheScreen();
  });

  it("says nothing under the next account when it took over during the unmute", async () => {
    const calls = service(() => signIn("session-b"));
    const alert = jest.spyOn(Alert, "alert").mockClear();
    await render(
      <QueryClientProvider client={testQueryClient()}>
        <MutedUsersScreen />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("AOI")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("unmute-aoi"));

    await waitFor(() => expect(calls).toHaveLength(1));
    await waitFor(() => expect(screen.getByTestId("unmute-aoi")).toBeEnabled());
    expect(alert).not.toHaveBeenCalled();
  });
});
