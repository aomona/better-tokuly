import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  Map as MapLibre,
  Marker,
} from "@maplibre/maplibre-react-native";
import { router, useFocusEffect } from "expo-router";
import {
  Camera as CameraIcon,
  ChevronLeft,
  ChevronRight,
  Ellipsis,
  Ghost,
  LocateFixed,
  Users,
  X,
} from "lucide-react-native";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import {
  BackHandler,
  Keyboard,
  KeyboardAvoidingView,
  Pressable,
  ScrollView,
  Text,
  View,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Avatar } from "#/components/avatar";
import { IconButton } from "#/components/icon-button";
import { Tabs } from "#/components/tabs";
import { useMapStyle } from "#/lib/map-style";
import { type Colors, sticker, useTheme } from "#/lib/theme";
import { useNow } from "./clock";
import { boundsOf, type Crowd, crowdsAt } from "./crowds";
import { friendName, useFriendsById, useGhostSettings } from "./data";
import { FriendCard } from "./friend-card";
import { FriendList } from "./friend-list";
import { CrowdPin, FriendPin, OwnDot } from "./friend-pin";
import { GhostPanel, ghostChipText } from "./ghost";
import { useLocations } from "./locations-store";
import { FriendCarousel, MapTitle } from "./map-hud";
import { useMapMoments } from "./moments-data";
import { MomentMapPanel } from "./moments-layer";
import { useSharing, useSharingState } from "./sharing";
import { SharingCard } from "./sharing-card";

/** Tokyo, until this device or a friend says where to look. */
const DEFAULT_CENTER: [number, number] = [139.7006, 35.6595];
const DEFAULT_ZOOM = 11;

type ListPanel = { kind: "list"; memberIds?: string[] };

