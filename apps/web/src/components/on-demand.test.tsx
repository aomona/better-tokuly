// @vitest-environment jsdom
import { act, Suspense, startTransition } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { onDemand } from "./on-demand";

// A failed load checks for a new build; there is none here.
vi.mock("#/lib/deploy", () => ({ reloadIfRedeployed: async () => {} }));

Object.assign(globalThis, { IS_REACT_ACT_ENVIRONMENT: true });

const Hello = ({ name }: { name: string }) => <p>hello {name}</p>;

/** A load that settles when the test says so. */
function slowLoad() {
  let arrive = () => {};
  let fail = () => {};
  const load = vi.fn(
    () =>
      new Promise<typeof Hello>((resolve, reject) => {
        arrive = () => resolve(Hello);
        fail = () => reject(new TypeError("Failed to fetch dynamically imported module"));
      }),
  );
  return { load, arrive: () => arrive(), fail: () => fail() };
}

let container: HTMLDivElement;
let root: Root;
let complaints: unknown[][];
let fallbacks: number;

const Waiting = () => {
  fallbacks++;
  return <p>waiting</p>;
};

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  complaints = [];
  fallbacks = 0;
  vi.spyOn(console, "error").mockImplementation((...args) => complaints.push(args));
});

afterEach(() => {
  act(() => root.unmount());
  container.remove();
  vi.restoreAllMocks();
});

const show = (element: React.ReactNode) =>
  act(async () => root.render(<Suspense fallback={<Waiting />}>{element}</Suspense>));

// React says "called use() to suspend … but did not call use() when it finished" once per
// page: a test here that made it say so hides it from the tests after it.
describe("a part loaded on demand", () => {
  it("waits for its first load and then shows, without React complaining about `use`", async () => {
    const { load, arrive } = slowLoad();
    const Part = onDemand(load);
    await show(<Part name="aoi" />);
    expect(container.textContent).toBe("waiting");
    await act(async () => arrive());
    expect(container.textContent).toBe("hello aoi");
    expect(complaints).toEqual([]);
  });

  it("comes with a page it is on, without React complaining about `use`", async () => {
    // A page opens in a transition: React keeps the page before on screen and renders the
    // part again where it suspended once its code is there.
    const { load, arrive } = slowLoad();
    const Part = onDemand(load);
    await show(<p>before</p>);
    await act(async () =>
      startTransition(() =>
        root.render(
          <Suspense fallback={<Waiting />}>
            <Part name="aoi" />
          </Suspense>,
        ),
      ),
    );
    expect(container.textContent).toBe("before");
    await act(async () => arrive());
    expect(container.textContent).toBe("hello aoi");
    expect(complaints).toEqual([]);
  });

  it("shows at once once it was preloaded", async () => {
    const { load, arrive } = slowLoad();
    const Part = onDemand(load);
    const preloaded = Part.preload();
    arrive();
    await preloaded;
    await show(<Part name="aoi" />);
    expect(container.textContent).toBe("hello aoi");
    expect(fallbacks).toBe(0);
    expect(complaints).toEqual([]);
  });

  it("says it did not load, and comes when the code arrives on the next try", async () => {
    const first = slowLoad();
    const second = slowLoad();
    let tries = 0;
    const Part = onDemand(() => (++tries === 1 ? first.load() : second.load()), "notice");
    await show(<Part name="aoi" />);
    await act(async () => first.fail());
    expect(container.textContent).toContain("読み込めなかった");
    // The failure on screen tries again by itself (`loadModule`).
    expect(second.load).toHaveBeenCalledTimes(1);
    await act(async () => second.arrive());
    expect(container.textContent).toBe("hello aoi");
    expect(complaints).toEqual([]);
  });
});
