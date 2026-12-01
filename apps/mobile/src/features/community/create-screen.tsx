import { useMutation, useQueryClient } from "@tanstack/react-query";
import { community, errorReason, media } from "@tokuly/api";
import {
  CATEGORIES,
  type CommunityDraft,
  draftFields,
  draftProblems,
  draftTags,
  emptyDraft,
  FIELD_OF_REASON,
  refreshMembership,
  storeCommunity,
  usesSchool,
  VISIBILITY_KEYS,
} from "@tokuly/core/community";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import { ImagePlus } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Image, Pressable, Text, View } from "react-native";
import { Button } from "#/components/button";
import { ChoiceRow, SwitchRow } from "#/components/form-rows";
import { Page, Section } from "#/components/page";
import { TextField } from "#/components/text-field";
import { fromPicker } from "#/features/media/pick";
import { AVATAR_FRAME, fitToFrame } from "#/features/settings/profile-image";
import { errorMessage } from "#/lib/errors";
import { sticker, useTheme } from "#/lib/theme";
import { uploadAndProcess } from "#/lib/upload";
import { asAccount, communityClient, NS, useMyCommunities } from "./data";

const V = community.CommunityVisibility;
type Field = "name" | "handle" | "description" | "tags" | "schoolName";

/**
 * `/new-community`: starting a community — its name, handle, introduction,
 * category (and school), who may join, tags, icon and what members may do.
 * The person becomes its owner and lands on its page. The draft and its
 * checks are `@tokuly/core/community`'s, as on the web; rules, join
 * questions and the banner are set later in its settings on the web.
 */
