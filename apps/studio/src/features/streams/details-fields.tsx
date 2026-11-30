import { useMutation } from "@tanstack/react-query";
import { type live, media, video } from "@tokuly/api";
import { DELIVERY_DEFAULTS, STREAM_CATEGORIES } from "@tokuly/core/live";
import { imageUrl } from "@tokuly/core/media";
import { ImagePlus, Trash2 } from "lucide-react";
import { useRef } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "#/components/button";
import { errorMessage } from "#/lib/errors";
import { uploadAndProcess } from "#/lib/upload";
import { CONTROL } from "./fields";

/**
 * A stream's details besides its words and audience, as the web's stream
 * form has them: genre, game, tags, thumbnail, and the delivery options.
 * The rules (genres, tags as typed, defaults) are `@tokuly/core/live`; the
 * thumbnail is uploaded through media (`ASSET_PURPOSE_THUMBNAIL`), which
 * makes its resized variants and serves them.
 */
export interface StreamDetails {
  category: video.VideoCategory;
  game: string;
  tags: string;
  /** `undefined` = unchanged, `""` = removed, otherwise the upload to use. */
  thumbnailAssetId: string | undefined;
  thumbnailPreview: string | undefined;
  lowLatency: boolean;
  dvrEnabled: boolean;
  autoArchive: boolean;
  autoStart: boolean;
  giftsEnabled: boolean;
}

/** The details of `stream`, or a new stream's (the server's defaults). */
export function detailsOf(stream?: live.Stream): StreamDetails {
  const summary = stream?.summary;
  return {
    category: summary?.category ?? video.VideoCategory.UNSPECIFIED,
    game: summary?.game ?? "",
    tags: stream?.tags.join(", ") ?? "",
    thumbnailAssetId: undefined,
    thumbnailPreview: imageUrl(summary?.thumbnail, 320),
    lowLatency: summary?.lowLatency ?? DELIVERY_DEFAULTS.lowLatency,
    dvrEnabled: stream?.dvrEnabled ?? DELIVERY_DEFAULTS.dvrEnabled,
    autoArchive: stream?.autoArchive ?? DELIVERY_DEFAULTS.autoArchive,
    autoStart: stream?.studio?.autoStart ?? DELIVERY_DEFAULTS.autoStart,
    giftsEnabled: stream?.giftsEnabled ?? DELIVERY_DEFAULTS.giftsEnabled,
  };
}

