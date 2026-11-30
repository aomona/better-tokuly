// @vitest-environment jsdom
import { describe, expect, it, vi } from "vitest";
import { lazyRouteComponent } from "./lazy-route-component";

const Hello = () => <p>hello</p>;

describe("a lazy route component", () => {
  it("throws a failed chunk load in place and can preload again", async () => {
    const failure = new TypeError("Failed to fetch dynamically imported module");
    const load = vi
      .fn<() => Promise<{ default: typeof Hello }>>()
      .mockRejectedValueOnce(failure)
      .mockResolvedValue({ default: Hello });
    const Part = lazyRouteComponent(load);

    await Part.preload?.();
    expect(() => Part({})).toThrow(failure);
    // Upstream arms its reload through sessionStorage before navigating; this copy never does.
    expect(sessionStorage.length).toBe(0);

    await Part.preload?.();
    expect(() => Part({})).not.toThrow();
    expect(load).toHaveBeenCalledTimes(2);
  });
});
