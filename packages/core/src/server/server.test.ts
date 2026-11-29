import { describe, expect, it } from "vitest";
import { serverAddress } from "./index";

const release = { allowLocalHttp: false };
const dev = { allowLocalHttp: true };

describe("serverAddress", () => {
  it("takes a bare host name as https and keeps only the origin", () => {
    expect(serverAddress("tokuly.example", release)).toEqual({ origin: "https://tokuly.example" });
    expect(serverAddress("  https://Tokuly.Example/notes?x=1#a ", release)).toEqual({
      origin: "https://tokuly.example",
    });
    expect(serverAddress("tokuly.example:8443", release)).toEqual({
      origin: "https://tokuly.example:8443",
    });
  });

  it("reads an address typed full-width by a Japanese keyboard", () => {
    expect(serverAddress("ｔｏｋｕｌｙ．ｅｘａｍｐｌｅ", release)).toEqual({
      origin: "https://tokuly.example",
    });
    expect(serverAddress("１０．０．２．２：５３０００", dev)).toEqual({
      origin: "http://10.0.2.2:53000",
    });
  });

  it("refuses what is not a server", () => {
    for (const input of [
      "",
      "   ",
      "https://",
      "ftp://tokuly.example",
      "https://user:pw@tokuly.example",
      "a b",
    ]) {
      expect(serverAddress(input, dev), input).toEqual({ problem: "invalid" });
    }
  });

  it("takes plain http only to this machine or a private network, and only when the build allows it", () => {
    for (const input of [
      "http://localhost:3000",
      "http://10.0.2.2",
      "http://192.168.1.20:8080",
      "http://[::1]:3000",
    ]) {
      expect(serverAddress(input, dev), input).toHaveProperty("origin");
      expect(serverAddress(input, release), input).toEqual({ problem: "insecure" });
    }
    expect(serverAddress("localhost:3000", dev)).toEqual({ origin: "http://localhost:3000" });
    expect(serverAddress("localhost:3000", release)).toEqual({ origin: "https://localhost:3000" });
    expect(serverAddress("http://tokuly.example", dev)).toEqual({ problem: "insecure" });
    expect(serverAddress("http://8.8.8.8", dev)).toEqual({ problem: "insecure" });
  });
});
