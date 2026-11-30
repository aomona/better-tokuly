import { useStore } from "@tanstack/react-form";
import type { stamp } from "@tokuly/api";
import {
  PACK_PRICE_MAX,
  PACK_PRICE_MIN,
  packDescriptionRule,
  packNameRule,
  packTagsRule,
  paidPriceRule,
  parseStampWords,
} from "@tokuly/core/stamps/rules";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Coins } from "#/components/ui/coins";
import { Dialog } from "#/components/ui/dialog";
import { TextField } from "#/components/ui/field";
import {
  reasonOf,
  refuseFields,
  useAppForm,
  useFieldContext,
  useFieldError,
} from "#/components/ui/form";
import { SwitchRow } from "#/components/ui/switch";
import { useTranslation } from "#/lib/use-translation";

/** A pack's listing as edited in the form. */
export interface PackListing {
  name: string;
  description: string;
  tags: string[];
  /** Coins; 0 = free. */
  price: number;
}

/** The limits the form checks against; the server is the judge. */
export type PriceLimits = Pick<stamp.CreatorProfile, "minPrice" | "maxPrice" | "feePercent">;

/** What a creator keeps of one sale, after the platform's share. */
export function netEarnings(price: number, feePercent: number): number {
  return Math.floor((price * (100 - feePercent)) / 100);
}

/** The server's refusals of a listing, by the field they are about (`refuseFields`). */
const LISTING_FIELDS = {
  PACK_NAME_INVALID: "name",
  PACK_DESCRIPTION_INVALID: "description",
  TAGS_INVALID: "tags",
  PRICE_INVALID: "price",
} as const;

interface PackFormProps {
  submitLabel: string;
  initial?: PackListing;
  limits?: PriceLimits;
  /** Official packs earn nobody anything, so the earnings line is left out. */
  official?: boolean;
  /** Saves; rejects with the server's error, which the form shows. */
  onSubmit(listing: PackListing): Promise<unknown>;
}

/**
 * The create / edit form of a pack's listing: name, description, tags and
 * price. `onSubmit` saves; the dialog closes when it resolves.
 */
export function PackFormDialog({
  open,
  onOpenChange,
  title,
  ...props
}: PackFormProps & {
  open: boolean;
  onOpenChange(open: boolean): void;
  title: string;
}) {
  const [saving, setSaving] = useState(false);
  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)} title={title}>
      {/* Every opening starts from the pack as it is now. */}
      {open && (
        <PackFields
          {...props}
          onSaving={setSaving}
          onDone={() => onOpenChange(false)}
          onCancel={() => onOpenChange(false)}
        />
      )}
    </Dialog>
  );
}

function PackFields({
  submitLabel,
  initial,
  limits,
  official,
  onSubmit,
  onSaving,
  onDone,
  onCancel,
}: PackFormProps & { onSaving(saving: boolean): void; onDone(): void; onCancel(): void }) {
  const { t } = useTranslation("stamps");
  const min = limits?.minPrice ?? PACK_PRICE_MIN;
  const max = limits?.maxPrice ?? PACK_PRICE_MAX;
  const priceRule = paidPriceRule(min, max);

  const form = useAppForm({
    defaultValues: {
      name: initial?.name ?? "",
      description: initial?.description ?? "",
      tags: initial?.tags.map((tag) => `#${tag}`).join(" ") ?? "",
      paid: (initial?.price ?? 0) > 0,
      price: initial?.price ? String(initial.price) : "",
    },
    onSubmit: async ({ value }) => {
      onSaving(true);
      try {
        await onSubmit({
          name: value.name.trim(),
          description: value.description.trim(),
          tags: parseStampWords(value.tags),
          price: value.paid ? Number(value.price.trim()) : 0,
        });
        onDone();
      } catch (error) {
        const message = refuseFields(form, error, LISTING_FIELDS, "stamps");
        if (message) toast.error(message);
      } finally {
        onSaving(false);
      }
    },
  });
  const [paid, price, saving] = useStore(form.store, (state) => [
    state.values.paid,
    state.values.price,
    state.isSubmitting,
  ]);
  const priceFits = reasonOf(priceRule, price) === undefined;
  const range = t("form.priceRange", { min, max: max.toLocaleString("en-US") });

  return (
    <form.AppForm>
      <form.Form className="flex flex-col gap-4">
        <form.AppField name="name" validators={{ onChange: packNameRule }}>
          {(field) => (
            <field.TextField
              live
              namespace="stamps"
              label={t("form.name")}
              placeholder={t("form.namePlaceholder")}
              required
              autoFocus
            />
          )}
        </form.AppField>
        <form.AppField name="description" validators={{ onChange: packDescriptionRule }}>
          {(field) => (
            <field.TextArea
              live
              namespace="stamps"
              label={t("form.description")}
              placeholder={t("form.descriptionPlaceholder")}
              rows={3}
            />
          )}
        </form.AppField>
        <form.AppField name="tags" validators={{ onChange: packTagsRule }}>
          {(field) => (
            <field.TextField
              namespace="stamps"
              label={t("form.tags")}
              placeholder={t("form.tagsPlaceholder")}
              hint={t("form.tagsHint")}
              maxLength={280}
            />
          )}
        </form.AppField>
        <div className="rounded-2xl border-2 border-line p-1">
          <form.AppField name="paid">
            {(field) => (
              <field.Control>
                {(checked: boolean, change) => (
                  <SwitchRow
                    label={t("form.paid")}
                    hint={t("form.paidHint")}
                    checked={checked}
                    onChange={change}
                  />
                )}
              </field.Control>
            )}
          </form.AppField>
          {paid && (
            <div className="flex flex-col gap-2 px-3 pb-3">
              <form.AppField
                name="price"
                validators={{
                  onChangeListenTo: ["paid"],
                  onChange: ({ value, fieldApi }) =>
                    fieldApi.form.getFieldValue("paid") ? reasonOf(priceRule, value) : undefined,
                }}
              >
                {() => <PriceField label={t("form.price")} range={range} min={min} max={max} />}
              </form.AppField>
              {!official && limits && priceFits && (
                <p className="flex flex-wrap items-center gap-1.5 px-1 text-sm font-bold text-ink-soft">
                  {t("form.earnings", { fee: limits.feePercent })}
                  <Coins
                    amount={netEarnings(Number(price), limits.feePercent)}
                    size="sm"
                    className="text-ink"
                  />
                </p>
              )}
            </div>
          )}
        </div>
        <div className="flex justify-end gap-2">
          <Button variant="ghost" onClick={onCancel} disabled={saving}>
            {t("common:actions.cancel")}
          </Button>
          <form.SubmitButton>{submitLabel}</form.SubmitButton>
        </div>
      </form.Form>
    </form.AppForm>
  );
}

/** The price in coins; a price out of range is told as the range it must be in. */
function PriceField({
  label,
  range,
  min,
  max,
}: {
  label: string;
  range: string;
  min: number;
  max: number;
}) {
  const field = useFieldContext<string>();
  const value = useStore(field.store, (state) => state.value);
  const wrong = useFieldError(true, "stamps");
  return (
    <TextField
      label={label}
      name={field.name}
      type="number"
      inputMode="numeric"
      min={min}
      max={max}
      step={1}
      value={value}
      error={value && wrong ? range : undefined}
      hint={range}
      onChange={(event) => field.handleChange(event.target.value)}
      onBlur={field.handleBlur}
    />
  );
}
