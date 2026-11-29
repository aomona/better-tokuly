import { useEffect, useState } from "react";
import Cropper, { type Area } from "react-easy-crop";
import "react-easy-crop/react-easy-crop.css";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { Slider } from "#/components/ui/slider";
import { Spinner } from "#/components/ui/spinner";
import { cn } from "#/lib/cn";
import { useTranslation } from "#/lib/use-translation";
import { type CropFrame, renderCrop } from "./crop";

const MAX_ZOOM = 4;

/**
 * Lets the person choose which part of a picked image is used, on
 * react-easy-crop: drag (or the arrow keys) to move, pinch / scroll / slide to
 * zoom; the picture always fills the frame. What is inside the frame when they
 * confirm is rendered to a JPEG in the browser and handed to `onCropped`.
 */
export function ImageCropDialog({
  file,
  frame,
  title,
  busy,
  onCancel,
  onCropped,
  onUnreadable,
}: {
  file: File;
  frame: CropFrame;
  title: string;
  /** The cropped image is being uploaded. */
  busy: boolean;
  onCancel(): void;
  onCropped(image: Blob): void;
  /** The file is not an image the browser can show. */
  onUnreadable(): void;
}) {
  const { t } = useTranslation(["settings", "common"]);
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [crop, setCrop] = useState({ x: 0, y: 0 });
  const [zoom, setZoom] = useState(1);
  /** The framed part, in image pixels. */
  const [area, setArea] = useState<Area | null>(null);

  // Decode the picked file: the cropper shows it, and the canvas draws from it.
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const element = new Image();
    element.onload = () => setImage(element);
    element.onerror = onUnreadable;
    element.src = url;
    return () => {
      // A load that is abandoned (the dialog closed, or the effect re-ran) must not report anything.
      element.onload = null;
      element.onerror = null;
      URL.revokeObjectURL(url);
    };
    // `onUnreadable` is only called from the load handlers of this file.
  }, [file]);

  const ready = image !== null && area !== null;
  const confirm = async () => {
    if (!image || !area) return;
    onCropped(await renderCrop(image, area, frame));
  };

  return (
    <Dialog
      open
      onOpenChange={(open) => !open && !busy && onCancel()}
      title={title}
      description={t("settings:profile.crop.lead")}
      footer={
        <>
          <Button variant="ghost" onClick={onCancel} disabled={busy}>
            {t("common:actions.cancel")}
          </Button>
          <Button onClick={confirm} loading={busy} disabled={!ready}>
            {busy ? t("settings:profile.crop.uploading") : t("settings:profile.crop.confirm")}
          </Button>
        </>
      }
    >
      <div
        role="application"
        aria-label={t("settings:profile.crop.frame")}
        className={cn(
          "sticker relative mx-auto w-full overflow-hidden bg-surface-3",
          frame.shape === "avatar" ? "max-w-64 rounded-[27%]" : "rounded-2xl",
        )}
        style={{ aspectRatio: String(frame.aspect) }}
      >
        {image ? (
          <Cropper
            image={image.src}
            crop={crop}
            zoom={zoom}
            aspect={frame.aspect}
            minZoom={1}
            maxZoom={MAX_ZOOM}
            objectFit="cover"
            showGrid={false}
            onCropChange={setCrop}
            onZoomChange={setZoom}
            onCropComplete={(_, pixels) => setArea(pixels)}
            // Its styles come from the imported stylesheet, not a tag it writes into the page.
            disableAutomaticStylesInjection
            classes={{ cropAreaClassName: "border-0! text-transparent!" }}
          />
        ) : (
          <div className="absolute inset-0 grid place-items-center text-ink-faint">
            <Spinner className="size-7" />
          </div>
        )}
      </div>
      <div className="mt-4 flex items-center gap-3">
        <span aria-hidden className="text-sm">
          🔍
        </span>
        <Slider
          label={t("settings:profile.crop.zoom")}
          value={zoom}
          min={1}
          max={MAX_ZOOM}
          step={0.01}
          valueText={`${Math.round(zoom * 100)}%`}
          disabled={!ready || busy}
          onChange={setZoom}
        />
      </div>
    </Dialog>
  );
}
