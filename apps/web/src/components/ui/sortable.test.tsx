// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { Sortable } from "./sortable";

vi.mock("#/lib/use-translation", () => ({
  useTranslation: () => ({
    t: (key: string, values?: Record<string, unknown>) =>
      values ? `${key} ${JSON.stringify(values)}` : key,
  }),
}));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

let root: Root;
let host: HTMLDivElement;

beforeEach(() => {
  host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
});

afterEach(() => {
  act(() => root.unmount());
  host.remove();
});

function List({ onReorder }: { onReorder(items: string[]): void }) {
  return (
    <Sortable items={["a", "b", "c"]} getKey={(item) => item} onReorder={onReorder}>
      {(item, { grip }) => (
        <button type="button" {...grip} data-item={item}>
          {item}
        </button>
      )}
    </Sortable>
  );
}

const press = (item: string, key: string) =>
  act(() => {
    host
      .querySelector(`[data-item="${item}"]`)
      ?.dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true }));
  });

describe("Sortable", () => {
  it("moves the focused item one place with an arrow key, and says where to screen readers", () => {
    const onReorder = vi.fn();
    act(() => root.render(<List onReorder={onReorder} />));
    press("a", "ArrowDown");
    expect(onReorder).toHaveBeenLastCalledWith(["b", "a", "c"]);
    const live = [...document.querySelectorAll('[role="status"]')].map(
      (region) => region.textContent,
    );
    expect(live).toContain('reorder.moved {"position":2}');
  });

  it("does nothing past either end", () => {
    const onReorder = vi.fn();
    act(() => root.render(<List onReorder={onReorder} />));
    press("a", "ArrowUp");
    press("c", "ArrowRight");
    expect(onReorder).not.toHaveBeenCalled();
    const live = [...document.querySelectorAll('[role="status"]')].map(
      (region) => region.textContent,
    );
    expect(live.some((text) => text?.includes("reorder.moved"))).toBe(false);
  });
});

/** A list that takes its new order, beside another control. */
function Reorderable() {
  const [items, setItems] = useState(["a", "b", "c"]);
  return (
    <>
      <Sortable items={items} getKey={(item) => item} onReorder={setItems}>
        {(item, { grip }) => (
          <button type="button" {...grip} data-item={item}>
            {item}
          </button>
        )}
      </Sortable>
      <button type="button" data-elsewhere>
        elsewhere
      </button>
    </>
  );
}

const grip = (item: string) => host.querySelector<HTMLElement>(`[data-item="${item}"]`)!;
const order = () => [...host.querySelectorAll("[data-item]")].map((node) => node.textContent);
const nextFrame = () => new Promise((resolve) => requestAnimationFrame(resolve));

describe("the focus after an arrow key moved an item", () => {
  it("stays on the grip in its new place", async () => {
    act(() => root.render(<Reorderable />));
    grip("a").focus();
    press("a", "ArrowRight");
    expect(order()).toEqual(["b", "a", "c"]);
    expect(document.activeElement).toBe(grip("a"));
    await act(nextFrame);
    expect(document.activeElement).toBe(grip("a"));
  });

  // Run 46228811262: the deck's grip took the focus back from the column's width control on the
  // next frame, and the arrow key meant for the width moved the column.
  it("is not taken back from where it went next, before the next frame", async () => {
    act(() => root.render(<Reorderable />));
    grip("a").focus();
    press("a", "ArrowRight");
    const elsewhere = host.querySelector<HTMLElement>("[data-elsewhere]")!;
    elsewhere.focus();
    await act(nextFrame);
    await act(nextFrame);
    expect(document.activeElement).toBe(elsewhere);
  });
});
