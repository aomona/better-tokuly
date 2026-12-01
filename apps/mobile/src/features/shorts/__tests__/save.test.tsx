import { QueryClientProvider } from "@tanstack/react-query";
import { act, renderHook } from "@testing-library/react-native";
import { create, shorts } from "@tokuly/api";
import { shortKeys } from "@tokuly/core/shorts";
import type { ReactNode } from "react";
import { useSessionStore } from "#/features/session/store";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { useSaveShort } from "../data";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));

/** The API object of one account; its `saveShort` answers when the test says so. */
function account(name: string) {
  const saved: string[] = [];
  let answer: (count: bigint) => void = () => {};
  const object = {
    service: () => ({
      saveShort: (request: { shortId: string }) => {
        saved.push(request.shortId);
        return new Promise((resolve) => {
          answer = (saveCount) => resolve({ saveCount });
        });
      },
    }),
  };
  return { name, object, saved, answer: (count: bigint) => answer(count) };
}

function signIn(who: ReturnType<typeof account>) {
  jest.mocked(api).mockReturnValue(who.object as never);
  useSessionStore.setState({
    state: {
      status: "signedIn",
      sessionId: who.name,
      me: { user: { id: who.name, handle: who.name } },
    } as never,
  });
}

const short = create(shorts.ShortSchema, {
  id: "u1",
  shortId: "abc",
  saveCount: 1n,
  viewer: { saved: false },
});

describe("useSaveShort", () => {
  it("saves as the account that tapped, and drops the answer when another one took over", async () => {
    const a = account("session-a");
    const b = account("session-b");
    signIn(a);
    const queryClient = testQueryClient();
    queryClient.setQueryData([...shortKeys.all, "one"], short);
    const wrapper = ({ children }: { children: ReactNode }) => (
      <QueryClientProvider client={queryClient}>{children}</QueryClientProvider>
    );
    const { result } = await renderHook(() => useSaveShort(short), { wrapper });

    let pending: Promise<void> = Promise.resolve();
    await act(async () => {
      pending = result.current();
    });
    expect(a.saved).toEqual(["u1"]);

    await act(async () => signIn(b));
    await act(async () => {
      a.answer(99n);
      await pending;
    });
    expect(b.saved).toEqual([]);
    const cached = queryClient.getQueryData<shorts.Short>([...shortKeys.all, "one"]);
    expect(cached?.saveCount).not.toBe(99n);
  });
});
