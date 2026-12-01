import type { common } from "@tokuly/api";
import { Check, ListPlus, Plus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { Button } from "#/components/button";
import { EmptyState, Section, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { useTheme } from "#/lib/theme";
import { useAddMember } from "./actions";
import { useLists } from "./data";
import { ListCard } from "./list-card";
import { ListEditor } from "./list-editor";

/** "リストに追加" among a profile's actions: puts the person on one or more of the viewer's lists. */
export function AddToListButton({ user, isSelf }: { user: common.UserSummary; isSelf: boolean }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const [open, setOpen] = useState(false);
  if (isSelf || user.deleted) return null;
  return (
    <>
      <Button
        testID="profile-add-to-list"
        variant="secondary"
        icon={<ListPlus size={18} color={colors.ink} />}
        onPress={() => setOpen(true)}
      >
        {t("profile.addToList")}
      </Button>
      {open && <ListChoices user={user} onClose={() => setOpen(false)} />}
    </>
  );
}

function ListChoices({ user, onClose }: { user: common.UserSummary; onClose(): void }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const lists = useLists();
  const add = useAddMember();
  const [creating, setCreating] = useState(false);
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const name = user.displayName || `@${user.handle}`;
  const rows = lists.data ?? [];
  return (
    <Sheet visible onClose={onClose} testID="add-to-list">
      <View className="gap-2 px-2 pt-1">
        <View>
          <Text className="text-center text-base font-black text-ink">
            {t("profile.addTitle", { name })}
          </Text>
          <Text className="text-center text-xs text-ink-soft">{t("profile.addLead")}</Text>
        </View>
        <ScrollView contentContainerClassName="gap-1 pb-2">
          {lists.isPending ? (
            <Spinner />
          ) : rows.length === 0 ? (
            <EmptyState
              emoji="📋"
              title={t("profile.noLists")}
              action={
                <Button
                  testID="profile-create-list"
                  icon={<Plus size={16} color={colors["on-brand"]} />}
                  onPress={() => setCreating(true)}
                >
                  {t("profile.createFirst")}
                </Button>
              }
            />
          ) : (
            rows.map((list) => (
              <View
                key={list.id}
                testID={`add-to-${list.id}`}
                className="flex-row items-center gap-3 rounded-2xl px-2 py-2"
              >
                <View className="min-w-0 flex-1">
                  <Text numberOfLines={1} className="font-black text-ink">
                    {list.name}
                  </Text>
                  <Text className="text-sm text-ink-soft">
                    {t("lists.members", { count: list.memberCount })}
                  </Text>
                </View>
                {added.has(list.id) ? (
                  <View className="flex-row items-center gap-1 rounded-full bg-surface-2 px-3 py-1">
                    <Check size={14} color={colors["ink-soft"]} />
                    <Text className="text-xs font-bold text-ink-soft">{t("add.added")}</Text>
                  </View>
                ) : (
                  <Button
                    testID={`add-to-${list.id}-add`}
                    size="sm"
                    disabled={add.isPending}
                    accessibilityLabel={`${t("add.add")}: ${list.name}`}
                    icon={<Plus size={16} color={colors["on-brand"]} />}
                    onPress={() =>
                      add.mutate(
                        { listId: list.id, userId: user.id },
                        {
                          onSuccess: (done) => {
                            if (done) setAdded((current) => new Set(current).add(list.id));
                          },
                        },
                      )
                    }
                  >
                    {t("add.add")}
                  </Button>
                )}
              </View>
            ))
          )}
        </ScrollView>
      </View>
      {creating && <ListEditor onSaved={() => {}} onClose={() => setCreating(false)} />}
    </Sheet>
  );
}

/** A person's public lists, on their profile. Renders nothing while they have none. */
export function ProfileLists({ user }: { user: common.UserSummary }) {
  const { t } = useTranslation("notelists");
  const lists = useLists(user.id);
  const shown = (lists.data ?? []).filter((list) => list.public);
  if (shown.length === 0) return null;
  return (
    <Section title={t("profile.publicLists")}>
      <View testID="profile-lists" className="gap-2 p-2">
        {shown.map((list) => (
          <ListCard key={list.id} list={list} />
        ))}
      </View>
    </Section>
  );
}
