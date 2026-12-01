import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  Map as MapLibre,
  Marker,
} from "@maplibre/maplibre-react-native";
import { useFocusEffect } from "expo-router";
import {
  Camera as CameraIcon,
  ChevronRight,
  Ghost,
  LocateFixed,
  Users,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { IconButton } from "#/components/icon-button";
import { Tabs } from "#/components/tabs";
import { useMapStyle } from "#/lib/map-style";
import { type Colors, sticker, useTheme } from "#/lib/theme";
import { useNow } from "./clock";
import { boundsOf, type Crowd, crowdsAt } from "./crowds";
import { useFriendsById, useGhostSettings } from "./data";
import { FriendCard } from "./friend-card";
import { FriendList } from "./friend-list";
import { CrowdPin, FriendPin, OwnDot } from "./friend-pin";
import { GhostPanel, ghostChipText } from "./ghost";
import { useLocations } from "./locations-store";
import { useMapMoments } from "./moments-data";
import { MomentMapPanel } from "./moments-layer";
import { useSharing, useSharingState } from "./sharing";
import { SharingCard } from "./sharing-card";

/** Tokyo, until this device or a friend says where to look. */
const DEFAULT_CENTER: [number, number] = [139.7006, 35.6595];
const DEFAULT_ZOOM = 11;

type Panel =
  | { kind: "friend"; userId: string }
  | { kind: "moment"; momentId: string }
  | { kind: "list"; crowd?: Crowd }
  | { kind: "moments" }
  | { kind: "ghost" }
  | { kind: "sharing" }
  | null;

/**
 * Pins are `Marker`s, real native views: Android draws a `ViewAnnotation`'s
 * children into a bitmap, which can neither be tapped nor read by a screen
 * reader (or a test).
 *
 * The live friend map: friends' faces where they are, a card for the one
 * tapped, this device's own dot, ghost mode and sharing one tap away. Pins
 * move as the realtime connection reports them (`useMapSync`); those that
 * would cover each other at the current zoom are one stack (`crowdsAt`).
 */
export function MapScreen() {
  const { t, i18n } = useTranslation("map");
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const camera = useRef<CameraRef>(null);
  const now = useNow();
  const friends = useFriendsById();
  const locations = useLocations((state) => state.friends);
  const online = useLocations((state) => state.online);
  const own = useLocations((state) => state.own);
  const { data: ghost } = useGhostSettings();
  const [panel, setPanel] = useState<Panel>(null);
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [layer, setLayer] = useState<"friends" | "moments">("friends");
  const momentsQuery = useMapMoments(layer === "moments");

  useFocusEffect(
    useCallback(() => {
      if (layer === "moments") void momentsQuery.refetch();
    }, [layer, momentsQuery.refetch]),
  );

  const mapStyle = useMapStyle();
  const pins = Object.values(locations).filter((location) => location.position);
  const ghostChip = ghostChipText(ghost, now, t, i18n.language);
  const selected = panel?.kind === "friend" ? panel.userId : null;
  const crowds = crowdsAt(pins, zoom, selected);
  const crowded = new Set(crowds.flatMap((crowd) => crowd.members.map((member) => member.userId)));
  const visibleMoments = useMemo(
    () =>
      layer === "moments" &&
      momentsQuery.data?.unlocked &&
      !momentsQuery.isFetching &&
      !momentsQuery.isError
        ? momentsQuery.data.moments.filter((moment) => moment.location)
        : [],
    [layer, momentsQuery.data, momentsQuery.isError, momentsQuery.isFetching],
  );

  const hasFitMomentsOnEntry = useRef(false);
  useEffect(() => {
    if (layer !== "moments") {
      hasFitMomentsOnEntry.current = false;
      return;
    }
    if (hasFitMomentsOnEntry.current || visibleMoments.length === 0) return;
    const locations = visibleMoments.flatMap((moment) =>
      moment.location ? [[moment.location.lng, moment.location.lat] as const] : [],
    );
    if (locations.length === 0) return;
    const west = Math.min(...locations.map(([lng]) => lng));
    const east = Math.max(...locations.map(([lng]) => lng));
    const south = Math.min(...locations.map(([, lat]) => lat));
    const north = Math.max(...locations.map(([, lat]) => lat));
    if (west === east && south === north)
      camera.current?.easeTo({ center: [west, south], zoom: 14, duration: 600 });
    else {
      camera.current?.fitBounds([west, south, east, north], {
        padding: { top: 140, right: 70, bottom: 320, left: 70 },
        duration: 600,
      });
    }
    hasFitMomentsOnEntry.current = true;
  }, [layer, visibleMoments]);

  const focus = (lng: number, lat: number) =>
    camera.current?.easeTo({ center: [lng, lat], zoom: 15, duration: 600 });
  const openFriend = (userId: string) => {
    setLayer("friends");
    setPanel({ kind: "friend", userId });
    const position = locations[userId]?.position;
    if (position) focus(position.lng, position.lat);
  };
  // A stack opens by zooming until its faces part; friends in the very same place are listed instead.
  const openCrowd = (crowd: Crowd) => {
    if (crowd.partsAt === Number.POSITIVE_INFINITY) setPanel({ kind: "list", crowd });
    else {
      camera.current?.fitBounds(boundsOf(crowd), {
        padding: { top: 160, right: 80, bottom: 320, left: 80 },
        duration: 600,
      });
    }
  };

  return (
    <View className="flex-1 bg-bg" testID="map-screen">
      <MapLibre
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution
        attributionPosition={{ bottom: 8, left: 8 }}
        logo={false}
        compass={false}
        onPress={() => setPanel(null)}
        // Quarter steps: the stacks are worked out again when the zoom moved enough to matter.
        onRegionIsChanging={(event) => setZoom(Math.round(event.nativeEvent.zoom * 4) / 4)}
        onRegionDidChange={(event) => setZoom(Math.round(event.nativeEvent.zoom * 4) / 4)}
      >
        <Camera ref={camera} initialViewState={{ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM }} />
        {layer === "moments" && visibleMoments.length > 0 && (
          <GeoJSONSource
            id="moment-points"
            data={{
              type: "FeatureCollection",
              features: visibleMoments.flatMap((moment) =>
                moment.location
                  ? [
                      {
                        type: "Feature" as const,
                        id: moment.id,
                        properties: { momentId: moment.id },
                        geometry: {
                          type: "Point" as const,
                          coordinates: [moment.location.lng, moment.location.lat],
                        },
                      },
                    ]
                  : [],
              ),
            }}
            onPress={(event) => {
              event.stopPropagation();
              const momentId = event.nativeEvent.features[0]?.properties?.momentId;
              if (typeof momentId !== "string") return;
              const moment = visibleMoments.find((item) => item.id === momentId);
              if (!moment?.location) return;
              setPanel({ kind: "moment", momentId });
              focus(moment.location.lng, moment.location.lat);
            }}
          >
            <Layer
              id="moment-points-layer"
              type="circle"
              paint={{
                "circle-color": theme.colors.ink,
                "circle-radius": 9,
                "circle-stroke-color": theme.colors.surface,
                "circle-stroke-width": 3,
              }}
            />
          </GeoJSONSource>
        )}
        {layer === "friends" && own && (
          <Marker id="own" lngLat={[own.lng, own.lat]}>
            <OwnDot />
          </Marker>
        )}
        {layer === "friends" &&
          crowds.map((crowd) => (
            <Marker key={crowd.key} id={`crowd-${crowd.key}`} lngLat={[crowd.lng, crowd.lat]}>
              <CrowdPin
                members={crowd.members.map((member) => friends[member.userId])}
                label={t("cluster.label", { count: crowd.members.length })}
                onPress={() => openCrowd(crowd)}
              />
            </Marker>
          ))}
        {layer === "friends" &&
          pins
            .filter((location) => !crowded.has(location.userId))
            .map((location) => (
              <Marker
                key={location.userId}
                id={`friend-${location.userId}`}
                lngLat={[location.position?.lng ?? 0, location.position?.lat ?? 0]}
                anchor="bottom"
              >
                <FriendPin
                  friend={friends[location.userId]}
                  location={location}
                  online={Boolean(online[location.userId])}
                  now={now}
                  onPress={() => openFriend(location.userId)}
                />
              </Marker>
            ))}
      </MapLibre>

      <View
        pointerEvents="box-none"
        className="absolute inset-x-0 flex-row items-start gap-3 px-4"
        style={{ top: insets.top + 8 }}
      >
        <View pointerEvents="box-none" className="min-w-0 flex-1 items-start gap-2">
          <View className="rounded-full bg-surface p-0.5" style={sticker(theme.colors, "sm")}>
            <Tabs
              testID="map-layer"
              value={layer}
              onChange={(next) => {
                setLayer(next);
                setPanel(null);
              }}
              items={[
                { value: "friends", label: t("moments.friendsLayer"), badge: pins.length },
                { value: "moments", label: t("moments.layer") },
              ]}
            />
          </View>
          {ghostChip && (
            <StatusPill
              testID="ghost-status"
              tone="ink"
              icon={<Ghost size={16} color={theme.colors.surface} />}
              label={ghostChip}
              onPress={() => setPanel({ kind: "ghost" })}
            />
          )}
          <SharingStatus onPress={() => setPanel({ kind: "sharing" })} />
          {layer === "moments" && (
            <MomentsStatus query={momentsQuery} onPress={() => setPanel({ kind: "moments" })} />
          )}
        </View>
        <View
          pointerEvents="box-none"
          className="gap-2"
          accessibilityRole="toolbar"
          accessibilityLabel={t("controls.label")}
        >
          <IconButton
            testID="map-friend-list"
            look="sticker"
            label={t("list.title")}
            icon={<Users size={22} color={theme.colors.ink} />}
            onPress={() => setPanel({ kind: "list" })}
          />
          <IconButton
            testID="map-ghost"
            look="sticker"
            label={t("ghost.title")}
            icon={<Ghost size={22} color={theme.colors.ink} />}
            onPress={() => setPanel({ kind: "ghost" })}
          />
          {own && (
            <IconButton
              testID="map-recenter"
              look="sticker"
              label={t("recenter")}
              icon={<LocateFixed size={22} color={theme.colors.ink} />}
              onPress={() => focus(own.lng, own.lat)}
            />
          )}
        </View>
      </View>

      <View pointerEvents="box-none" className="absolute inset-x-0 bottom-0 px-4 pb-4">
        {panel && (
          <Sheet onClose={() => setPanel(null)}>
            {panel.kind === "moments" || panel.kind === "moment" ? (
              <MomentMapPanel
                query={momentsQuery}
                selected={
                  panel.kind === "moment"
                    ? visibleMoments.find((moment) => moment.id === panel.momentId)
                    : undefined
                }
                onRetry={() => void momentsQuery.refetch()}
              />
            ) : panel.kind === "friend" ? (
              <FriendCard
                friend={friends[panel.userId]}
                location={locations[panel.userId]}
                online={Boolean(online[panel.userId])}
                now={now}
              />
            ) : panel.kind === "list" ? (
              <FriendList
                friends={friends}
                locations={panel.crowd?.members ?? pins}
                online={online}
                now={now}
                includeUnlocated={!panel.crowd}
                onPick={openFriend}
              />
            ) : panel.kind === "ghost" ? (
              <GhostPanel now={now} />
            ) : (
              <SharingCard />
            )}
          </Sheet>
        )}
      </View>
    </View>
  );
}

/** The card at the bottom, for what was tapped; × puts it away and leaves the map clear. */
function Sheet({ onClose, children }: { onClose(): void; children: React.ReactNode }) {
  const { colors } = useTheme();
  const { t } = useTranslation("common");
  return (
    <View
      className="max-h-[420px] rounded-card bg-surface"
      style={sticker(colors)}
      testID="map-sheet"
    >
      <ScrollView contentContainerClassName="p-4">{children}</ScrollView>
      <Pressable
        testID="map-sheet-close"
        accessibilityRole="button"
        accessibilityLabel={t("actions.close")}
        onPress={onClose}
        hitSlop={10}
        className="absolute top-3 right-3 size-8 items-center justify-center rounded-full bg-surface-2"
      >
        <X size={16} color={colors.ink} />
      </Pressable>
    </View>
  );
}

const PILL_TONES = {
  /** Something is on that changes what friends see (ghost mode). */
  ink: { box: "bg-ink", text: "text-surface", chevron: (c: Colors) => c.surface },
  /** A plain state. */
  surface: { box: "bg-surface", text: "text-ink", chevron: (c: Colors) => c["ink-soft"] },
  /** The one step that makes the map work. */
  lime: { box: "bg-lime", text: "text-[#17122b]", chevron: () => "#17122b" },
  /** Went wrong, needs a tap. */
  danger: { box: "bg-danger", text: "text-white", chevron: () => "#ffffff" },
} as const;

/**
 * A state shown on the map without opening anything (sharing, ghost mode, the
 * moments layer); a tap opens the card that changes it, as the chevron says.
 */
function StatusPill({
  label,
  icon,
  tone,
  onPress,
  testID,
}: {
  label: string;
  icon: React.ReactNode;
  tone: keyof typeof PILL_TONES;
  onPress(): void;
  testID: string;
}) {
  const { colors } = useTheme();
  const { box, text, chevron } = PILL_TONES[tone];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      onPress={onPress}
      className={`h-8 max-w-full flex-row items-center gap-1.5 rounded-full pr-2 pl-3 active:opacity-70 ${box}`}
      style={sticker(colors, "sm")}
    >
      {icon}
      <Text numberOfLines={1} className={`shrink text-xs font-black ${text}`}>
        {label}
      </Text>
      <ChevronRight size={14} color={chevron(colors)} />
    </Pressable>
  );
}