export function CreateCommunityScreen() {
  const { t } = useTranslation(NS);
  const { colors } = useTheme();
  const queryClient = useQueryClient();
  const mine = useMyCommunities();
  const first = mine.data?.pages[0];
  const atLimit = first !== undefined && first.maxOwned > 0 && first.ownedCount >= first.maxOwned;
  const [draft, setDraft] = useState<CommunityDraft>(emptyDraft);
  const [refused, setRefused] = useState<Partial<Record<Field, string>>>({});
  const [uploading, setUploading] = useState(false);
  const update = (patch: Partial<CommunityDraft>) => {
    setDraft({ ...draft, ...patch });
    setRefused({});
  };
  const problems: Partial<Record<Field, string>> = { ...draftProblems(draft), ...refused };
  const problem = (field: Field) => {
    const reason = problems[field];
    // An empty name is only a problem once something else was typed: not before anything is.
    if (!reason || (field === "name" && draft.name === "")) return undefined;
    return t(`errors:${reason}`);
  };

  const pickIcon = async () => {
    const permission = await fromPicker(ImagePicker.requestMediaLibraryPermissionsAsync);
    if (!permission.granted) return;
    const picked = await fromPicker(() =>
      ImagePicker.launchImageLibraryAsync({
        mediaTypes: ["images"],
        allowsEditing: true,
        aspect: [1, 1],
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
      const file = await fitToFrame(image, AVATAR_FRAME);
      const asset = await uploadAndProcess(
        { ...file, name: "icon.jpg" },
        { purpose: media.AssetPurpose.COMMUNITY_ICON },
      );
      update({ icon: { assetId: asset.id, preview: file.uri } });
    } catch (error) {
      Alert.alert(errorMessage(error, { namespace: NS }));
    } finally {
      setUploading(false);
    }
  };

  const create = useMutation({
    mutationFn: () =>
      asAccount(() =>
        communityClient().createCommunity({
          ...draftFields(draft),
          tags: draftTags(draft),
          rules: [],
          joinQuestions: [],
          iconAssetId: draft.icon?.assetId ?? "",
          bannerAssetId: "",
        }),
      ),
    onSuccess: (answer) => {
      const made = answer?.community;
      if (!made) return;
      storeCommunity(queryClient, made);
      refreshMembership(queryClient);
      router.replace(`/g/${made.handle}`);
    },
    onError: (error) => {
      const reason = errorReason(error);
      const field = reason ? FIELD_OF_REASON[reason as keyof typeof FIELD_OF_REASON] : undefined;
      if (field && reason) setRefused({ [field]: reason });
      else Alert.alert(errorMessage(error, { namespace: NS }));
    },
  });
  const ready =
    Object.keys(problems).length === 0 && draft.handle.trim() !== "" && !uploading && !atLimit;

  return (
    <Page testID="create-community">
      <Text className="px-1 text-sm text-ink-soft">{t("create.lead")}</Text>
      {atLimit && first && (
        <Text className="rounded-2xl bg-sun px-4 py-3 text-sm font-bold">
          {t("create.limit", { count: first.maxOwned })}
        </Text>
      )}
      <View className="flex-row items-center gap-4">
        <Pressable
          testID="community-icon"
          accessibilityRole="button"
          accessibilityLabel={t("form.icon")}
          onPress={() => void pickIcon()}
          className="size-20 items-center justify-center overflow-hidden rounded-3xl bg-surface"
          style={sticker(colors, "sm")}
        >
          {draft.icon ? (
            <Image source={{ uri: draft.icon.preview }} className="size-full" />
          ) : (
            <ImagePlus size={28} color={colors["ink-soft"]} />
          )}
        </Pressable>
        <Text className="flex-1 text-sm font-bold text-ink-soft">
          {uploading ? "…" : t("form.icon")}
        </Text>
      </View>
      <TextField
        testID="community-name"
        label={t("form.name")}
        placeholder={t("form.namePlaceholder")}
        value={draft.name}
        maxLength={50}
        error={problem("name")}
        onChangeText={(name) => update({ name })}
      />
      <TextField
        testID="community-handle"
        label={t("form.handle")}
        hint={t("form.handleHint")}
        value={draft.handle}
        maxLength={24}
        autoCapitalize="none"
        autoCorrect={false}
        error={problem("handle")}
        onChangeText={(handle) => update({ handle })}
      />
      <TextField
        testID="community-description"
        label={t("form.description")}
        placeholder={t("form.descriptionPlaceholder")}
        value={draft.description}
        multiline
        error={problem("description")}
        onChangeText={(description) => update({ description })}
      />
      <View className="gap-1.5">
        <Text className="px-1 text-sm font-bold text-ink-soft">{t("form.category")}</Text>
        <View className="flex-row flex-wrap gap-2">
          {CATEGORIES.map((option) => {
            const on = option.value === draft.category;
            return (
              <Pressable
                key={option.key}
                testID={`community-category-${option.key}`}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                onPress={() => update({ category: option.value })}
                className={`h-10 justify-center rounded-full px-3.5 ${on ? "bg-ink" : "bg-surface"}`}
                style={on ? sticker(colors, "sm") : undefined}
              >
                <Text className={`font-bold ${on ? "text-surface" : "text-ink"}`}>
                  {`${option.emoji} ${t(`category.${option.key}`)}`}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>
      {usesSchool(draft.category) && (
        <TextField
          testID="community-school"
          label={t("form.school")}
          hint={t("form.schoolHint")}
          value={draft.schoolName}
          error={problem("schoolName")}
          onChangeText={(schoolName) => update({ schoolName })}
        />
      )}
      <Section>
        <ChoiceRow
          testID="community-visibility"
          label={t("form.visibility")}
          value={String(draft.visibility)}
          choices={[V.PUBLIC, V.RESTRICTED, V.HIDDEN].map((value) => ({
            value: String(value),
            label: t(`visibility.${VISIBILITY_KEYS[value]}`),
            hint: t(`visibility.${VISIBILITY_KEYS[value]}Hint`),
          }))}
          onChange={(value) =>
            update({ visibility: Number(value) as community.CommunityVisibility })
          }
        />
      </Section>
      <TextField
        testID="community-tags"
        label={t("form.tags")}
        hint={t("form.tagsHint")}
        placeholder={t("examples.mobileTags")}
        value={draft.tags}
        autoCapitalize="none"
        error={problem("tags")}
        onChangeText={(tags) => update({ tags })}
      />
      <Section title={t("form.permissions")}>
        <SwitchRow
          label={t("form.membersCanInvite")}
          hint={t("form.membersCanInviteHint")}
          value={draft.membersCanInvite}
          onChange={(membersCanInvite) => update({ membersCanInvite })}
        />
        <SwitchRow
          label={t("form.membersCanCreateEvents")}
          hint={t("form.membersCanCreateEventsHint")}
          value={draft.membersCanCreateEvents}
          onChange={(membersCanCreateEvents) => update({ membersCanCreateEvents })}
        />
      </Section>
      <Button
        testID="community-create-submit"
        block
        size="lg"
        loading={create.isPending}
        disabled={!ready}
        onPress={() => create.mutate()}
      >
        {t("create.action")}
      </Button>
    </Page>
  );
}
