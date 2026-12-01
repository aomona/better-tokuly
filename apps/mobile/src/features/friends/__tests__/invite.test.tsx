import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Code, ConnectError, create, identity, social } from "@tokuly/api";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { InviteScreen } from "../invite-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));

const inviter = { id: "aoi", handle: "aoi", displayName: "あおい" };

/**
 * The friends service as the one account signed in. `switchOnSend` makes
 * another account take over while the request is on its way.
 */
function signedIn({ switchOnSend = false, valid = true } = {}) {
  let switched = false;
  const sent: unknown[] = [];
  const service = {
    resolveInvite: async ({ code }: { code: string }) => {
      if (!valid || code !== "c0de") throw new ConnectError("invite not found", Code.NotFound);
      return create(social.ResolveInviteResponseSchema, {
        inviter,
        relationship: identity.Relationship.NONE,
      });
    },
    sendFriendRequest: async (request: unknown) => {
      sent.push(request);
      if (switchOnSend) switched = true;
      return create(social.SendFriendRequestResponseSchema, {
        relationship: identity.Relationship.REQUEST_SENT,
      });
    },
  };
  jest.mocked(api).mockReturnValue({ service: () => service } as never);
  jest
    .mocked(currentAccount)
    .mockImplementation(
      () => ({ sessionId: "s1", userId: "me", api: { service: () => service } }) as never,
    );
  jest.mocked(isActive).mockImplementation(() => !switched);
  return sent;
}

async function show(code = "c0de") {
  await render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>
        <InviteScreen code={code} />
      </QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.clearAllMocks();
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});

describe("an invite link opened in the app", () => {
  it("shows who invited and sends them a request from the invite", async () => {
    const sent = signedIn();
    await show();
    expect(await screen.findByText("あおいさんからの招待！")).toBeTruthy();
    await fireEvent.press(screen.getByTestId("invite-send"));
    await waitFor(() => expect(Alert.alert).toHaveBeenCalledWith("リクエストを送りました！"));
    expect(sent).toEqual([
      expect.objectContaining({
        target: { case: "userId", value: "aoi" },
        source: social.FriendSource.INVITE_LINK,
      }),
    ]);
  });

  it("says nothing of a request answered after another account took over", async () => {
    const sent = signedIn({ switchOnSend: true });
    await show();
    await fireEvent.press(await screen.findByTestId("invite-send"));
    await waitFor(() => expect(sent).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 50));
    expect(Alert.alert).not.toHaveBeenCalled();
  });

  it("says when the link no longer works", async () => {
    signedIn({ valid: false });
    await show();
    expect(await screen.findByText("この招待リンクは使えないみたい")).toBeTruthy();
  });
});