/** Genre, game, tags and thumbnail. `onUploading` says while a picture goes up (nothing is saved meanwhile). */
export function AboutFields({
  value,
  onChange,
  onUploading,
}: {
  value: StreamDetails;
  onChange(patch: Partial<StreamDetails>): void;
  onUploading(uploading: boolean): void;
}) {
  const { t } = useTranslation("studio");
  const file = useRef<HTMLInputElement>(null);
  const upload = useMutation({
    mutationFn: (image: File) => {
      onUploading(true);
      return uploadAndProcess(image, media.AssetPurpose.THUMBNAIL);
    },
    onSuccess: (asset, image) =>
      onChange({ thumbnailAssetId: asset.id, thumbnailPreview: URL.createObjectURL(image) }),
    onError: (error) => toast.error(errorMessage(error)),
    onSettled: () => onUploading(false),
  });

  return (
    <fieldset className="flex flex-col gap-4">
      <div className="grid grid-cols-2 gap-3">
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {t("live:form.category")}
          <select
            className={CONTROL}
            value={value.category}
            onChange={(event) =>
              onChange({ category: Number(event.target.value) as video.VideoCategory })
            }
          >
            <option value={video.VideoCategory.UNSPECIFIED}>{t("live:form.noCategory")}</option>
            {STREAM_CATEGORIES.map((category) => (
              <option key={category.key} value={category.value}>
                {category.emoji} {t(`live:category.${category.key}`)}
              </option>
            ))}
          </select>
        </label>
        <label className="flex flex-col gap-1.5 text-sm font-bold">
          {t("live:form.game")}
          <input
            className={CONTROL}
            value={value.game}
            maxLength={100}
            placeholder={t("live:form.gamePlaceholder")}
            onChange={(event) => onChange({ game: event.target.value })}
          />
        </label>
      </div>
      <label className="flex flex-col gap-1.5 text-sm font-bold">
        {t("live:form.tags")}
        <input
          className={CONTROL}
          value={value.tags}
          onChange={(event) => onChange({ tags: event.target.value })}
        />
        <span className="text-xs font-medium text-ink-soft">{t("live:form.tagsHint")}</span>
      </label>
      <div className="flex flex-col gap-1.5">
        <span className="text-sm font-bold">{t("live:form.thumbnail")}</span>
        <div className="flex flex-wrap items-center gap-3">
          <span className="relative grid aspect-video w-36 place-items-center overflow-hidden rounded-control border-2 border-line bg-surface-2 text-ink-faint">
            {value.thumbnailPreview ? (
              <img
                src={value.thumbnailPreview}
                alt={t("live:form.thumbnail")}
                className="size-full object-cover"
                data-testid="thumbnail-preview"
              />
            ) : (
              <ImagePlus />
            )}
          </span>
          <input
            ref={file}
            type="file"
            accept="image/*"
            className="sr-only"
            aria-label={t("live:form.thumbnailChoose")}
            onChange={(event) => {
              const image = event.target.files?.[0];
              event.target.value = "";
              if (image) upload.mutate(image);
            }}
          />
          <Button
            variant="secondary"
            size="sm"
            loading={upload.isPending}
            onClick={() => file.current?.click()}
          >
            {t("live:form.thumbnailChoose")}
          </Button>
          {value.thumbnailPreview && !upload.isPending && (
            <Button
              variant="ghost"
              size="sm"
              icon={<Trash2 />}
              onClick={() => onChange({ thumbnailAssetId: "", thumbnailPreview: undefined })}
            >
              {t("live:form.thumbnailRemove")}
            </Button>
          )}
        </div>
      </div>
    </fieldset>
  );
}

/**
 * Low latency, DVR, archive and gifts, and auto-start while the stream has
 * not started (the server keeps it fixed after). A streamer under 18 is
 * told why viewers cannot send gifts.
 */
export function DeliveryFields({
  value,
  onChange,
  started,
  giftsAgeRestricted,
}: {
  value: StreamDetails;
  onChange(patch: Partial<StreamDetails>): void;
  started: boolean;
  giftsAgeRestricted: boolean;
}) {
  const { t } = useTranslation("studio");
  const options: { key: keyof StreamDetails; label: string; hint: string }[] = [
    ...(started
      ? []
      : [
          {
            key: "autoStart" as const,
            label: "live:form.autoStart",
            hint: "live:form.autoStartHint",
          },
        ]),
    { key: "lowLatency", label: "live:form.lowLatency", hint: "live:form.lowLatencyHint" },
    { key: "dvrEnabled", label: "live:form.dvr", hint: "live:form.dvrHint" },
    { key: "autoArchive", label: "live:form.autoArchive", hint: "live:form.autoArchiveHint" },
    {
      key: "giftsEnabled",
      label: "live:form.gifts",
      hint: giftsAgeRestricted ? "live:gift.ageRestricted" : "live:form.giftsHint",
    },
  ];
  return (
    <fieldset className="flex flex-col gap-3">
      <legend className="mb-2 text-sm font-black">{t("live:form.delivery")}</legend>
      {options.map((option) => (
        <label key={option.key} className="flex items-start gap-2.5">
          <input
            type="checkbox"
            className="mt-0.5 size-4 shrink-0 accent-[var(--brand)]"
            checked={Boolean(value[option.key])}
            onChange={(event) => onChange({ [option.key]: event.target.checked })}
          />
          <span className="flex flex-col">
            <span className="text-sm font-bold">{t(option.label)}</span>
            <span className="text-xs text-ink-soft">{t(option.hint)}</span>
          </span>
        </label>
      ))}
    </fieldset>
  );
}