/** Whether my own pin is on friends' maps, and the next step when it is not. */
function SharingStatus({ onPress }: { onPress(): void }) {
  const { t } = useTranslation("mobile");
  const state = useSharingState();
  const stopOwed = useSharing((s) => s.stopOwed);
  if (state === "loading") return null;
  const key = stopOwed ? "stopFailed" : state;
  const tone =
    key === "stopFailed"
      ? "danger"
      : key === "needsConsent" || key === "stopped"
        ? "lime"
        : "surface";
  const emoji = {
    stopFailed: "⚠️",
    needsConsent: "📍",
    stopped: "⏸️",
    blocked: "🚫",
    servicesOff: "🚫",
    starting: "⏳",
    sharing: "🟢",
  }[key];
  return (
    <StatusPill
      testID={`sharing-status-${key}`}
      tone={tone}
      icon={<Text className="text-xs">{emoji}</Text>}
      label={t(`map.sharingStatus.${key}`)}
      onPress={onPress}
    />
  );
}

/** What the moments layer shows, or why it shows nothing. */
function MomentsStatus({
  query,
  onPress,
}: {
  query: ReturnType<typeof useMapMoments>;
  onPress(): void;
}) {
  const { t } = useTranslation("map");
  const { colors } = useTheme();
  const count = query.data?.moments.filter((moment) => moment.location).length ?? 0;
  const [emoji, label] =
    query.isPending || query.isFetching
      ? ["⏳", t("moments.loading")]
      : query.isError
        ? ["⚠️", t("moments.loadError")]
        : !query.data?.unlocked
          ? ["🔒", t("moments.lockedTitle")]
          : count === 0
            ? ["🌤️", t("moments.emptyTitle")]
            : [null, t("moments.count", { count })];
  return (
    <StatusPill
      testID="moments-status"
      tone="surface"
      icon={
        emoji ? (
          <Text className="text-xs">{emoji}</Text>
        ) : (
          <CameraIcon size={14} color={colors.ink} />
        )
      }
      label={label}
      onPress={onPress}
    />
  );
}
