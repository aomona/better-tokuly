import { layers, namedFlavor } from "@protomaps/basemaps";
import { describe, expect, it } from "vitest";
import { buildMapStyle } from "./style";

const config = {
  tilesUrl: "https://tokuly.test/tiles",
  assetsUrl: "https://tokuly.test/map-assets",
};

describe("buildMapStyle", () => {
  const style = buildMapStyle("tokuly", false, "ja", config);
  const ids = style.layers.map((layer) => layer.id);
  const sourced = (source: string) =>
    style.layers.flatMap((layer) =>
      layer.type !== "background" && layer.source === source ? [layer] : [],
    );

  it("takes each archive's zooms and bounds from the server", () => {
    expect(style.sources).toMatchObject({
      world: { type: "vector", url: "https://tokuly.test/tiles/world.json" },
      region: { type: "vector", url: "https://tokuly.test/tiles/region.json" },
    });
  });

  it("draws the planet through every zoom the basemap does, so places outside the regions keep their streets", () => {
    const basemap = new Map(
      layers("world", namedFlavor("light"), { lang: "ja" }).map((layer) => [
        `world-${layer.id}`,
        layer.maxzoom,
      ]),
    );
    const world = sourced("world");
    expect(world.length).toBe(basemap.size - 1);
    for (const layer of world)
      expect([layer.id, layer.maxzoom]).toEqual([layer.id, basemap.get(layer.id)]);
  });

  it("covers the planet with the regions' opaque land and water, so nothing shows twice at the seam", () => {
    const region = sourced("region");
    expect(ids.indexOf(region[0]?.id ?? "")).toBe(
      ids.findLastIndex((id) => id.startsWith("world-")) + 1,
    );
    expect(region[0]).toMatchObject({ id: "region-earth", type: "fill", "source-layer": "earth" });
    expect(region).toContainEqual(
      expect.objectContaining({ id: "region-water", type: "fill", "source-layer": "water" }),
    );
    for (const id of ["region-earth", "region-water"]) {
      const layer = region.find((candidate) => candidate.id === id);
      expect(layer?.paint).not.toHaveProperty("fill-opacity");
      expect(layer?.minzoom ?? 0).toBe(0);
    }
  });

  it("has a single background, under everything", () => {
    expect(
      style.layers.filter((layer) => layer.type === "background").map((layer) => layer.id),
    ).toEqual([ids[0]]);
  });
});
