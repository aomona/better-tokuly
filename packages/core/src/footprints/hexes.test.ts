import { gridDisk, latLngToCell } from "h3-js";
import { describe, expect, it } from "vitest";
import { cellPolygons, fogShapes, footprintViewAround, snappedFootprintView } from "./hexes";

const shibuya = latLngToCell(35.6595, 139.7005, 9);

describe("fogShapes", () => {
  it("covers the world when nothing is uncovered", () => {
    const { fog, uncovered } = fogShapes([]);
    expect(fog.geometry.coordinates).toHaveLength(1);
    expect(fog.geometry.coordinates[0]).toHaveLength(1);
    expect(uncovered.geometry.coordinates).toHaveLength(0);
  });

  it("cuts one hole for a patch of neighbouring cells", () => {
    const { fog, uncovered } = fogShapes(gridDisk(shibuya, 2));
    expect(uncovered.geometry.coordinates).toHaveLength(1);
    // The world ring plus one hole.
    expect(fog.geometry.coordinates[0]).toHaveLength(2);
  });

  it("fogs the middle of a ring again and ignores broken cell IDs", () => {
    const ring = gridDisk(shibuya, 1).filter((cell) => cell !== shibuya);
    const { fog } = fogShapes([...ring, "not-a-cell"]);
    expect(fog.geometry.coordinates).toHaveLength(2);
  });
});

describe("cellPolygons", () => {
  it("draws each cell once, lifted to the shown resolution", () => {
    const fine = gridDisk(shibuya, 1);
    expect(cellPolygons(fine).features).toHaveLength(7);
    expect(cellPolygons(fine, 5).features).toHaveLength(1);
    expect(cellPolygons(fine).features[0]!.geometry.coordinates[0]).toHaveLength(7);
  });
});

describe("snappedFootprintView", () => {
  it("keeps the visible bounds inside the area asked for", () => {
    const view = snappedFootprintView([139.6, 35.6, 139.8, 35.7], 12);
    expect(view.zoom).toBe(12);
    expect(view.box[0]).toBeLessThanOrEqual(35.6);
    expect(view.box[1]).toBeLessThanOrEqual(139.6);
    expect(view.box[2]).toBeGreaterThanOrEqual(35.7);
    expect(view.box[3]).toBeGreaterThanOrEqual(139.8);
  });

  it("changes only after the map moved beyond its snapped margin", () => {
    const before = snappedFootprintView([139.7, 35.65, 139.71, 35.66], 10);
    const after = snappedFootprintView([139.95, 35.65, 139.96, 35.66], 10);
    expect(after.box).not.toEqual(before.box);
  });

  it("approximates the first view around its center before the map reports bounds", () => {
    const view = footprintViewAround({ lat: 35.6595, lng: 139.7005 }, 8);
    expect(view.box[0]).toBeLessThan(35.6595);
    expect(view.box[1]).toBeLessThan(139.7005);
    expect(view.box[2]).toBeGreaterThan(35.6595);
    expect(view.box[3]).toBeGreaterThan(139.7005);
  });
});