type Panel =
  | { kind: "friend"; userId: string; fromList?: ListPanel }
  | { kind: "moment"; momentId: string }
  | ListPanel
  | { kind: "moments" }
  | { kind: "ghost" }
  | { kind: "sharing" }
  | { kind: "more" }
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
  const { t: mobile } = useTranslation("mobile");
  const theme = useTheme();
  const insets = useSafeAreaInsets();
  const overlayBottom = insets.bottom + 76;
  const camera = useRef<CameraRef>(null);
  const now = useNow();
  const friends = useFriendsById();
  const locations = useLocations((state) => state.friends);
  const online = useLocations((state) => state.online);
  const own = useLocations((state) => state.own);
  const { data: ghost } = useGhostSettings();
  const [panel, setPanel] = useState<Panel>(null);
  const [friendSearch, setFriendSearch] = useState("");
  const [mapSize, setMapSize] = useState({ width: 0, height: 0 });
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const [mapView, setMapView] = useState({ center: DEFAULT_CENTER, zoom: DEFAULT_ZOOM });
  const [layer, setLayer] = useState<"friends" | "moments">("friends");
  const momentsQuery = useMapMoments(layer === "moments");

  const closePanel = useCallback(() => {
    Keyboard.dismiss();
    setPanel(null);
  }, []);
  const backPanel = useCallback(() => {
    Keyboard.dismiss();
    setPanel((current) => (current?.kind === "friend" ? (current.fromList ?? null) : null));
  }, []);
  useFocusEffect(
    useCallback(() => {
      if (!panel) return;
      const subscription = BackHandler.addEventListener("hardwareBackPress", () => {
        backPanel();
        return true;
      });
      return () => subscription.remove();
    }, [backPanel, panel]),
  );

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

  const focus = (lng: number, lat: number, withSheet = false) =>
    camera.current?.easeTo({
      center: [lng, lat],
      zoom: 15,
      duration: 600,
      padding: { top: 0, right: 0, bottom: withSheet ? mapSize.height / 2 : 0, left: 0 },
    });
  const openFriend = (userId: string, fromList?: ListPanel) => {
    Keyboard.dismiss();
    setLayer("friends");
    setPanel({ kind: "friend", userId, fromList });
    const position = locations[userId]?.position;
    if (position) focus(position.lng, position.lat, true);
  };
  const openList = (crowd?: Crowd) => {
    setFriendSearch("");
    setPanel({ kind: "list", memberIds: crowd?.members.map((member) => member.userId) });
  };
  // A stack opens by zooming until its faces part; friends in the very same place are listed instead.
  const openCrowd = (crowd: Crowd) => {
    if (crowd.partsAt === Number.POSITIVE_INFINITY) openList(crowd);
    else {
      camera.current?.fitBounds(boundsOf(crowd), {
        padding: { top: 160, right: 80, bottom: 320, left: 80 },
        duration: 600,
      });
    }
  };

  const showEveryone = () => {
    const points: { lng: number; lat: number }[] = pins.flatMap(({ position }) =>
      position ? [position] : [],
    );
    if (own) points.push(own);
    if (points.length === 0) return;
    const west = Math.min(...points.map(({ lng }) => lng));
    const east = Math.max(...points.map(({ lng }) => lng));
    const south = Math.min(...points.map(({ lat }) => lat));
    const north = Math.max(...points.map(({ lat }) => lat));
    if (west === east && south === north) {
      focus(west, south);
      return;
    }
    // Leave room for the tall markers, status controls and bottom toolbar.
    const side = Math.min(48, mapSize.width / 6);
    const vertical = Math.min(104, mapSize.height / 3);
    camera.current?.fitBounds([west, south, east, north], {
      padding: {
        top: vertical,
        right: side,
        bottom: Math.min(overlayBottom + 84, mapSize.height / 3),
        left: side,
      },
      duration: 600,
    });
  };

  const panelTitle = {
    friend:
      panel?.kind === "friend" && friends[panel.userId]?.user
        ? friendName(friends[panel.userId])
        : t("friend.gone"),
    list: t("list.title"),
    moments: t("moments.layer"),
    moment: t("moments.layer"),
    ghost: t("ghost.title"),
    sharing: mobile("map.sharingTitle"),
    more: t("controls.more"),
  };
  const listMemberIds = panel?.kind === "list" ? panel.memberIds : undefined;
  const panelUser = panel?.kind === "friend" ? friends[panel.userId]?.user : undefined;
  const listSubtitle =
    panel?.kind === "list" && !listMemberIds && Object.keys(friends).length > 0
      ? t("list.count", { shown: pins.length, total: Object.keys(friends).length })
      : undefined;

  return (
    <View
      className="flex-1 bg-bg"
      testID="map-screen"
      onLayout={({ nativeEvent: { layout } }) =>
        setMapSize({ width: layout.width, height: layout.height })
      }
    >
      <MapLibre
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        attribution
        attributionPosition={{ bottom: overlayBottom, left: 8 }}
        logo={false}
        compass={false}
        onPress={closePanel}
        // Quarter steps: the stacks are worked out again when the zoom moved enough to matter.
        onRegionIsChanging={(event) => setZoom(Math.round(event.nativeEvent.zoom * 4) / 4)}
        onRegionDidChange={({ nativeEvent: view }) => {
          setZoom(Math.round(view.zoom * 4) / 4);
          setMapView({ center: view.center, zoom: view.zoom });
        }}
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
              focus(moment.location.lng, moment.location.lat, true);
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
        className="absolute items-stretch gap-2"
        style={{ top: insets.top + 12, left: insets.left + 16, right: insets.right + 80 }}
      >
        <MapTitle center={mapView.center} zoom={mapView.zoom} />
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
        className="absolute gap-2"
        style={{ top: insets.top + 12, right: insets.right + 16 }}
        accessibilityRole="toolbar"
        accessibilityLabel={t("controls.label")}
      >
        <MapAction
          testID="map-friend-list"
          label={t("list.title")}
          icon={<Users size={20} color={theme.colors.ink} />}
          onPress={() => openList()}
        />
        <MapAction
          testID="map-recenter"
          label={t("recenter")}
          icon={<LocateFixed size={20} color={theme.colors.ink} />}
          disabled={!own}
          onPress={() => own && focus(own.lng, own.lat)}
        />
        <MapAction
          testID="map-show-everyone"
          label={t("showEveryone")}
          icon={<Text className="text-lg">🌏</Text>}
          disabled={!own && pins.length === 0}
          onPress={() => {
            setLayer("friends");
            closePanel();
            showEveryone();
          }}
        />
        <MapAction
          testID="map-ghost"
          label={t("ghost.title")}
          icon={<Ghost size={20} color={ghostChip ? theme.colors["on-brand"] : theme.colors.ink} />}
          active={Boolean(ghostChip)}
          onPress={() => setPanel({ kind: "ghost" })}
        />
        <MapAction
          testID="map-more"
          label={t("controls.more")}
          icon={<Ellipsis size={20} color={theme.colors.ink} />}
          onPress={() => setPanel({ kind: "more" })}
        />
      </View>

      {!panel && layer === "friends" && (
        <View
          pointerEvents="box-none"
          className="absolute inset-x-0"
          style={{ bottom: overlayBottom }}
        >
          <FriendCarousel
            friends={friends}
            pins={pins}
            online={online}
            ghost={ghost}
            now={now}
            onPick={openFriend}
          />
        </View>
      )}

      {panel && (
        <KeyboardAvoidingView
          behavior="padding"
          enabled={panel.kind === "list"}
          pointerEvents="box-none"
          className="absolute inset-x-0 top-0 justify-end"
          style={{ bottom: overlayBottom }}
        >
          <View
            pointerEvents="box-none"
            className="shrink pb-2"
            style={{ marginLeft: insets.left + 8, marginRight: insets.right + 8 }}
          >
            <Sheet
              key={panel.kind}
              title={panelTitle[panel.kind]}
              subtitle={panelUser ? `@${panelUser.handle}` : listSubtitle}
              leading={
                panelUser && (
                  <Pressable
                    testID="friend-card-profile"
                    accessibilityRole="link"
                    accessibilityLabel={`${panelTitle.friend} · ${t("actions.profile")}`}
                    onPress={() =>
                      router.push({ pathname: "/u/[handle]", params: { handle: panelUser.handle } })
                    }
                    className="active:opacity-70"
                  >
                    <Avatar
                      user={panelUser}
                      size="md"
                      outlined
                      online={Boolean(online[panelUser.id])}
                    />
                  </Pressable>
                )
              }
              maxHeight={Math.min(480, mapSize.height * 0.52 || 400)}
              onBack={panel.kind === "friend" && panel.fromList ? backPanel : undefined}
              onClose={closePanel}
            >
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
                  now={now}
                />
              ) : panel.kind === "list" ? (
                <FriendList
                  friends={friends}
                  locations={
                    listMemberIds
                      ? pins.filter(({ userId }) => listMemberIds.includes(userId))
                      : pins
                  }
                  online={online}
                  now={now}
                  ghost={ghost}
                  includeUnlocated={!listMemberIds}
                  search={friendSearch}
                  onSearch={setFriendSearch}
                  onPick={(userId) => openFriend(userId, panel)}
                />
              ) : panel.kind === "ghost" ? (
                <GhostPanel now={now} />
              ) : panel.kind === "sharing" ? (
                <SharingCard />
              ) : (
                <View className="gap-3">
                  <Tabs
                    testID="map-layer"
                    value={layer}
                    onChange={(next) => {
                      setLayer(next);
                      closePanel();
                    }}
                    items={[
                      { value: "friends", label: t("moments.friendsLayer"), badge: pins.length },
                      { value: "moments", label: t("moments.layer") },
                    ]}
                  />
                  <Pressable
                    className="min-h-12 flex-row items-center justify-between rounded-control px-3 active:bg-surface-2"
                    accessibilityRole="button"
                    onPress={() => setPanel({ kind: "sharing" })}
                  >
                    <Text className="font-bold text-ink">{mobile("map.sharingTitle")}</Text>
                    <ChevronRight size={18} color={theme.colors["ink-soft"]} />
                  </Pressable>
                </View>
              )}
            </Sheet>
          </View>
        </KeyboardAvoidingView>
      )}
    </View>
  );
}

