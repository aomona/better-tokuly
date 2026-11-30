import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Alert } from "react-native";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { BlockedUsersScreen } from "../blocked-users-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));

const blocked = (id: string) => ({ id, handle: id, displayName: id.toUpperCase(), deleted: false });

function signIn(sessionId: string) {
  useSessionStore.setState({ state: { status: "signedIn", sessionId, me: {} } } as never);
}

function service(onUnblock = () => {}) {
  const calls: { method: string; request: unknown }[] = [];
  let users = [blocked("aoi"), blocked("ren")];
  const object = {
    service: () => ({
      listBlockedUsers: async () => ({ users, page: {} }),
      unblockUser: async (request: { userId: string }) => {
        calls.push({ method: "unblockUser", request });
        onUnblock();
        users = users.filter((user) => user.id !== request.userId);
        return {};
      },
    }),
  };
  jest.mocked(api).mockReturnValue(object as never);
  signIn("session-a");
  return calls;
}

describe("blocked users settings", () => {
  it("lists blocked users and unblocks one after asking", async () => {
    const calls = service();
    const alert = jest.spyOn(Alert, "alert").mockClear();
    await render(
      <QueryClientProvider client={testQueryClient()}>
        <BlockedUsersScreen />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("AOI")).toBeOnTheScreen();
    expect(screen.getByText("REN")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("unblock-aoi"));
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    buttons.find((button) => button.text === "ブロックを解除")?.onPress?.();

    await waitFor(() =>
      expect(calls).toEqual([{ method: "unblockUser", request: { userId: "aoi" } }]),
    );
    await waitFor(() => expect(screen.queryByText("AOI")).toBeNull());
    expect(screen.getByText("REN")).toBeOnTheScreen();
  });

  it("leaves the list alone when another account took over during the unblock", async () => {
    // The answer arrives under the next account: its list is not this one's.
    const calls = service(() => signIn("session-b"));
    const alert = jest.spyOn(Alert, "alert").mockClear();
    await render(
      <QueryClientProvider client={testQueryClient()}>
        <BlockedUsersScreen />
      </QueryClientProvider>,
    );

    expect(await screen.findByText("AOI")).toBeOnTheScreen();
    fireEvent.press(screen.getByTestId("unblock-aoi"));
    const buttons = alert.mock.calls[0]?.[2] ?? [];
    buttons.find((button) => button.text === "ブロックを解除")?.onPress?.();

    await waitFor(() => expect(calls).toHaveLength(1));
    expect(screen.getByText("AOI")).toBeOnTheScreen();
    expect(alert).toHaveBeenCalledTimes(1);
  });
});
