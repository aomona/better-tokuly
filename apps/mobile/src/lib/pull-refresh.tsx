import { useCallback, useRef, useState } from "react";
import { RefreshControl, type RefreshControlProps } from "react-native";

type Refresh = () => Promise<unknown>;

/**
 * The spinner of a pull-to-refresh control. TanStack Query's `isRefetching`
 * also means a background re-read, so the control listens only to refreshes
 * the user started here.
 */
export function usePullRefresh(refresh: Refresh) {
  const [refreshing, setRefreshing] = useState(false);
  const running = useRef(0);
  const onRefresh = useCallback(() => {
    running.current += 1;
    setRefreshing(true);
    void Promise.resolve()
      .then(refresh)
      .catch(() => undefined)
      .finally(() => {
        running.current -= 1;
        if (running.current === 0) setRefreshing(false);
      });
  }, [refresh]);
  return { refreshing, onRefresh };
}

/**
 * A `RefreshControl` that spins only for a pull started by the user. On
 * Android the scroll view hands the control its own view and layout style
 * (`children`, `style`) to wrap: they are passed on.
 */
export function PullRefreshControl({
  refresh,
  ...props
}: { refresh: Refresh } & Omit<RefreshControlProps, "refreshing" | "onRefresh">) {
  const pull = usePullRefresh(refresh);
  return <RefreshControl {...props} refreshing={pull.refreshing} onRefresh={pull.onRefresh} />;
}
