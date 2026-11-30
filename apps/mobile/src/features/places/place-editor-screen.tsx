import {
  Camera,
  type CameraRef,
  GeoJSONSource,
  Layer,
  Map as MapLibre,
} from "@maplibre/maplibre-react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { media } from "@tokuly/api";
import { circleRing } from "@tokuly/core/map";
import {
  CATEGORIES,
  DEFAULT_CENTER,
  draftCenter,
  EMOJI_CHOICES,
  fixedPrivate,
  LABEL_ORDER,
  LABELS,
  type LatLng,
  labelFromKey,
  labelMeta,
  newPlaceForm,
  type PlaceForm,
  placeFormOf,
  placeFormValid,
  placeKeys,
  placeRequest,
  RADIUS,
  VISIBILITIES,
  visibilityKey,
  withLabel,
  zoomForRadius,
} from "@tokuly/core/places";
import * as ImagePicker from "expo-image-picker";
import { router, useLocalSearchParams } from "expo-router";
import { ImagePlus, LocateFixed, Minus, Plus } from "lucide-react-native";
import { useRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Image, Pressable, ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { ChoiceRow } from "#/components/form-rows";
import { IconButton } from "#/components/icon-button";
import { EmptyState, Page, Section, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { GazetteerCredit } from "#/features/history/parts";
import { fromPicker } from "#/features/media/pick";
import { errorMessage } from "#/lib/errors";
import { useMapStyle } from "#/lib/map-style";
import { INK_ON_BRIGHT, sticker, useTheme } from "#/lib/theme";
import { uploadAndProcess } from "#/lib/upload";
import { currentPosition } from "#/platform/location";
import { asAccount, NS, placeClient, usePlace } from "./data";

const NO_CATEGORY = "none";

/** The device's position once, for a new place's pin (`null` when it has none to give). */
async function devicePosition(): Promise<LatLng | null> {
  const fix = await currentPosition();
  return fix ? { lat: fix.lat, lng: fix.lng } : null;
}

/**
 * `/places/new`: a new place, pin first. A suggestion or a search hit
 * gives it a spot, a name or a kind (`lat`, `lng`, `name`, `label`);
 * without a spot the pin starts where the phone is.
 */
export function NewPlaceScreen() {
  const { t } = useTranslation(NS);
  const params = useLocalSearchParams<{
    lat?: string;
    lng?: string;
    name?: string;
    label?: string;
  }>();
  const draft = {
    lat: params.lat ? Number(params.lat) : undefined,
    lng: params.lng ? Number(params.lng) : undefined,
    name: params.name || undefined,
    label: params.label ? labelFromKey(params.label) : undefined,
  };
  const given = draftCenter(draft);
  const here = useQuery({
    queryKey: ["geo", "device-position"],
    queryFn: devicePosition,
    enabled: !given,
    staleTime: 30_000,
    retry: false,
  });
  if (!given && here.isPending) return <Spinner />;
  return (
    <PlaceEditor
      initial={newPlaceForm(draft, given ?? here.data ?? DEFAULT_CENTER, (label) =>
        t(`labels.${labelMeta(label).key}`),
      )}
    />
  );
}

/** `/places/<id>/edit`: change a place of mine. */
export function EditPlaceScreen({ placeId }: { placeId: string }) {
  const { t } = useTranslation(NS);
  const query = usePlace(placeId);
  const place = query.data?.place;
  const initial = place && placeFormOf(place);
  if (query.isPending) return <Spinner />;
  if (!place || !initial) {
    return (
      <Page testID="place-editor">
        <EmptyState emoji="🧭" title={t("place.notFound")} />
      </Page>
    );
  }
  return <PlaceEditor placeId={placeId} initial={initial} />;
}

function PlaceEditor({ placeId, initial }: { placeId?: string; initial: PlaceForm }) {
  const { t, i18n } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [form, setForm] = useState(initial);
  const [uploading, setUploading] = useState(false);
  const set = (change: Partial<PlaceForm>) => setForm((current) => ({ ...current, ...change }));
  const isFixedPrivate = fixedPrivate(form);

  const area = useQuery({
    queryKey: placeKeys.reverse(form.center, i18n.language),
    queryFn: () => placeClient().reverseGeocode({ position: form.center, language: i18n.language }),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const areaName = [area.data?.result?.name, area.data?.result?.region]
    .filter((part, index, all) => part && all.indexOf(part) === index)
    .join("・");

  const save = useMutation({
    mutationFn: () =>
      asAccount(async () => {
        const shared = placeRequest(form);
        if (placeId)
          return (
            await placeClient().updatePlace({ placeId, ...shared, photoAssetId: form.photoAssetId })
          ).place;
        return (
          await placeClient().createPlace({ ...shared, photoAssetId: form.photoAssetId ?? "" })
        ).place;
      }),
    onSuccess: async (place) => {
      if (!place) return;
      await queryClient.invalidateQueries({ queryKey: placeKeys.all });
      Alert.alert(placeId ? t("editor.updated") : t("editor.created"));
      router.replace(`/places/${place.id}`);
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });

  const pickPhoto = async () => {
    const permission = await fromPicker(ImagePicker.requestMediaLibraryPermissionsAsync);
    if (!permission.granted) return;
    const picked = await fromPicker(() =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        quality: 0.9,
        exif: false,
        preferredAssetRepresentationMode:
          ImagePicker.UIImagePickerPreferredAssetRepresentationMode.Compatible,
      }),
    );
    const image = picked.canceled ? undefined : picked.assets[0];
    if (!image) return;
    setUploading(true);
    try {
      const asset = await uploadAndProcess(
        {
          uri: image.uri,
          name: image.fileName ?? "place.jpg",
          type: image.mimeType ?? "image/jpeg",
        },
        { purpose: media.AssetPurpose.PLACE_PHOTO },
      );
      set({ photoAssetId: asset.id, photoUrl: image.uri });
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: NS }));
    } finally {
      setUploading(false);
    }
  };

  const radiusBy = (step: number) =>
    set({ radius: Math.min(RADIUS.max, Math.max(RADIUS.min, form.radius + step)) });

  return (
    <Page testID="place-editor">
      <EditorMap form={form} onMove={(center) => set({ center })} />
      <Text className="px-1 text-sm font-bold text-ink-soft">{t("mobile:places.pinHint")}</Text>
      {areaName ? (
        <View className="px-1">
          <Text testID="place-area" className="text-sm font-bold text-ink">
            📍 {areaName}
          </Text>
          <GazetteerCredit />
        </View>
      ) : null}

      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("editor.kind")}</Text>
        <View className="flex-row gap-2" accessibilityRole="radiogroup">
          {LABEL_ORDER.map((label) => {
            const meta = LABELS[label];
            const selected = form.label === label;
            return (
              <Pressable
                key={meta.key}
                testID={`place-kind-${meta.key}`}
                accessibilityRole="radio"
                accessibilityState={{ selected }}
                onPress={() => setForm((current) => withLabel(current, label))}
                className={`flex-1 items-center gap-1 rounded-2xl border-2 px-1 py-2.5 ${selected ? `border-ink ${meta.tint}` : "border-line bg-surface"}`}
              >
                <Text className="text-2xl">{meta.emoji}</Text>
                <Text
                  className={`text-xs font-black ${selected ? "" : "text-ink-soft"}`}
                  style={selected ? { color: INK_ON_BRIGHT } : undefined}
                >
                  {t(`labels.${meta.key}`)}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      <TextField
        testID="place-name"
        label={t("editor.name")}
        placeholder={t("editor.namePlaceholder")}
        value={form.name}
        maxLength={60}
        onChangeText={(name) => set({ name })}
      />

      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("editor.icon")}</Text>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          <View className="flex-row gap-1.5 px-1">
            {(EMOJI_CHOICES.includes(form.emoji) || !form.emoji
              ? EMOJI_CHOICES
              : [form.emoji, ...EMOJI_CHOICES]
            ).map((emoji) => (
              <Pressable
                key={emoji}
                accessibilityRole="radio"
                accessibilityLabel={emoji}
                accessibilityState={{ selected: form.emoji === emoji }}
                onPress={() => set({ emoji })}
                className={`size-11 items-center justify-center rounded-xl border-2 ${form.emoji === emoji ? "border-ink bg-lime" : "border-transparent bg-surface-2"}`}
              >
                <Text className="text-xl">{emoji}</Text>
              </Pressable>
            ))}
          </View>
        </ScrollView>
      </View>

      <View className="gap-1.5">
        <View className="flex-row items-center justify-between px-1">
          <Text className="text-sm font-bold text-ink-soft">{t("editor.radius")}</Text>
          <View className="flex-row items-center gap-2">
            <IconButton
              testID="place-radius-less"
              label={`${t("editor.radius")} −${RADIUS.step} m`}
              icon={<Minus size={18} color={colors.ink} />}
              onPress={() => radiusBy(form.radius > 200 ? -100 : -RADIUS.step)}
            />
            <Text
              testID="place-radius"
              className="w-20 text-center font-black text-ink"
              style={{ fontVariant: ["tabular-nums"] }}
            >
              {form.radius} m
            </Text>
            <IconButton
              testID="place-radius-more"
              label={`${t("editor.radius")} +${RADIUS.step} m`}
              icon={<Plus size={18} color={colors.ink} />}
              onPress={() => radiusBy(form.radius >= 200 ? 100 : RADIUS.step)}
            />
          </View>
        </View>
        <Text className="px-1 text-xs text-ink-faint">{t("editor.radiusHint")}</Text>
      </View>

      <Section>
        {isFixedPrivate ? (
          <View
            testID="place-visibility"
            className="min-h-14 gap-0.5 border-b border-line px-4 py-3"
          >
            <Text className="text-base font-bold text-ink">
              {t("editor.visibility")} · {t("visibility.private")}
            </Text>
            <Text className="text-xs text-ink-soft">{t("editor.visibilityFixed")}</Text>
          </View>
        ) : (
          <ChoiceRow
            testID="place-visibility"
            label={t("editor.visibility")}
            value={visibilityKey(form.visibility)}
            choices={VISIBILITIES.map((entry) => ({
              value: entry.key,
              label: t(`visibility.${entry.key}`),
              hint: t(`visibility.${entry.key}Hint`),
            }))}
            onChange={(key) =>
              set({
                visibility:
                  VISIBILITIES.find((entry) => entry.key === key)?.value ?? form.visibility,
              })
            }
          />
        )}
        <ChoiceRow
          testID="place-category"
          label={t("editor.category")}
          value={form.category || NO_CATEGORY}
          choices={[
            { value: NO_CATEGORY, label: t("categories.none") },
            ...CATEGORIES.map((category) => ({
              value: category as string,
              label: t(`categories.${category}`),
            })),
            // A category set elsewhere (another client, an older version) stays selectable.
            ...(form.category && !(CATEGORIES as readonly string[]).includes(form.category)
              ? [{ value: form.category, label: form.category }]
              : []),
          ]}
          onChange={(category) => set({ category: category === NO_CATEGORY ? "" : category })}
        />
      </Section>

      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("editor.photo")}</Text>
        <View className="flex-row items-center gap-3">
          {form.photoUrl ? (
            <Image
              source={{ uri: form.photoUrl }}
              className="size-20 rounded-2xl"
              style={sticker(colors, "sm")}
            />
          ) : (
            <View className="size-20 items-center justify-center rounded-2xl border-2 border-dashed border-line">
              <ImagePlus size={24} color={colors["ink-faint"]} />
            </View>
          )}
          <View className="items-start gap-1">
            <Button
              testID="place-photo"
              variant="secondary"
              size="sm"
              loading={uploading}
              onPress={() => void pickPhoto()}
            >
              {form.photoUrl ? t("editor.photoChange") : t("editor.photoAdd")}
            </Button>
            {form.photoUrl && (
              <Button
                variant="ghost"
                size="sm"
                onPress={() => set({ photoAssetId: "", photoUrl: undefined })}
              >
                {t("editor.photoRemove")}
              </Button>
            )}
          </View>
        </View>
      </View>

      <Button
        testID="place-save"
        size="lg"
        block
        loading={save.isPending}
        disabled={!placeFormValid(form) || uploading}
        onPress={() => save.mutate()}
      >
        {placeId ? t("editor.save") : t("editor.create")}
      </Button>
    </Page>
  );
}

/**
 * The place's spot: the pin stays in the middle and the map moves under it;
 * the circle shows the radius. A button brings the map to the phone.
 */
function EditorMap({ form, onMove }: { form: PlaceForm; onMove(center: LatLng): void }) {
  const { t } = useTranslation(NS);
  const theme = useTheme();
  const mapStyle = useMapStyle();
  const camera = useRef<CameraRef>(null);
  const [locating, setLocating] = useState(false);
  const tint = theme.dark ? "#9a82ff" : "#7c5cff";
  const [start] = useState(form.center);

  const toDevice = async () => {
    setLocating(true);
    const position = await devicePosition();
    setLocating(false);
    if (!position) {
      Alert.alert(t("editor.noPosition"));
      return;
    }
    onMove(position);
    camera.current?.easeTo({ center: [position.lng, position.lat], duration: 600 });
  };

  return (
    <View className="h-72 overflow-hidden rounded-card" style={sticker(theme.colors)}>
      <MapLibre
        testID="place-map"
        style={{ flex: 1 }}
        mapStyle={mapStyle}
        logo={false}
        attribution={false}
        compass={false}
        touchRotate={false}
        touchPitch={false}
        onRegionDidChange={(event) => {
          const [lng, lat] = event.nativeEvent.center;
          if (event.nativeEvent.userInteraction) onMove({ lat, lng });
        }}
      >
        <Camera
          ref={camera}
          initialViewState={{ center: [start.lng, start.lat], zoom: zoomForRadius(form.radius) }}
        />
        <GeoJSONSource
          id="place-radius"
          data={{
            type: "Feature",
            properties: {},
            geometry: { type: "Polygon", coordinates: [circleRing(form.center, form.radius)] },
          }}
        >
          <Layer
            id="place-radius-fill"
            type="fill"
            paint={{ "fill-color": tint, "fill-opacity": 0.18 }}
          />
          <Layer
            id="place-radius-edge"
            type="line"
            paint={{ "line-color": tint, "line-width": 2.5, "line-dasharray": [2, 1.5] }}
          />
        </GeoJSONSource>
      </MapLibre>
      {/* The pin: its tip on the middle of the map. */}
      <View
        pointerEvents="none"
        className="absolute inset-0 items-center justify-center"
        accessible
        accessibilityRole="image"
        accessibilityLabel={t("editor.pin")}
      >
        <View className="mb-[86px] items-center">
          <View
            className={`size-14 items-center justify-center rounded-[20px] ${labelMeta(form.label).tint}`}
            style={sticker(theme.colors)}
          >
            <Text className="text-3xl">{form.emoji || labelMeta(form.label).emoji}</Text>
          </View>
          <View className="h-3 w-[3px] bg-ink" />
          <View className="size-2 rounded-full bg-ink" />
        </View>
      </View>
      <View className="absolute top-3 right-3">
        <IconButton
          testID="place-to-device"
          label={t("editor.toDevice")}
          icon={<LocateFixed size={20} color={theme.colors.ink} />}
          disabled={locating}
          onPress={() => void toDevice()}
        />
      </View>
      <Text className="absolute right-2 bottom-1 text-[10px] text-ink-soft">© OpenStreetMap</Text>
    </View>
  );
}
