import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Code, ConnectError, community, create } from "@tokuly/api";
import { router } from "expo-router";
import type { ReactNode } from "react";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { CreateCommunityScreen } from "../create-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("expo-router", () => ({
  router: { push: jest.fn(), back: jest.fn(), replace: jest.fn() },
}));

/** One account's community service; `refuse` refuses the creation with that reason. */
function communitiesOf(refuse?: string) {
  const sent: unknown[] = [];
  const client = {
    service: () => ({
      listMyCommunities: async () => ({ communities: [], maxOwned: 10, ownedCount: 0 }),
      createCommunity: async (request: unknown) => {
        sent.push(request);
        if (refuse) throw new ConnectError("", Code.AlreadyExists, { "x-tokuly-error": refuse });
        return {
          community: create(community.CommunitySchema, {
            id: "c1",
            handle: "class2b",
            name: "2年B組",
          }),
        };
      },
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s", userId: "me", api: client as never });
  jest.mocked(isActive).mockReturnValue(true);
  return sent;
}

function show(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

afterEach(() => jest.clearAllMocks());

describe("creating a community", () => {
  it("sends the draft and opens the community", async () => {
    const sent = communitiesOf();
    await show(<CreateCommunityScreen />);
    await fireEvent.changeText(screen.getByTestId("community-name"), "2年B組");
    await fireEvent.changeText(screen.getByTestId("community-handle"), "Class2B");
    await fireEvent.press(screen.getByTestId("community-category-school"));
    await fireEvent.changeText(screen.getByTestId("community-school"), "さくら高校");
    await fireEvent.changeText(screen.getByTestId("community-tags"), "#文化祭 #体育祭");
    await fireEvent.press(screen.getByTestId("community-create-submit"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      name: "2年B組",
      handle: "class2b",
      category: community.CommunityCategory.SCHOOL,
      schoolName: "さくら高校",
      visibility: community.CommunityVisibility.PUBLIC,
      tags: ["文化祭", "体育祭"],
      iconAssetId: "",
    });
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith("/g/class2b"));
  });

  it("is not sent without a name, and says when the handle is taken", async () => {
    const sent = communitiesOf("HANDLE_TAKEN");
    await show(<CreateCommunityScreen />);
    await fireEvent.changeText(screen.getByTestId("community-handle"), "taken");
    expect(screen.getByTestId("community-create-submit").props.accessibilityState?.disabled).toBe(
      true,
    );
    await fireEvent.changeText(screen.getByTestId("community-name"), "テニス部");
    await fireEvent.press(screen.getByTestId("community-create-submit"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(await screen.findByText(/使われて/)).toBeTruthy();
  });
});
