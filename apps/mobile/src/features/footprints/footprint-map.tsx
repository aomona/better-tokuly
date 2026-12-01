import { Camera, GeoJSONSource, Layer, Map as MapLibre } from "@maplibre/maplibre-react-native";
import {
  cellPolygons,
  type FootprintView,
  fogShapes,
  footprintViewAround,
  snappedFootprintView,
} from "@tokuly/core/footprints/hexes";
import { useMemo, useState } from "react";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { useMapStyle } from "#/lib/map-style";
import { sticker, useTheme } from "#/lib/theme";
import { footprintsWithheld, NS, personGone, useFootprintCells } from "./data";

/** Colours of the fog on the map canvas, repeated from the web because the map cannot read the app's theme tokens. */
const FOG = {
  light: { fog: "#3a2f6b", fogOpacity: 0.5, edge: "#7c5cff", fresh: "#c6f24e" },
  dark: { fog: "#05040a", fogOpacity: 0.62, edge: "#c6f24e", fresh: "#c6f24e" },
} as const;

const NO_CELLS: string[] = [];

/**
 * The scratch map itself: fog everywhere except where `userId` (empty = the
 * signed-in account) has been. The cells of the area on screen are asked for
 * again once the map has moved far enough (`snappedFootprintView`). Nothing
 * is drawn when the server keeps someone's cells from this viewer.
 */
export function FootprintMap({
  userId = "",
  center,
  zoom,
  fresh = NO_CELLS,
}: {
  userId?: string;
  center: { lat: number; lng: number };
  zoom: number;
  fresh?: string[];
}) {
  const { t } = useTranslation(NS);
  const { colors, dark } = useTheme();
  const mapStyle = useMapStyle();
  const [view, setView] = useState<FootprintView>(() => footprintViewAround(center, zoom));
  const cells = useFootprintCells(userId, view);
  const palette = dark ? FOG.dark : FOG.light;
  const shown = cells.data?.cells ?? NO_CELLS;
  const shapes = useMemo(() => fogShapes(shown), [shown]);
  const freshShapes = useMemo(
    () => cellPolygons(fresh, cells.data?.resolution),
    [fresh, cells.data?.resolution],
  );

  const moved = (bounds: readonly [number, number, number, number], zoomLevel: number) => {
    const next = snappedFootprintView(bounds, zoomLevel);
    setView((current) =>
      current.zoom === next.zoom && current.box.every((edge, index) => edge === next.box[index])
        ? current
        : next,
    );
  };

  // Someone's numbers can be shown while their cells are not: the map then stays away.
  if (cells.isError && (footprintsWithheld(cells.error) || personGone(cells.error))) return null;
  return (
    <View
      testID="footprint-map"
      className="h-80 overflow-hidden rounded-card bg-surface"
      style={sticker(colors)}
    >
      <MapLibre
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution
        attributionPosition={{ bottom: 8, right: 8 }}
        logo={false}
        compass={false}
        touchPitch={false}
        onRegionDidChange={(event) =>
          moved(
            event.nativeEvent.bounds as readonly [number, number, number, number],
            event.nativeEvent.zoom,
          )
        }
      >
        <Camera initialViewState={{ center: [center.lng, center.lat], zoom }} />
        <GeoJSONSource id="footprint-fog" data={shapes.fog as never}>
          <Layer
            id="footprint-fog-fill"
            type="fill"
            paint={{
              "fill-color": palette.fog,
              "fill-opacity": palette.fogOpacity,
              "fill-antialias": true,
            }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="footprint-uncovered" data={shapes.uncovered as never}>
          <Layer
            id="footprint-edge-glow"
            type="line"
            paint={{
              "line-color": palette.edge,
              "line-width": 7,
              "line-blur": 6,
              "line-opacity": 0.55,
            }}
          />
          <Layer
            id="footprint-edge"
            type="line"
            paint={{ "line-color": palette.edge, "line-width": 1.5, "line-opacity": 0.9 }}
          />
        </GeoJSONSource>
        <GeoJSONSource id="footprint-fresh" data={freshShapes as never}>
          <Layer
            id="footprint-fresh-fill"
            type="fill"
            paint={{ "fill-color": palette.fresh, "fill-opacity": 0.45 }}
          />
          <Layer
            id="footprint-fresh-edge"
            type="line"
            paint={{ "line-color": palette.fresh, "line-width": 2 }}
          />
        </GeoJSONSource>
      </MapLibre>
      {cells.data && (
        <View
          pointerEvents="none"
          className="absolute bottom-3 left-3 max-w-[calc(100%-1.5rem)] gap-1.5"
        >
          {cells.data.truncated && (
            <View className="self-start rounded-full bg-surface/90 px-3 py-1">
              <Text className="text-xs font-bold text-ink-soft">{t("map.truncated")}</Text>
            </View>
          )}
          <View className="self-start rounded-full bg-surface/90 px-3 py-1" style={sticker(colors)}>
            <Text testID="footprint-cells" className="text-xs font-black text-ink">
              {shown.length > 0 ? t("map.cellsHere", { count: shown.length }) : t("map.noneHere")}
            </Text>
          </View>
        </View>
      )}
    </View>
  );
}
