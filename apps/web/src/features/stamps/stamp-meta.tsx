import {
  STAMP_NAME_MAX,
  stampEmojiRule,
  stampKeywordsRule,
  stampNameRule,
} from "@tokuly/core/stamps/rules";
import { withForm } from "#/components/ui/form";
import { useTranslation } from "#/lib/use-translation";

/** What people can say about a stamp, as typed in the form. */
export interface StampMeta {
  name: string;
  emoji: string;
  /** Search words as free text: separated by spaces or commas. */
  keywords: string;
}

export const EMPTY_META: StampMeta = { name: "", emoji: "", keywords: "" };

/** The server's refusals of a stamp's text, by the field they are about (`refuseFields`). */
export const STAMP_META_FIELDS = {
  STAMP_NAME_INVALID: "name",
  STAMP_EMOJI_INVALID: "emoji",
  KEYWORDS_INVALID: "keywords",
} as const;

/** A file name turned into a starting name for a stamp: no extension, no separators. */
export function nameFromFile(fileName: string): string {
  const base = fileName
    .replace(/\.[^.]+$/, "")
    .replace(/[_-]+/g, " ")
    .trim();
  return Array.from(base).slice(0, STAMP_NAME_MAX).join("");
}

/** The name, emoji and search-word fields of a stamp, with stamp's rules. */
export const StampMetaFields = withForm({
  defaultValues: EMPTY_META,
  props: {} as { autoFocus?: boolean },
  render: function StampMetaFieldsRender({ form, autoFocus }) {
    const { t } = useTranslation("stamps");
    return (
      <div className="flex flex-col gap-3">
        <form.AppField name="name" validators={{ onChange: stampNameRule }}>
          {(field) => (
            <field.TextField
              live
              namespace="stamps"
              label={t("meta.name")}
              placeholder={t("meta.namePlaceholder")}
              autoFocus={autoFocus}
            />
          )}
        </form.AppField>
        <div className="grid grid-cols-[6.5rem_1fr] gap-3">
          <form.AppField name="emoji" validators={{ onChange: stampEmojiRule }}>
            {(field) => (
              <field.TextField
                namespace="stamps"
                label={t("meta.emoji")}
                placeholder="😆"
                maxLength={16}
                input={(text) => text.trim()}
              />
            )}
          </form.AppField>
          <form.AppField name="keywords" validators={{ onChange: stampKeywordsRule }}>
            {(field) => (
              <field.TextField
                namespace="stamps"
                label={t("meta.keywords")}
                placeholder={t("meta.keywordsPlaceholder")}
                maxLength={200}
              />
            )}
          </form.AppField>
        </div>
        <p className="px-1 text-xs text-ink-faint">{t("meta.hint")}</p>
      </div>
    );
  },
});
