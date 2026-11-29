import { Code, ConnectError } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import { retryIngest } from "./ingest-panel";

const refused = (reason: string) =>
  new ConnectError("refused", Code.PermissionDenied, new Headers({ "x-tokuly-error": reason }));

describe("reading the ingest details again", () => {
  it("asks again, twice at most, when the server gave no reason", () => {
    const unavailable = new ConnectError("down", Code.Unavailable);
    expect(retryIngest(0, unavailable)).toBe(true);
    expect(retryIngest(1, new TypeError("Failed to fetch"))).toBe(true);
    expect(retryIngest(2, unavailable)).toBe(false);
  });

  it("takes a reason as the answer", () => {
    expect(retryIngest(0, refused("NOT_STREAM_OWNER"))).toBe(false);
  });
});
