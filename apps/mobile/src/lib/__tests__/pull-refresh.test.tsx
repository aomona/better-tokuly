import { act, renderHook, waitFor } from "@testing-library/react-native";
import { usePullRefresh } from "../pull-refresh";

describe("usePullRefresh", () => {
  it("spins only around a refresh started by the user", async () => {
    let finish: (() => void) | undefined;
    const refresh = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finish = resolve;
        }),
    );
    const { result } = await renderHook(() => usePullRefresh(refresh));

    expect(result.current.refreshing).toBe(false);
    await act(async () => result.current.onRefresh());
    expect(result.current.refreshing).toBe(true);
    expect(refresh).toHaveBeenCalledTimes(1);
    await act(async () => finish?.());
    await waitFor(() => expect(result.current.refreshing).toBe(false));
  });

  it("keeps spinning until overlapping pulls finish", async () => {
    const finishes: (() => void)[] = [];
    const refresh = jest.fn(
      () =>
        new Promise<void>((resolve) => {
          finishes.push(resolve);
        }),
    );
    const { result } = await renderHook(() => usePullRefresh(refresh));

    await act(async () => result.current.onRefresh());
    await act(async () => result.current.onRefresh());
    await act(async () => finishes[0]?.());
    expect(result.current.refreshing).toBe(true);
    await act(async () => finishes[1]?.());
    await waitFor(() => expect(result.current.refreshing).toBe(false));
  });
});
