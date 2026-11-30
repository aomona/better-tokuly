import { QueryClient } from "@tanstack/query-core";
import { create, school } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { loadedAssignments, schoolQueries } from "./queries";

describe("schoolQueries.assignments", () => {
  it("reads past the first page with the cursor the server gave", async () => {
    const asked: string[] = [];
    const client = () =>
      ({
        listAssignments: async ({ page }: { page: { cursor: string } }) => {
          asked.push(page.cursor);
          const first = page.cursor === "";
          return create(school.ListAssignmentsResponseSchema, {
            assignments: [{ id: first ? "a1" : "a2" }],
            page: { nextCursor: first ? "c2" : "", hasMore: first },
            openCount: 2,
            overdueCount: 1,
          });
        },
      }) as never;
    const data = await new QueryClient().fetchInfiniteQuery({
      ...schoolQueries.assignments(client, school.AssignmentFilter.OPEN),
      pages: 3,
    });
    expect(asked).toEqual(["", "c2"]);
    const loaded = loadedAssignments(data.pages);
    expect(loaded?.assignments.map((a) => a.id)).toEqual(["a1", "a2"]);
    expect([loaded?.openCount, loaded?.overdueCount]).toEqual([2, 1]);
  });

  it("is nothing until the first page is there", () => {
    expect(loadedAssignments(undefined)).toBeUndefined();
  });
});

describe("schoolQueries.friendTimetables", () => {
  it("reads every page of friends, 30 at a time", async () => {
    const asked: { limit: number; cursor: string }[] = [];
    const client = () =>
      ({
        listFriendTimetables: async ({ page }: { page: { limit: number; cursor: string } }) => {
          asked.push(page);
          const at = Number(page.cursor || "0");
          const ids = Array.from({ length: at < 60 ? 30 : 5 }, (_, i) => `u${at + i}`);
          return create(school.ListFriendTimetablesResponseSchema, {
            timetables: ids.map((id) => ({ user: { id } })),
            page: { nextCursor: at < 60 ? String(at + 30) : "", hasMore: at < 60 },
          });
        },
      }) as never;
    const friends = await new QueryClient().fetchQuery(schoolQueries.friendTimetables(client));
    expect(asked).toEqual([
      { limit: 30, cursor: "" },
      { limit: 30, cursor: "30" },
      { limit: 30, cursor: "60" },
    ]);
    expect(friends).toHaveLength(65);
    expect(friends.at(-1)?.user?.id).toBe("u64");
  });
});
