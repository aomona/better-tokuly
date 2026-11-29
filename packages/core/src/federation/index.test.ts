import { federation } from "@tokuly/api";
import { describe, expect, it } from "vitest";
import {
  followStateText,
  hostOf,
  hostOfAddress,
  isRemoteAddress,
  normalizeAddress,
  policyKey,
} from "./index";

describe("addresses of the fediverse", () => {
  it("are a name and a host, the first @ optional", () => {
    for (const address of ["@bob@m.example", "bob@m.example", " @Bob_1@social.example:8443 "]) {
      expect(isRemoteAddress(address)).toBe(true);
    }
    for (const text of [
      "bob",
      "@bob",
      "@bob@",
      "@b ob@m.example",
      "#tag",
      "https://m.example/@bob",
    ]) {
      expect(isRemoteAddress(text)).toBe(false);
    }
  });

  it("are written with the first @", () => {
    expect(normalizeAddress(" bob@m.example ")).toBe("@bob@m.example");
    expect(normalizeAddress("@bob@m.example")).toBe("@bob@m.example");
  });
});

describe("the follow button", () => {
  it("says where the caller stands", () => {
    expect(followStateText(undefined)).toBe("account.follow");
    expect(followStateText(federation.RemoteFollowState.PENDING)).toBe("account.pending");
    expect(followStateText(federation.RemoteFollowState.FOLLOWING)).toBe("account.following");
  });
});

describe("where a link leads", () => {
  it("is its host", () => {
    expect(hostOf("https://m.example/@bob/1")).toBe("m.example");
    expect(hostOf("http://127.0.0.1:8080/x")).toBe("127.0.0.1:8080");
    expect(hostOf("not a url")).toBe("");
  });
});

describe("servers", () => {
  it("are the host of an address", () => {
    expect(hostOfAddress("@bob@m.example")).toBe("m.example");
    expect(hostOfAddress("bob@m.example:8443")).toBe("m.example:8443");
    expect(hostOfAddress("bob")).toBe("");
  });

  it("have a policy named in the strings", () => {
    expect(policyKey(undefined)).toBe("none");
    expect(policyKey(federation.InstancePolicy.SUSPEND)).toBe("suspend");
  });
});
