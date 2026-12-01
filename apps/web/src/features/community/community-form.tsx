import { useStore } from "@tanstack/react-form";
import { community, media } from "@tokuly/api";
import {
  type ArtDraft,
  CATEGORIES,
  emptyDraft,
  imageUrl,
  usesSchool,
  VISIBILITY_KEYS,
} from "@tokuly/core/community";
import {
  COMMUNITY_NAME_MAX,
  communityDescriptionRule,
  communityNameRule,
  communityTagsRule,
  joinQuestionRule,
  QUESTION_MAX,
  QUESTIONS_MAX,
  RULE_TITLE_MAX,
  RULES_MAX,
  ruleBodyRule,
  ruleTitleRule,
} from "@tokuly/core/community/rules";
import { SCHOOL_NAME_MAX, schoolNameRule } from "@tokuly/core/profile/rules";
import { Plus, Trash2 } from "lucide-react";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { type HandleCheck, HandleField, useHandleValidators } from "#/components/handle-field";
import { Button } from "#/components/ui/button";
import { withForm } from "#/components/ui/form";
import { SwitchRow } from "#/components/ui/switch";
import { cn } from "#/lib/cn";
import { errorMessage } from "#/lib/errors";
import { uploadAndProcess } from "#/lib/upload";
import { useTranslation } from "#/lib/use-translation";
import { communityClient, NS } from "./api";
import { SectionTitle } from "./parts";

const V = community.CommunityVisibility;

/** Whether a community handle is free (its own namespace): the reason it is not. */
const communityHandle: HandleCheck = async (handle, signal) => {
  const result = await communityClient().checkHandle({ handle }, { signal });
  return result.available ? undefined : result.reason || "HANDLE_INVALID";
};

