import * as v from "valibot";
import { describe, expect, it } from "vitest";
import { listOf, parseJson, recordOf } from "./index";

const Point = v.object({ x: v.number(), y: v.number() });

describe("parseJson", () => {
  it("reads what fits the schema, keeping only its fields", () => {
    expect(parseJson(Point, '{"x":1,"y":2,"z":3}')).toEqual({ x: 1, y: 2 });
  });

  it("is undefined for missing, broken or misshapen text, and never throws", () => {
    for (const text of [null, undefined, "", "{", "null", "[]", '{"x":"1","y":2}', '"x"'])
      expect(parseJson(Point, text), String(text)).toBeUndefined();
  });

  it("keeps a prototype key out of what it returns", () => {
    const read = parseJson(Point, '{"x":1,"y":2,"__proto__":{"admin":true}}');
    expect(read).toEqual({ x: 1, y: 2 });
    expect(({} as Record<string, unknown>).admin).toBeUndefined();
  });
});

describe("listOf and recordOf", () => {
  it("leave out the entries that do not fit, not the whole value", () => {
    expect(parseJson(listOf(Point), '[{"x":1,"y":2},{"x":"no"},3,{"x":4,"y":5}]')).toEqual([
      { x: 1, y: 2 },
      { x: 4, y: 5 },
    ]);
    expect(parseJson(recordOf(Point), '{"a":{"x":1,"y":2},"b":null,"c":[]}')).toEqual({
      a: { x: 1, y: 2 },
    });
  });

  it("keep a `__proto__` key as an entry, never as the record's prototype", () => {
    const read = parseJson(recordOf(Point), '{"__proto__":{"x":1,"y":2}}');
    expect(Object.getPrototypeOf(read)).toBe(Object.prototype);
    expect(Object.keys(read ?? {})).toEqual(["__proto__"]);
  });

  it("are still undefined when the value is not a list or a record at all", () => {
    expect(parseJson(listOf(Point), '{"x":1}')).toBeUndefined();
    expect(parseJson(recordOf(Point), "[1]")).toBeUndefined();
  });
});
