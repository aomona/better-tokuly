import { common } from "@tokuly/api";
import { type ShortSettings, VISIBILITIES, visibilityKey } from "@tokuly/core/shorts";
import { SelectField } from "#/components/ui/select";
import { SwitchRow } from "#/components/ui/switch";
import { CircleField, LockedNote } from "#/features/video/audience";
import { useTranslation } from "#/lib/use-translation";

/** The audience and the switches of a short, for the post form and the editor. */
export function SettingsFields({
  value,
  onChange,
}: {
  value: ShortSettings;
  onChange(value: ShortSettings): void;
}) {
  const { t } = useTranslation("shorts");
  return (
    <div className="flex flex-col gap-2">
      <SelectField
        label={t("form.visibility")}
        value={visibilityKey(value.visibility)}
        onChange={(key) =>
          onChange({
            ...value,
            visibility:
              VISIBILITIES.find(([, name]) => name === key)?.[0] ?? common.Visibility.PRIVATE,
          })
        }
        options={VISIBILITIES.map(([, key]) => ({
          value: key,
          label: t(`visibility.${key}.label`),
          hint: t(`visibility.${key}.hint`),
        }))}
      />
      {value.visibility === common.Visibility.CIRCLE && (
        <CircleField
          label={t("form.circle")}
          emptyText={t("form.circleNone")}
          missingText={t("form.circleMissing")}
          value={value.circleId}
          onChange={(circleId) => onChange({ ...value, circleId })}
        />
      )}
      <LockedNote text={t("form.lockedNote")} />
      <SwitchRow
        label={t("form.comments")}
        hint={t("form.commentsHint")}
        checked={value.commentsEnabled}
        onChange={(commentsEnabled) => onChange({ ...value, commentsEnabled })}
      />
      <SwitchRow
        label={t("form.remix")}
        hint={t("form.remixHint")}
        checked={value.allowRemix}
        onChange={(allowRemix) => onChange({ ...value, allowRemix })}
      />
      <SwitchRow
        label={t("form.duet")}
        hint={t("form.duetHint")}
        checked={value.allowDuet}
        onChange={(allowDuet) => onChange({ ...value, allowDuet })}
      />
    </div>
  );
}
