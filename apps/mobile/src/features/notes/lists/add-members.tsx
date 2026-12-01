import type { notes } from "@tokuly/api";
import { Plus } from "lucide-react-native";
import { useEffect, useState } from "react";
import { useTranslation } from "react-i18next";
import { ScrollView, Text, View } from "react-native";
import { Avatar } from "#/components/avatar";
import { Button } from "#/components/button";
import { EmptyState, Spinner } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { TextField } from "#/components/text-field";
import { useTheme } from "#/lib/theme";
import { useAddMember } from "./actions";
import { useUserSearch } from "./data";

/** The sheet for finding people by name and putting them on the list. */
export function AddMembers({ list, onClose }: { list: notes.NoteList; onClose(): void }) {
  const { t } = useTranslation("notelists");
  const { colors } = useTheme();
  const [text, setText] = useState("");
  const [query, setQuery] = useState("");
  useEffect(() => {
    const timer = setTimeout(() => setQuery(text.trim()), 300);
    return () => clearTimeout(timer);
  }, [text]);
  const results = useUserSearch(query);
  const add = useAddMember();
  const [added, setAdded] = useState<ReadonlySet<string>>(new Set());
  const rows = results.data ?? [];
  return (
    <Sheet visible onClose={onClose} testID="add-members">
      <View className="gap-3 px-2 pt-1">
        <View>
          <Text className="text-center text-base font-black text-ink">{t("add.title")}</Text>
          <Text className="text-center text-xs text-ink-soft">{t("add.lead")}</Text>
        </View>
        <TextField
          testID="add-members-search"
          label={t("add.search")}
          placeholder={t("add.search")}
          value={text}
          onChangeText={setText}
          autoCapitalize="none"
          autoCorrect={false}
        />
        <ScrollView contentContainerClassName="gap-1 pb-2" keyboardShouldPersistTaps="handled">
          {query !== "" && results.isPending && <Spinner />}
          {query !== "" && results.isSuccess && rows.length === 0 && (
            <EmptyState emoji="🔍" title={t("add.noResults")} />
          )}
          {rows.map(
            (result) =>
              result.user && (
                <View
                  key={result.user.id}
                  testID={`add-member-${result.user.handle}`}
                  className="flex-row items-center gap-3 rounded-2xl px-2 py-2"
                >
                  <Avatar user={result.user} />
                  <View className="min-w-0 flex-1">
                    <Text numberOfLines={1} className="font-black text-ink">
                      {result.user.displayName || `@${result.user.handle}`}
                    </Text>
                    <Text numberOfLines={1} className="text-sm text-ink-soft">
                      @{result.user.handle}
                    </Text>
                  </View>
                  {added.has(result.user.id) ? (
                    <Text className="rounded-full bg-surface-2 px-3 py-1 text-xs font-bold text-ink-soft">
                      {t("add.added")}
                    </Text>
                  ) : (
                    <Button
                      testID={`add-member-${result.user.handle}-add`}
                      size="sm"
                      disabled={add.isPending}
                      icon={<Plus size={16} color={colors["on-brand"]} />}
                      onPress={() => {
                        const userId = result.user?.id ?? "";
                        add.mutate(
                          { listId: list.id, userId },
                          {
                            onSuccess: (done) => {
                              if (done) setAdded((current) => new Set(current).add(userId));
                            },
                          },
                        );
                      }}
                    >
                      {t("add.add")}
                    </Button>
                  )}
                </View>
              ),
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
}
