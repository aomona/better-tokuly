import { QueryClient } from "@tanstack/query-core";
import { ask, create } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { hintShortfall, rememberFlame } from "./flames";
import { askKeys } from "./keys";

describe("flames", () => {
  it("take a flame with a bought hint in place of the loaded one", () => {
    const queryClient = new QueryClient();
    const plain = create(ask.FlameSchema, { id: "f1" });
    const other = create(ask.FlameSchema, { id: "f2" });
    queryClient.setQueryData(askKeys.flames, {
      pages: [create(ask.ListFlamesResponseSchema, { flames: [plain, other] })],
      pageParams: [""],
    });
    const hinted = create(ask.FlameSchema, { id: "f1", hints: [{ kind: 1 }] });
    rememberFlame(queryClient, hinted);
    const data = queryClient.getQueryData<{ pages: ask.ListFlamesResponse[] }>(askKeys.flames);
    expect(data?.pages[0]?.flames).toEqual([hinted, other]);
  });

  it("say how many coins are missing for a hint", () => {
    expect(hintShortfall(30n, 50n)).toBe(20n);
    expect(hintShortfall(50n, 50n)).toBe(0n);
  });
});
