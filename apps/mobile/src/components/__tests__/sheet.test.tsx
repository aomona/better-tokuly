import { act, fireEvent, render, screen, within } from "@testing-library/react-native";
import { useState } from "react";
import { Keyboard, Text, TextInput, View } from "react-native";
import { ModalSheetHost, Sheet, SheetHost } from "../sheet";

// The real portal: what this checks is how its host keeps each sheet apart.
jest.unmock("@rn-primitives/portal");

function Typed() {
  const [value, setValue] = useState("");
  return <TextInput testID="typed" value={value} onChangeText={setValue} />;
}

/** A list: a row with a closed sheet, then a row whose sheet is open and being typed in. */
function List({ firstRow }: { firstRow: boolean }) {
  return (
    <View>
      {firstRow && (
        <Sheet visible={false} onClose={() => {}}>
          <Text>closed</Text>
        </Sheet>
      )}
      <Sheet visible onClose={() => {}}>
        <Typed />
      </Sheet>
    </View>
  );
}

describe("Sheet", () => {
  it("keeps what an open sheet holds when a row before it goes", async () => {
    const app = (firstRow: boolean) => (
      <>
        <List firstRow={firstRow} />
        <SheetHost />
      </>
    );
    const { rerender } = await render(app(true));
    await fireEvent.changeText(screen.getByTestId("typed"), "favorites");
    // The first row leaves the list (scrolled out of its window, or the data changed).
    await rerender(app(false));
    expect(screen.getByTestId("typed").props.value).toBe("favorites");
  });

  it("is nothing until it opens, and goes once it has closed (#1006)", async () => {
    // A timeline: every row holds a sheet. Closed, they cost the host nothing.
    const listeners = jest.spyOn(Keyboard, "addListener");
    const app = (open: boolean) => (
      <>
        {Array.from({ length: 50 }, (_, n) => (
          <Sheet key={n} visible={open && n === 7} onClose={() => {}}>
            <Text>{`renote ${n}`}</Text>
          </Sheet>
        ))}
        <SheetHost />
      </>
    );
    const { rerender } = await render(app(false));
    expect(listeners).not.toHaveBeenCalled();
    expect(screen.queryByText(/renote/)).toBeNull();

    await rerender(app(true));
    expect(screen.getByText("renote 7")).toBeOnTheScreen();
    expect(screen.queryByText("renote 8")).toBeNull();

    await act(async () => rerender(app(false)));
    expect(screen.queryByText(/renote/)).toBeNull();
    listeners.mockRestore();
  });

  it("opened in a modal screen, is drawn in that screen, not over the app (#1191)", async () => {
    await render(
      <>
        <View testID="modal">
          <ModalSheetHost>
            <Sheet visible onClose={() => {}}>
              <Text>stamps</Text>
            </Sheet>
          </ModalSheetHost>
        </View>
        <View testID="root">
          <SheetHost />
        </View>
      </>,
    );
    expect(within(screen.getByTestId("modal")).getByText("stamps")).toBeOnTheScreen();
    expect(within(screen.getByTestId("root")).queryByText("stamps")).toBeNull();
  });
});
