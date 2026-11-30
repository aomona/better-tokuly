import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type common, geo, maxItems } from "@tokuly/api";
import { historyKeys } from "@tokuly/core/history";
import { checkInWhere, nearbyPlaces, placeKeys } from "@tokuly/core/places";
import { router } from "expo-router";
import { Check, UserPlus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { ErrorNote, Page, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { FriendPicker } from "#/features/friends/friend-picker";
import { GazetteerCredit } from "#/features/history/parts";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { asAccount, isRecent, NS, placeClient, useDevicePosition, usePlace } from "./data";
import { PlaceBubble } from "./parts";

const MAX_MESSAGE = 200;
const MAX_TAGGED = maxItems(geo.CheckInRequestSchema, "withUserIds") ?? 20;

/**
 * `/places/<id>/check-in` and `/places/check-in`: "I'm here", at a place,
 * or — without one — where the phone is, with the places around it to pick
 * from. A few words and the friends who are along are optional. It reaches
 * the friends who see the account's precise location (the server applies
 * ghost mode).
 */
export function CheckInScreen({ placeId }: { placeId?: string }) {
  const { t } = useTranslation(NS);
  const query = usePlace(placeId ?? "");
  if (!placeId) return <CheckInForm />;
  if (query.isPending) return <Spinner />;
  const place = query.data?.place;
  if (!place) {
    return (
      <Page testID="check-in">
        <ErrorNote>{errorMessage(query.error, { namespace: NS })}</ErrorNote>
      </Page>
    );
  }
  return (
    <CheckInForm place={place}>
      <PlaceBubble place={place} size="lg" />
      <Text className="text-xl font-black text-ink">{place.name}</Text>
      <Text className="text-sm text-ink-soft">{t("checkIn.lead")}</Text>
    </CheckInForm>
  );
}

function CheckInForm({ place, children }: { place?: geo.Place; children?: React.ReactNode }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const [message, setMessage] = useState("");
  const [tagged, setTagged] = useState<common.UserSummary[]>([]);
  const [picking, setPicking] = useState(false);
  const [pickedPlaceId, setPickedPlaceId] = useState<string | null>(null);
  const here = useHere(!place);

  const where = checkInWhere(place?.id ?? pickedPlaceId, here.position);
  const checkIn = useMutation({
    mutationFn: () =>
      asAccount(() =>
        placeClient().checkIn({
          where,
          message: message.trim(),
          withUserIds: tagged.map((user) => user.id),
        }),
      ),
    onSuccess: (answer) => {
      if (!answer) return;
      void queryClient.invalidateQueries({ queryKey: placeKeys.all });
      void queryClient.invalidateQueries({ queryKey: historyKeys.all });
      Alert.alert(t("checkIn.done"));
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });

  return (
    <Page testID="check-in">
      {children}
      {!place && <HerePicker here={here} picked={pickedPlaceId} onPick={setPickedPlaceId} />}
      <TextField
        testID="check-in-message"
        label={t("checkIn.message")}
        placeholder={t("checkIn.messagePlaceholder")}
        value={message}
        maxLength={MAX_MESSAGE}
        onChangeText={setMessage}
      />
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("checkIn.with")}</Text>
        <View className="flex-row flex-wrap items-center gap-2">
          {tagged.map((user) => (
            <View
              key={user.id}
              className="flex-row items-center gap-1.5 rounded-full bg-brand-soft py-1 pr-3 pl-1"
            >
              <Avatar user={user} size="xs" />
              <Text numberOfLines={1} className="max-w-28 text-sm font-bold text-ink">
                {user.displayName}
              </Text>
            </View>
          ))}
          <Button
            testID="check-in-with"
            size="sm"
            variant="secondary"
            onPress={() => setPicking(true)}
            icon={<TagIcon />}
          >
            {t("checkIn.with")}
          </Button>
        </View>
      </View>
      <Text className="text-xs text-ink-faint">{t("checkIn.audience")}</Text>
      <Button
        testID="check-in-submit"
        variant="lime"
        block
        size="lg"
        // Every check-in is a visit of its own and is told to friends: one per opening.
        disabled={!where || checkIn.isSuccess}
        loading={checkIn.isPending}
        // Closing is this screen's own: once the person left it, the answer moves nothing.
        onPress={() =>
          checkIn.mutate(undefined, { onSuccess: (answer) => answer && router.back() })
        }
      >
        {t("checkIn.submit")}
      </Button>
      <FriendPicker
        testID="check-in-friend"
        visible={picking}
        title={t("checkIn.with")}
        initial={tagged}
        confirmLabel={t("common:actions.done")}
        onConfirm={(chosen) => {
          setTagged(chosen.slice(0, MAX_TAGGED));
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </Page>
  );
}

function TagIcon() {
  const { colors } = useTheme();
  return <UserPlus size={16} color={colors.ink} />;
}

/** Where the phone is, what the spot is called, and the places around it. */
function useHere(enabled: boolean) {
  const { i18n } = useTranslation(NS);
  // Asked again every minute: "here" is where the phone is now, not where it was.
  const position = useDevicePosition(enabled, 60_000);
  const at = isRecent(position.data) ? (position.data ?? null) : null;
  const area = useQuery({
    queryKey: at ? placeKeys.reverse(at, i18n.language) : ["geo", "reverse", "none"],
    queryFn: () => placeClient().reverseGeocode({ position: at!, language: i18n.language }),
    enabled: enabled && Boolean(at),
    staleTime: 10 * 60_000,
    retry: false,
  });
  const around = useQuery({
    queryKey: placeKeys.search("", at),
    queryFn: () => placeClient().searchPlaces({ query: "", near: at!, limit: 10 }),
    enabled: enabled && Boolean(at),
    staleTime: 60_000,
    retry: false,
  });
  return {
    pending: position.isPending,
    refreshing: position.isFetching,
    retry: () => void position.refetch(),
    position: at,
    areaName: area.data?.result?.name ?? "",
    nearby: at ? nearbyPlaces(around.data?.results ?? [], at) : [],
  };
}

/** The spot itself, or one of the places around it. */
function HerePicker({
  here,
  picked,
  onPick,
}: {
  here: ReturnType<typeof useHere>;
  picked: string | null;
  onPick(placeId: string | null): void;
}) {
  const { t } = useTranslation(NS);
  if (here.pending) return <Spinner />;
  if (!here.position)
    return (
      <View className="gap-2">
        <ErrorNote>{t("mobile:places.noRecentPosition")}</ErrorNote>
        <Button
          testID="check-in-retry-position"
          variant="secondary"
          loading={here.refreshing}
          onPress={here.retry}
        >
          {t("common:actions.retry")}
        </Button>
      </View>
    );
  const choices = [
    {
      id: null,
      emoji: "📍",
      label: here.areaName ? t("checkIn.hereNamed", { name: here.areaName }) : t("checkIn.here"),
    },
    ...here.nearby.map((place) => ({
      id: place.id,
      emoji: place.emoji || "📍",
      label: place.name,
    })),
  ];
  return (
    <View className="gap-1.5">
      <Text className="px-1 text-sm font-bold text-ink-soft">{t("checkIn.where")}</Text>
      <View accessibilityRole="radiogroup" className="gap-1.5">
        {choices.map((choice) => (
          <Choice
            key={choice.id ?? "here"}
            testID={`check-in-where-${choice.id ?? "here"}`}
            selected={picked === choice.id}
            emoji={choice.emoji}
            label={choice.label}
            onPress={() => onPick(choice.id)}
          />
        ))}
      </View>
      {here.areaName ? <GazetteerCredit /> : null}
    </View>
  );
}

function Choice({
  testID,
  selected,
  emoji,
  label,
  onPress,
}: {
  testID: string;
  selected: boolean;
  emoji: string;
  label: string;
  onPress(): void;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`flex-row items-center gap-3 rounded-2xl border-2 px-3 py-2.5 ${selected ? "border-ink bg-brand-soft" : "border-transparent bg-surface-2"}`}
    >
      <Text className="text-xl">{emoji}</Text>
      <Text numberOfLines={1} className="flex-1 font-bold text-ink">
        {label}
      </Text>
      {selected && <Check size={18} color={colors.brand} />}
    </Pressable>
  );
}
