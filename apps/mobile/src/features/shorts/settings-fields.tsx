import { useQuery } from "@tanstack/react-query";
import { common, social } from "@tokuly/api";
import { circleKeys, isCloseFriends } from "@tokuly/core/friends";
import { type ShortSettings, VISIBILITIES, visibilityKey } from "@tokuly/core/shorts";
import { Lock } from "lucide-react-native";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { ChoiceRow, SwitchRow } from "#/components/form-rows";
import { useAccountLocked } from "#/features/friends/data";
import { api } from "#/lib/api";
import { useTheme } from "#/lib/theme";

const circleClient = () => api().service(social.CircleService);

/**
 * Who sees a short and what others may do with it, for the post form and the
 * editor: the audience (with its circle), comments, remixes and duets. A
 * locked account is told that "public" does not reach the whole world.
 */
export function SettingsFields({
  value,
  onChange,
}: {
  value: ShortSettings;
  onChange(value: ShortSettings): void;
}) {
  const { t } = useTranslation("shorts");
  const { colors } = useTheme();
  const locked = useAccountLocked();
  const circles = useQuery({
    queryKey: circleKeys.list,
    queryFn: async () => (await circleClient().listCircles({})).circles,
    enabled: value.visibility === common.Visibility.CIRCLE,
  });
  const custom = (circles.data ?? []).filter((circle) => !isCloseFriends(circle));
  const missing =
    Boolean(value.circleId) &&
    circles.isSuccess &&
    !custom.some((circle) => circle.id === value.circleId);
  return (
    <>
      <ChoiceRow
        testID="short-visibility"
        label={t("form.visibility")}
        value={visibilityKey(value.visibility)}
        choices={VISIBILITIES.map(([, key]) => ({
          value: key,
          label: t(`visibility.${key}.label`),
          // Public, from a locked account, is not public: it never says "everyone, search too".
          hint: locked && key === "public" ? t("form.lockedNote") : t(`visibility.${key}.hint`),
        }))}
        onChange={(key) =>
          onChange({
            ...value,
            visibility:
              VISIBILITIES.find(([, name]) => name === key)?.[0] ?? common.Visibility.PRIVATE,
          })
        }
      />
      {locked && (
        <View testID="locked-note" className="flex-row items-start gap-2 px-4 py-3">
          <Lock color={colors["ink-soft"]} size={16} />
          <Text className="flex-1 text-sm text-ink-soft">{t("form.lockedNote")}</Text>
        </View>
      )}
      {value.visibility === common.Visibility.CIRCLE &&
        (custom.length === 0 && circles.isSuccess ? (
          <Text className="px-4 py-3 text-sm text-ink-soft">{t("form.circleNone")}</Text>
        ) : (
          <>
            <ChoiceRow
              testID="short-circle"
              label={t("form.circle")}
              value={missing ? "" : value.circleId}
              choices={custom.map((circle) => ({
                value: circle.id,
                label: `${circle.emoji} ${circle.name}`,
              }))}
              onChange={(circleId) => onChange({ ...value, circleId })}
            />
            {missing && (
              <Text className="px-4 py-3 text-sm text-danger">{t("form.circleMissing")}</Text>
            )}
          </>
        ))}
      <SwitchRow
        testID="short-comments-switch"
        label={t("form.comments")}
        hint={t("form.commentsHint")}
        value={value.commentsEnabled}
        onChange={(commentsEnabled) => onChange({ ...value, commentsEnabled })}
      />
      <SwitchRow
        testID="short-remix-switch"
        label={t("form.remix")}
        hint={t("form.remixHint")}
        value={value.allowRemix}
        onChange={(allowRemix) => onChange({ ...value, allowRemix })}
      />
      <SwitchRow
        testID="short-duet-switch"
        label={t("form.duet")}
        hint={t("form.duetHint")}
        value={value.allowDuet}
        onChange={(allowDuet) => onChange({ ...value, allowDuet })}
      />
    </>
  );
}
