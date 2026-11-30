import { act, fireEvent, render, screen } from "@testing-library/react-native";
import { useState } from "react";

import { ActionSheet, type SheetAction } from "../action-sheet";

const bottomSheet = jest.requireMock("@expo/ui/community/bottom-sheet") as {
  __deferNextDismissal(): void;
  __completeNextDismissal(): void;
  __pendingDismissalCount(): number;
  __resetDismissals(): void;
};

function StatefulActionSheet({ actions, onClose }: { actions: SheetAction[]; onClose(): void }) {
  const [visible, setVisible] = useState(true);
  return (
    <ActionSheet
      visible={visible}
      actions={actions}
      onClose={() => {
        onClose();
        setVisible(false);
      }}
    />
  );
}

describe("ActionSheet", () => {
  beforeEach(() => bottomSheet.__resetDismissals());

  it("waits for the dismissal callback before closing the parent and running the action", async () => {
    const order: string[] = [];
    const onClose = jest.fn(() => order.push("close"));
    const onAction = jest.fn(() => order.push("action"));
    bottomSheet.__deferNextDismissal();

    await render(
      <StatefulActionSheet
        actions={[{ key: "report", label: "Report", onPress: onAction }]}
        onClose={onClose}
      />,
    );

    await fireEvent.press(screen.getByTestId("sheet-report"));
    expect(onClose).not.toHaveBeenCalled();
    expect(onAction).not.toHaveBeenCalled();
    expect(bottomSheet.__pendingDismissalCount()).toBe(1);
    expect(screen.getByTestId("sheet-report")).toBeOnTheScreen();

    await act(async () => bottomSheet.__completeNextDismissal());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(onAction).toHaveBeenCalledTimes(1);
    expect(order).toEqual(["close", "action"]);
    expect(screen.queryByTestId("sheet-report")).toBeNull();
  });

  it("ignores repeated choices while native dismissal is in progress", async () => {
    const onClose = jest.fn();
    const firstAction = jest.fn();
    const secondAction = jest.fn();
    bottomSheet.__deferNextDismissal();

    await render(
      <StatefulActionSheet
        actions={[
          { key: "first", label: "First", onPress: firstAction },
          { key: "second", label: "Second", onPress: secondAction },
        ]}
        onClose={onClose}
      />,
    );

    await fireEvent.press(screen.getByTestId("sheet-first"));
    await fireEvent.press(screen.getByTestId("sheet-second"));
    expect(bottomSheet.__pendingDismissalCount()).toBe(1);
    expect(onClose).not.toHaveBeenCalled();
    expect(firstAction).not.toHaveBeenCalled();
    expect(secondAction).not.toHaveBeenCalled();

    await act(async () => bottomSheet.__completeNextDismissal());
    expect(onClose).toHaveBeenCalledTimes(1);
    expect(firstAction).toHaveBeenCalledTimes(1);
    expect(secondAction).not.toHaveBeenCalled();
  });
});
