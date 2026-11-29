// @vitest-environment jsdom
import { act } from "react";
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
