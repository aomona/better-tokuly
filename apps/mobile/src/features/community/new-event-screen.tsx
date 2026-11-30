import { useMutation, useQueryClient } from "@tanstack/react-query";
import {
  communityKeys,
  type EventDraft,
  eventDraftReady,
  eventFields,
  newEventDraft,
} from "@tokuly/core/community";
import { DEFAULT_TIME_ZONE } from "@tokuly/core/format";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, View } from "react-native";
import { Button } from "#/components/button";
import { SwitchRow } from "#/components/form-rows";
import { Page, Section, Spinner } from "#/components/page";
import { TextField } from "#/components/text-field";
import { useMe } from "#/features/session/store";
import { errorMessage } from "#/lib/errors";
import { asAccount, eventClient, NS, useCommunity } from "./data";

/**
 * `/g/<handle>/new-event`: a new event of the community — its name, when
 * (typed on the account's clock), online or where, how many may come, and
 * what it is about. Its page opens once it is made. The draft and the
 * request are `@tokuly/core/community`'s, as on the web; a cover picture
 * and a pin on the map are set on the web.
 */
export function NewEventScreen({ handle }: { handle: string }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const c = useCommunity(handle).data;
  const zone = useMe()?.timeZone || DEFAULT_TIME_ZONE;
  const [draft, setDraft] = useState<EventDraft>(() => newEventDraft(Date.now(), zone));
  const update = (patch: Partial<EventDraft>) => setDraft({ ...draft, ...patch });
  const save = useMutation({
    mutationFn: () =>
      asAccount(async () => {
        const answer = await eventClient().createEvent({
          communityId: c?.id ?? "",
          ...eventFields(draft, zone),
          online: draft.online,
          coverAssetId: "",
        });
        return answer.event;
      }),
    onSuccess: (event) => {
      if (!event || !c) return;
      queryClient.setQueryData(communityKeys.event(event.id), event);
      void queryClient.invalidateQueries({ queryKey: communityKeys.eventLists(c.id) });
      void queryClient.invalidateQueries({ queryKey: communityKeys.myEvents });
      router.replace(`/g/${c.handle}/e/${event.id}`);
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });
  if (!c) return <Spinner />;
  const half = (children: React.ReactNode) => <View className="flex-1">{children}</View>;
  return (
    <Page testID="new-event">
      <TextField
        testID="event-title"
        label={t("event.form.name")}
        placeholder={t("event.form.namePlaceholder")}
        value={draft.title}
        maxLength={100}
        onChangeText={(title) => update({ title })}
      />
      <View className="flex-row gap-3">
        {half(
          <TextField
            testID="event-date"
            label={t("event.form.date")}
            value={draft.date}
            placeholder="2026-12-01"
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            onChangeText={(date) => update({ date })}
          />,
        )}
        {half(
          <TextField
            testID="event-time"
            label={t("event.form.time")}
            value={draft.time}
            placeholder="18:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={(time) => update({ time })}
          />,
        )}
      </View>
      <View className="flex-row gap-3">
        {half(
          <TextField
            testID="event-end-date"
            label={t("event.form.endDate")}
            value={draft.endDate}
            placeholder={draft.date}
            keyboardType="numbers-and-punctuation"
            maxLength={10}
            onChangeText={(endDate) => update({ endDate })}
          />,
        )}
        {half(
          <TextField
            testID="event-end-time"
            label={t("event.form.endTime")}
            hint={t("event.form.endHint")}
            value={draft.endTime}
            placeholder="20:00"
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            onChangeText={(endTime) => update({ endTime })}
          />,
        )}
      </View>
      <Section>
        <SwitchRow
          testID="event-online"
          label={t("event.form.online")}
          hint={t("event.form.onlineHint")}
          value={draft.online}
          onChange={(online) => update({ online })}
        />
      </Section>
      {draft.online ? (
        <TextField
          testID="event-online-url"
          label={t("event.form.url")}
          value={draft.onlineUrl}
          placeholder="https://"
          autoCapitalize="none"
          keyboardType="url"
          onChangeText={(onlineUrl) => update({ onlineUrl })}
        />
      ) : (
        <>
          <TextField
            testID="event-place"
            label={t("event.form.place")}
            placeholder={t("event.form.placePlaceholder")}
            value={draft.placeName}
            onChangeText={(placeName) => update({ placeName })}
          />
          <TextField
            testID="event-address"
            label={t("event.form.address")}
            value={draft.address}
            onChangeText={(address) => update({ address })}
          />
        </>
      )}
      <TextField
        testID="event-capacity"
        label={t("event.form.capacity")}
        hint={t("event.form.capacityHint")}
        value={draft.capacity}
        keyboardType="number-pad"
        maxLength={5}
        onChangeText={(capacity) => update({ capacity: capacity.replace(/\D/g, "") })}
      />
      <TextField
        testID="event-description"
        label={t("event.form.description")}
        value={draft.description}
        multiline
        onChangeText={(description) => update({ description })}
      />
      <Button
        testID="event-save"
        block
        size="lg"
        loading={save.isPending}
        disabled={!eventDraftReady(draft, zone)}
        onPress={() => save.mutate()}
      >
        {t("event.create")}
      </Button>
    </Page>
  );
}
