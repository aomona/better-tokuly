import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { school } from "@tokuly/api";
import {
  refreshSchool,
  roomFormOf,
  roomFormValid,
  schoolKeys,
  updateRoomRequest,
} from "@tokuly/core/school";
import { X } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Sheet } from "#/components/sheet";
import { FriendPicker } from "#/features/friends/friend-picker";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";
import { asAccount, NS, roomClient } from "./data";
import { RoomFormFields } from "./room-form";

const fail = (error: unknown) => Alert.alert(errorMessage(error, { namespace: NS }));

/** Host: the room's title, audience, timer and size. */
export function RoomSettingsSheet({
  room,
  visible,
  onClose,
}: {
  room: school.StudyRoom;
  visible: boolean;
  onClose(): void;
}) {
  return (
    <Sheet visible={visible} onClose={onClose} testID="room-settings">
      {visible && <SettingsForm room={room} onDone={onClose} />}
    </Sheet>
  );
}

function SettingsForm({ room, onDone }: { room: school.StudyRoom; onDone(): void }) {
  const { t } = useTranslation(NS);
  const queryClient = useQueryClient();
  const [form, setForm] = useState(() => roomFormOf(room));
  const save = useMutation({
    mutationFn: () => asAccount(() => roomClient().updateStudyRoom(updateRoomRequest(room, form))),
    onSuccess: (response) => {
      if (!response) return;
      refreshSchool(queryClient, "rooms");
      onDone();
    },
    onError: fail,
  });
  return (
    <ScrollView contentContainerClassName="gap-4 pb-4" keyboardShouldPersistTaps="handled">
      <Text className="text-xl font-black text-ink">{t("rooms.settings")}</Text>
      <RoomFormFields form={form} onChange={setForm} />
      {form.mode !== roomFormOf(room).mode && (
        <Text className="rounded-2xl bg-surface-2 px-4 py-3 text-sm text-ink-soft">
          {t("rooms.modeChangeNote")}
        </Text>
      )}
      <Button
        testID="room-settings-save"
        block
        loading={save.isPending}
        disabled={!roomFormValid(form)}
        onPress={() => save.mutate()}
      >
        {t("common:actions.save")}
      </Button>
    </ScrollView>
  );
}

/** Host: who is invited (a tap takes an invitation back), and friends to invite. */
export function InviteSheet({
  room,
  visible,
  onClose,
}: {
  room: school.StudyRoom;
  visible: boolean;
  onClose(): void;
}) {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const [picking, setPicking] = useState(false);
  const reread = () => void queryClient.invalidateQueries({ queryKey: schoolKeys.room(room.id) });
  const invite = useMutation({
    mutationFn: (userIds: string[]) =>
      asAccount(() => roomClient().inviteToStudyRoom({ roomId: room.id, userIds })),
    onSuccess: (response, userIds) => {
      if (!response) return;
      setPicking(false);
      Alert.alert(t("rooms.invitedToast", { count: userIds.length }));
      reread();
    },
    onError: fail,
  });
  const uninvite = useMutation({
    mutationFn: (userId: string) =>
      asAccount(() => roomClient().uninviteFromStudyRoom({ roomId: room.id, userId })),
    onSuccess: reread,
    onError: fail,
  });
  const taken = [
    ...room.invitees.map((user) => user.id),
    ...room.members.flatMap((member) => (member.user ? [member.user.id] : [])),
  ];
  return (
    <>
      <Sheet visible={visible && !picking} onClose={onClose} testID="room-invitees">
        <View className="gap-4 pb-4">
          <View className="gap-0.5">
            <Text className="text-xl font-black text-ink">{t("rooms.invite")}</Text>
            <Text className="text-sm text-ink-soft">{t("rooms.inviteLead")}</Text>
          </View>
          {room.invitees.length > 0 && (
            <View className="gap-1.5">
              <Text className="px-1 text-sm font-bold text-ink-soft">{t("rooms.invitees")}</Text>
              <View className="flex-row flex-wrap gap-1.5">
                {room.invitees.map((user) => (
                  <Pressable
                    key={user.id}
                    testID={`room-uninvite-${user.handle}`}
                    accessibilityRole="button"
                    accessibilityLabel={t("rooms.uninvite", { name: user.displayName })}
                    onPress={() => uninvite.mutate(user.id)}
                    className="h-8 flex-row items-center gap-1.5 rounded-full bg-brand-soft pr-2 pl-1"
                  >
                    <Avatar user={user} size="xs" />
                    <Text numberOfLines={1} className="max-w-28 text-sm font-bold text-ink">
                      {user.displayName}
                    </Text>
                    <X size={14} color={colors["ink-soft"]} />
                  </Pressable>
                ))}
              </View>
            </View>
          )}
          <Button testID="room-invite-pick" block onPress={() => setPicking(true)}>
            {t("rooms.inviteFriends")}
          </Button>
        </View>
      </Sheet>
      <FriendPicker
        testID="room-friend"
        visible={visible && picking}
        title={t("rooms.invite")}
        lead={t("rooms.inviteLead")}
        initial={[]}
        taken={taken}
        confirmLabel={t("rooms.inviteAction")}
        busy={invite.isPending}
        onConfirm={(chosen) => {
          if (chosen.length > 0) invite.mutate(chosen.map((user) => user.id));
          else setPicking(false);
        }}
        onClose={() => setPicking(false)}
      />
    </>
  );
}
