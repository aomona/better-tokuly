import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { common } from "@tokuly/api";
import { createRoomRequest, newRoomForm, refreshSchool, roomFormValid } from "@tokuly/core/school";
import { router } from "expo-router";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Text } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Page, Row, Section } from "#/components/page";
import { FriendPicker } from "#/features/friends/friend-picker";
import { errorMessage } from "#/lib/errors";
import { asAccount, NS, roomClient } from "./data";
import { RoomFormFields } from "./room-form";
import { takeSession } from "./session";
import { SubjectChoice } from "./subject-choice";

/**
 * `/school/new-room`: opens a study room, with what the host studies and the
 * friends invited right away. The host is in it at once; its timer waits for them.
 */
export function NewRoomScreen() {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const [form, setForm] = useState(newRoomForm);
  const [subjectId, setSubjectId] = useState("");
  const [invitees, setInvitees] = useState<common.UserSummary[]>([]);
  const [picking, setPicking] = useState(false);
  const create = useMutation({
    mutationFn: () =>
      asAccount(() =>
        roomClient().createStudyRoom(
          createRoomRequest(
            form,
            subjectId,
            invitees.map((user) => user.id),
          ),
        ),
      ),
    onSuccess: (response) => {
      if (!response) return;
      takeSession(response.session, { heartbeatSeconds: response.heartbeatIntervalSeconds });
      refreshSchool(queryClient, "rooms", "study");
      if (response.room) router.replace(`/school/room?roomId=${response.room.id}`);
      else router.back();
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: NS })),
  });

  return (
    <Page testID="new-room">
      <Text className="text-sm text-ink-soft">{t("rooms.createLead")}</Text>
      <RoomFormFields form={form} onChange={setForm} />
      <SubjectChoice testID="room-subject" value={subjectId} onChange={setSubjectId} />
      <Section title={t("rooms.inviteFriends")}>
        {invitees.map((user) => (
          <Row
            key={user.id}
            icon={<Avatar user={user} size="sm" />}
            label={user.displayName || `@${user.handle}`}
            onPress={() => setPicking(true)}
          />
        ))}
        <Row testID="room-invite" label={t("rooms.invite")} onPress={() => setPicking(true)} />
      </Section>
      <Button
        testID="room-create"
        size="lg"
        block
        loading={create.isPending}
        disabled={!roomFormValid(form)}
        onPress={() => create.mutate()}
      >
        {t("rooms.createAction")}
      </Button>
      <FriendPicker
        testID="room-friend"
        visible={picking}
        title={t("rooms.inviteFriends")}
        initial={invitees}
        confirmLabel={t("common:actions.done")}
        onConfirm={(chosen) => {
          setInvitees(chosen);
          setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </Page>
  );
}
