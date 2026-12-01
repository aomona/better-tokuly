import type { common } from "@tokuly/api";
import { Check } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { Pressable, ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { useTheme } from "#/lib/theme";
import { useFriends } from "./data";

/**
 * Friends to invite, chosen from a list that rises from the bottom; people
 * already in (`taken`) are not offered. `testID` names its parts:
 * `<testID>-<handle>` for a friend, `<testID>-confirm`.
 */
export function FriendPicker({
  visible,
  testID,
  title,
  lead,
  initial,
  taken = [],
  confirmLabel,
  busy,
  single,
  onConfirm,
  onClose,
}: {
  visible: boolean;
  testID: string;
  title: string;
  lead?: string;
  initial: common.UserSummary[];
  taken?: string[];
  confirmLabel: string;
  busy?: boolean;
  /** One friend at most: a tap picks them instead of the one picked before. */
  single?: boolean;
  onConfirm(chosen: common.UserSummary[]): void;
  onClose(): void;
}) {
  const { t } = useTranslation("friends");
  const { colors } = useTheme();
  const [query, setQuery] = useState("");
  const [chosen, setChosen] = useState<common.UserSummary[] | null>(null);
  const picked = chosen ?? initial;
  const friends = useFriends(query.trim());
  useEffect(() => {
    if (!visible) {
      setChosen(null);
      setQuery("");
    }
  }, [visible]);
  const people = (friends.data?.friends ?? [])
    .flatMap((friend) => (friend.user ? [friend.user] : []))
    .filter((user) => !taken.includes(user.id));
  const toggle = (user: common.UserSummary) =>
    setChosen(
      picked.some((other) => other.id === user.id)
        ? picked.filter((other) => other.id !== user.id)
        : single
          ? [user]
          : [...picked, user],
    );
  const close = () => {
    setChosen(null);
    setQuery("");
    onClose();
  };

  return (
    <Sheet visible={visible} onClose={close} testID={testID}>
      <View className="max-h-[640px] flex-shrink gap-3 px-3 pt-1">
        <Text className="text-xl font-black text-ink">{title}</Text>
        {lead && <Text className="-mt-2 text-sm text-ink-soft">{lead}</Text>}
        <TextField
          testID={`${testID}-search`}
          label={t("search.placeholder")}
          value={query}
          onChangeText={setQuery}
          autoCapitalize="none"
        />
        <ScrollView className="max-h-80" keyboardShouldPersistTaps="handled">
          {friends.isPending ? (
            <Spinner />
          ) : people.length === 0 ? (
            <Text className="py-6 text-center text-sm text-ink-soft">
              {query ? t("search.empty") : t("list.empty")}
            </Text>
          ) : (
            people.map((user) => {
              const selected = picked.some((other) => other.id === user.id);
              return (
                <Pressable
                  key={user.id}
                  testID={`${testID}-${user.handle}`}
                  accessibilityRole={single ? "radio" : "checkbox"}
                  accessibilityState={single ? { selected } : { checked: selected }}
                  onPress={() => toggle(user)}
                  className={`flex-row items-center gap-3 rounded-2xl px-3 py-2 ${selected ? "bg-brand-soft" : "active:bg-surface-2"}`}
                >
                  <Avatar user={user} size="sm" />
                  <View className="flex-1">
                    <Text numberOfLines={1} className="font-black text-ink">
                      {user.displayName || `@${user.handle}`}
                    </Text>
                    <Text numberOfLines={1} className="text-xs text-ink-soft">
                      @{user.handle}
                    </Text>
                  </View>
                  {selected && <Check size={20} color={colors.brand} />}
                </Pressable>
              );
            })
          )}
        </ScrollView>
        <Button
          testID={`${testID}-confirm`}
          size="lg"
          block
          loading={busy}
          onPress={() => {
            onConfirm(picked);
          }}
        >
          {confirmLabel}
        </Button>
      </View>
    </Sheet>
  );
}