/** The fields of a community: creation and settings share them. */
export const CommunityFields = withForm({
  defaultValues: emptyDraft(),
  props: {
    /** The community being edited; none while creating. */
    current: undefined as community.Community | undefined,
  },
  render: function CommunityFieldsRender({ form, current }) {
    const { t } = useTranslation(NS);
    const handle = useHandleValidators(current?.handle, communityHandle);
    const [category, visibility] = useStore(form.store, (state) => [
      state.values.category,
      state.values.visibility,
    ]);
    return (
      <div className="flex flex-col gap-4">
        <form.AppField name="name" validators={{ onChange: communityNameRule }}>
          {(field) => (
            <field.TextField
              live
              namespace={NS}
              label={t("form.name")}
              maxLength={COMMUNITY_NAME_MAX}
              placeholder={t("form.namePlaceholder")}
            />
          )}
        </form.AppField>
        <form.AppField name="handle" validators={handle.validators}>
          {() => (
            <HandleField
              label={t("form.handle")}
              hint={t("form.handleHint")}
              availableHint={t("form.handleFree")}
              available={handle.available}
              autoComplete="off"
              placeholder="tennis_bu"
              namespace={NS}
            />
          )}
        </form.AppField>
        <form.AppField name="description" validators={{ onChange: communityDescriptionRule }}>
          {(field) => (
            <field.TextArea
              live
              namespace={NS}
              label={t("form.description")}
              placeholder={t("form.descriptionPlaceholder")}
            />
          )}
        </form.AppField>

        <form.AppField name="category">
          {(field) => (
            <fieldset>
              <legend className="px-1 pb-1.5 text-sm font-bold text-ink-soft">
                {t("form.category")}
              </legend>
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                {CATEGORIES.map((option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={category === option.value}
                    onClick={() => field.handleChange(option.value)}
                    className={cn(
                      "flex h-12 items-center gap-2 rounded-2xl border-2 px-3 text-sm font-bold transition-colors",
                      category === option.value
                        ? "border-ink bg-brand-soft"
                        : "border-line hover:border-ink-faint",
                    )}
                  >
                    <span aria-hidden className="text-lg">
                      {option.emoji}
                    </span>
                    {t(`category.${option.key}`)}
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </form.AppField>
        {usesSchool(category) && (
          <form.AppField name="schoolName" validators={{ onChange: schoolNameRule }}>
            {(field) => (
              <field.TextField
                live
                namespace={NS}
                label={t("form.school")}
                hint={t("form.schoolHint")}
                maxLength={SCHOOL_NAME_MAX}
              />
            )}
          </form.AppField>
        )}

        <form.AppField name="visibility">
          {(field) => (
            <fieldset>
              <legend className="px-1 pb-1.5 text-sm font-bold text-ink-soft">
                {t("form.visibility")}
              </legend>
              <div className="flex flex-col gap-2">
                {[V.PUBLIC, V.RESTRICTED, V.HIDDEN].map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={visibility === value}
                    onClick={() => field.handleChange(value)}
                    className={cn(
                      "rounded-2xl border-2 px-4 py-3 text-left transition-colors",
                      visibility === value
                        ? "border-ink bg-brand-soft"
                        : "border-line hover:border-ink-faint",
                    )}
                  >
                    <span className="block font-bold">
                      {t(`visibility.${VISIBILITY_KEYS[value]}`)}
                    </span>
                    <span className="block text-sm text-ink-soft">
                      {t(`visibility.${VISIBILITY_KEYS[value]}Hint`)}
                    </span>
                  </button>
                ))}
              </div>
            </fieldset>
          )}
        </form.AppField>

        <form.AppField name="tags" validators={{ onChange: communityTagsRule }}>
          {(field) => (
            <field.TextField
              namespace={NS}
              label={t("form.tags")}
              hint={t("form.tagsHint")}
              placeholder={t("examples.communityTags")}
            />
          )}
        </form.AppField>

        <div className="flex flex-col gap-4 sm:flex-row">
          <form.AppField name="icon">
            {(field) => (
              <field.Control>
                {(draft: ArtDraft, change) => (
                  <ArtField
                    label={t("form.icon")}
                    shape="icon"
                    purpose={media.AssetPurpose.COMMUNITY_ICON}
                    draft={draft}
                    currentUrl={imageUrl(current?.icon, 96)}
                    onChange={change}
                  />
                )}
              </field.Control>
            )}
          </form.AppField>
          <form.AppField name="banner">
            {(field) => (
              <field.Control>
                {(draft: ArtDraft, change) => (
                  <ArtField
                    label={t("form.banner")}
                    shape="banner"
                    purpose={media.AssetPurpose.COMMUNITY_BANNER}
                    draft={draft}
                    currentUrl={imageUrl(current?.banner, 320)}
                    onChange={change}
                  />
                )}
              </field.Control>
            )}
          </form.AppField>
        </div>

        <SectionTitle>{t("form.rules")}</SectionTitle>
        <p className="-mt-2 px-1 text-sm text-ink-soft">{t("form.rulesHint")}</p>
        <form.AppField name="rules" mode="array">
          {(rules) => (
            <>
              {rules.state.value.map((_, index) => (
                <div key={index} className="flex gap-2 rounded-2xl border-2 border-line p-3">
                  <div className="flex min-w-0 flex-1 flex-col gap-2">
                    <form.AppField
                      name={`rules[${index}].title`}
                      validators={{ onChange: ruleTitleRule }}
                    >
                      {(field) => (
                        <field.TextField
                          namespace={NS}
                          aria-label={t("form.ruleTitle", { index: index + 1 })}
                          placeholder={t("form.ruleTitle", { index: index + 1 })}
                          maxLength={RULE_TITLE_MAX}
                        />
                      )}
                    </form.AppField>
                    <form.AppField
                      name={`rules[${index}].body`}
                      validators={{ onChange: ruleBodyRule }}
                    >
                      {(field) => (
                        <field.TextArea
                          live
                          namespace={NS}
                          aria-label={t("form.ruleBody", { index: index + 1 })}
                          placeholder={t("form.ruleBodyPlaceholder")}
                        />
                      )}
                    </form.AppField>
                  </div>
                  <Button
                    variant="ghost"
                    size="icon-sm"
                    aria-label={t("form.removeRule", { index: index + 1 })}
                    onClick={() => rules.removeValue(index)}
                  >
                    <Trash2 className="size-4" />
                  </Button>
                </div>
              ))}
              {rules.state.value.length < RULES_MAX && (
                <Button
                  variant="secondary"
                  size="sm"
                  className="self-start"
                  icon={<Plus className="size-4" />}
                  onClick={() => rules.pushValue({ title: "", body: "" })}
                >
                  {t("form.addRule")}
                </Button>
              )}
            </>
          )}
        </form.AppField>

        {visibility === V.RESTRICTED && (
          <>
            <SectionTitle>{t("form.questions")}</SectionTitle>
            <p className="-mt-2 px-1 text-sm text-ink-soft">{t("form.questionsHint")}</p>
            <form.AppField name="questions" mode="array">
              {(questions) => (
                <>
                  {questions.state.value.map((_, index) => (
                    <div key={index} className="flex items-start gap-2">
                      <form.AppField
                        name={`questions[${index}]`}
                        validators={{ onChange: joinQuestionRule }}
                      >
                        {(field) => (
                          <field.TextField
                            namespace={NS}
                            className="min-w-0 flex-1"
                            aria-label={t("form.question", { index: index + 1 })}
                            placeholder={t("form.questionPlaceholder")}
                            maxLength={QUESTION_MAX}
                          />
                        )}
                      </form.AppField>
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="mt-2.5"
                        aria-label={t("form.removeQuestion", { index: index + 1 })}
                        onClick={() => questions.removeValue(index)}
                      >
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                  ))}
                  {questions.state.value.length < QUESTIONS_MAX && (
                    <Button
                      variant="secondary"
                      size="sm"
                      className="self-start"
                      icon={<Plus className="size-4" />}
                      onClick={() => questions.pushValue("")}
                    >
                      {t("form.addQuestion")}
                    </Button>
                  )}
                </>
              )}
            </form.AppField>
          </>
        )}

        <SectionTitle>{t("form.permissions")}</SectionTitle>
        <div className="rounded-card bg-surface p-1.5">
          <form.AppField name="membersCanInvite">
            {(field) => (
              <field.Control>
                {(checked: boolean, change) => (
                  <SwitchRow
                    label={t("form.membersCanInvite")}
                    hint={t("form.membersCanInviteHint")}
                    checked={checked}
                    onChange={change}
                  />
                )}
              </field.Control>
            )}
          </form.AppField>
          <form.AppField name="membersCanCreateEvents">
            {(field) => (
              <field.Control>
                {(checked: boolean, change) => (
                  <SwitchRow
                    label={t("form.membersCanCreateEvents")}
                    hint={t("form.membersCanCreateEventsHint")}
                    checked={checked}
                    onChange={change}
                  />
                )}
              </field.Control>
            )}
          </form.AppField>
        </div>
      </div>
    );
  },
});

/** Choosing an icon or a banner: a preview, "choose" and "remove". */
function ArtField({
  label,
  shape,
  purpose,
  draft,
  currentUrl,
  onChange,
}: {
  label: string;
  shape: "icon" | "banner";
  purpose: media.AssetPurpose;
  draft: ArtDraft;
  currentUrl?: string;
  onChange(next: ArtDraft): void;
}) {
  const { t } = useTranslation(NS);
  const input = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);
  const url = draft === null ? undefined : (draft?.preview ?? currentUrl);
  const pick = async (file: File) => {
    setUploading(true);
    try {
      const asset = await uploadAndProcess(file, { purpose });
      onChange({ assetId: asset.id, preview: URL.createObjectURL(file) });
    } catch (error) {
      toast.error(errorMessage(error, { namespace: NS }));
    } finally {
      setUploading(false);
    }
  };
  return (
    <div className={cn("flex flex-col gap-1.5", shape === "banner" && "min-w-0 flex-1")}>
      <p className="px-1 text-sm font-bold text-ink-soft">{label}</p>
      <div
        className={cn(
          "grid place-items-center overflow-hidden border-2 border-line bg-surface-2 text-xs text-ink-faint",
          shape === "icon" ? "size-24 rounded-[1.4rem]" : "h-24 w-full rounded-2xl",
        )}
      >
        {url ? <img src={url} alt="" className="size-full object-cover" /> : t("art.none")}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/*"
        hidden
        aria-label={label}
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) void pick(file);
          event.target.value = "";
        }}
      />
      <div className="flex gap-1.5">
        <Button
          variant="secondary"
          size="sm"
          loading={uploading}
          onClick={() => input.current?.click()}
        >
          {url ? t("art.change") : t("art.choose")}
        </Button>
        {url && (
          <Button variant="ghost" size="sm" onClick={() => onChange(null)}>
            {t("art.remove")}
          </Button>
        )}
      </div>
    </div>
  );
}