function MapAction({
  label,
  icon,
  onPress,
  testID,
  disabled = false,
  active = false,
}: {
  label: string;
  icon: React.ReactNode;
  onPress(): void;
  testID: string;
  disabled?: boolean;
  active?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      className={`size-12 items-center justify-center rounded-full active:opacity-80 ${active ? "bg-brand" : "bg-surface/85"} ${disabled ? "opacity-50" : ""}`}
      style={sticker(colors, "sm")}
    >
      {icon}
    </Pressable>
  );
}

/** Keep the sheet controls reachable while its content scrolls. */
function Sheet({
  title,
  subtitle,
  leading,
  maxHeight,
  onBack,
  onClose,
  children,
}: {
  title: string;
  subtitle?: string;
  leading?: React.ReactNode;
  maxHeight: number;
  onBack?(): void;
  onClose(): void;
  children: React.ReactNode;
}) {
  const { colors } = useTheme();
  const { t } = useTranslation("common");
  return (
    <View
      className="shrink rounded-[32px] bg-surface/95"
      style={[sticker(colors), { maxHeight }]}
      testID="map-sheet"
    >
      <View className="min-h-14 flex-row items-center gap-1 px-3 pt-2">
        {onBack && (
          <IconButton
            testID="map-sheet-back"
            label={t("actions.back")}
            icon={<ChevronLeft size={20} color={colors.ink} />}
            onPress={onBack}
          />
        )}
        {leading}
        <View className="min-w-0 flex-1 px-2">
          <Text accessibilityRole="header" className="text-lg font-black text-ink">
            {title}
          </Text>
          {subtitle && <Text className="text-xs font-bold text-ink-soft">{subtitle}</Text>}
        </View>
        <IconButton
          testID="map-sheet-close"
          label={t("actions.close")}
          icon={<X size={20} color={colors.ink} />}
          onPress={onClose}
        />
      </View>
      <ScrollView
        className="shrink"
        contentContainerClassName="px-4 pb-4 pt-1"
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="on-drag"
      >
        {children}
      </ScrollView>
    </View>
  );
}

