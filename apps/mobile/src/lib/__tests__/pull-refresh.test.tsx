import { act, render, renderHook, screen, waitFor } from "@testing-library/react-native";
import { Text, View } from "react-native";
import { PullRefreshControl, usePullRefresh } from "../pull-refresh";

// The control as Android renders it: a native view around the scroll view (AndroidSwipeRefreshLayout).
jest.mock("react-native/Libraries/Components/RefreshControl/RefreshControl", () => {
  const { View } = require("react-native");
  return {
    __esModule: true,
    default: (props: object) => require("react").createElement(View, props),
  };
});

describe("PullRefreshControl", () => {
  // Android's ScrollView hands its native view to the control as its child, with the layout
  // style (ScrollView.js): dropped, the screen stays empty below its header.
  it("passes on the scroll view it wraps on Android, with its style", async () => {
    await render(
      <PullRefreshControl refresh={async () => {}} style={{ flex: 1 }} testID="control">
        <View>
          <Text>the list</Text>
        </View>
      </PullRefreshControl>,
    );
    expect(screen.getByText("the list")).toBeTruthy();
    expect(screen.getByTestId("control")).toHaveStyle({ flex: 1 });
  });
});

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
