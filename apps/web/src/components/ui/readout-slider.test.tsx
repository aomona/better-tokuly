// @vitest-environment jsdom
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { ReadoutSlider } from "./readout-slider";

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

const DAYS = ["Mon", "Tue", "Wed"];

function Chart() {
  const [active, setActive] = useState<number | null>(null);
  const index = active ?? DAYS.length - 1;
  return (
    <ReadoutSlider
      count={DAYS.length}
      index={index}
      onIndexChange={setActive}
      label="Views by day"
      valueText={`${DAYS[index]}: ${index * 10}`}
      data-testid="plot"
    >
      {DAYS.map((day, at) => (
        <span key={day} data-day={day} onPointerDown={() => setActive(at)} />
      ))}
    </ReadoutSlider>
  );
}

const slider = () => host.querySelector<HTMLInputElement>('input[type="range"]')!;
const press = (key: string) =>
  act(() => {
    slider().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true }));
  });

describe("a chart's keyboard readout", () => {
  it("is one slider named for the chart, at the latest point, announcing it", () => {
    act(() => root.render(<Chart />));
    expect(slider().getAttribute("aria-label")).toBe("Views by day");
    expect(slider().getAttribute("aria-valuetext")).toBe("Wed: 20");
    expect(slider().max).toBe("2");
  });

  it("walks the points with the arrow keys", () => {
    act(() => root.render(<Chart />));
    press("ArrowLeft");
    expect(slider().getAttribute("aria-valuetext")).toBe("Tue: 10");
    press("Home");
    expect(slider().getAttribute("aria-valuetext")).toBe("Mon: 0");
  });

  it("leaves pointing to the chart: a press picks the column under it", () => {
    act(() => root.render(<Chart />));
    act(() => {
      host
        .querySelector('[data-day="Mon"]')
        // jsdom has no PointerEvent; React takes the event by its type.
        ?.dispatchEvent(new MouseEvent("pointerdown", { bubbles: true, clientX: 999 }));
    });
    expect(slider().getAttribute("aria-valuetext")).toBe("Mon: 0");
  });
});