const PILL_TONES = {
  /** Something is on that changes what friends see (ghost mode). */
  ink: { box: "bg-ink", text: "text-surface", chevron: (c: Colors) => c.surface },
  /** A plain state. */
  surface: { box: "bg-surface", text: "text-ink", chevron: (c: Colors) => c["ink-soft"] },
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
      className={`min-h-11 max-w-full flex-row items-center gap-1.5 self-start rounded-full py-2 pr-2 pl-3 active:opacity-70 ${box}`}
      style={sticker(colors, "sm")}
    >
      {icon}
      <Text className={`shrink text-sm font-bold ${text}`}>{label}</Text>
      <ChevronRight size={14} color={chevron(colors)} />
    </Pressable>
  );
}

/** The Web map's sharing notice, with native consent and permissions behind its action. */
function SharingStatus({ onPress }: { onPress(): void }) {
  const { t } = useTranslation("map");
  const { t: mobile } = useTranslation("mobile");
  const { colors } = useTheme();
  const state = useSharingState();
  const stopOwed = useSharing((s) => s.stopOwed);
  if (state === "loading" || (!stopOwed && (state === "sharing" || state === "starting")))
    return null;
  const key = stopOwed ? "stopFailed" : state;
  const notice = {
    stopFailed: {
      icon: "⚠️",
      title: t("sharing.stopFailed.title"),
      body: t("sharing.stopFailed.body"),
      action: t("sharing.tellAgain"),
    },
    needsConsent: {
      icon: "📍",
      title: t("sharing.needsPermission.title"),
      body: t("sharing.needsPermission.body"),
      action: t("sharing.turnOn"),
    },
    stopped: {
      icon: "⏸️",
      title: mobile("sharing.stopped.title"),
      body: mobile("sharing.stopped.body"),
      action: t("sharing.resume"),
    },
    blocked: {
      icon: "🚫",
      title: mobile("sharing.blocked.title"),
      body: mobile("sharing.blocked.body"),
      action: mobile("map.sharingTitle"),
    },
    servicesOff: {
      icon: "🚫",
      title: mobile("sharing.servicesOff.title"),
      body: mobile("sharing.servicesOff.body"),
      action: null,
    },
    sharing: null,
    starting: null,
  }[key];
  if (!notice) return null;
  return (
    <Pressable
      testID={`sharing-status-${key}`}
      accessibilityRole={notice.action ? "button" : undefined}
      onPress={notice.action ? onPress : undefined}
      className={`flex-row flex-wrap items-center gap-x-2 gap-y-1.5 rounded-control px-3 py-2 ${stopOwed ? "bg-danger" : "bg-surface/90"}`}
      style={sticker(colors, "sm")}
    >
      <Text className="text-lg">{notice.icon}</Text>
      <View className="min-w-[130px] flex-1">
        <Text className={`text-sm font-black ${stopOwed ? "text-white" : "text-ink"}`}>
          {notice.title}
        </Text>
        <Text className={`text-xs font-bold ${stopOwed ? "text-white" : "text-ink-soft"}`}>
          {notice.body}
        </Text>
      </View>
      {notice.action && (
        <View
          className="ml-auto min-h-9 justify-center rounded-full bg-lime px-3"
          style={sticker(colors, "sm")}
        >
          <Text className="text-xs font-black text-[#17122b]">{notice.action}</Text>
        </View>
      )}
    </Pressable>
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
