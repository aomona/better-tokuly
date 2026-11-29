import type { Area } from "react-easy-crop";

/** What a picked image is cropped to. */
export interface CropFrame {
  /** Decides the outline drawn around the frame. */
  shape: "avatar" | "banner";
  /** Width / height. */
  aspect: number;
  /** Width of the rendered image in pixels (never larger than the source region). */
  outputWidth: number;
}

/** Avatars are shown as rounded squares everywhere. */
export const AVATAR_FRAME: CropFrame = { shape: "avatar", aspect: 1, outputWidth: 640 };
/** Banners are wide strips across the top of a profile. */
export const BANNER_FRAME: CropFrame = { shape: "banner", aspect: 3, outputWidth: 1500 };

/** The size of the rendered picture: the frame's width, but never more pixels than were picked. */
export function outputSize(region: Area, frame: CropFrame): { width: number; height: number } {
  const width = Math.max(1, Math.round(Math.min(frame.outputWidth, region.width)));
  return { width, height: Math.max(1, Math.round(width / frame.aspect)) };
}

/**
 * Renders `region` of the image (in image pixels, as react-easy-crop reports
 * it) as a JPEG; transparent areas become white.
 */
export function renderCrop(image: HTMLImageElement, region: Area, frame: CropFrame): Promise<Blob> {
  const { width, height } = outputSize(region, frame);
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext("2d");
  if (!context) return Promise.reject(new Error("canvas is unavailable"));
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, width, height);
  context.imageSmoothingQuality = "high";
  context.drawImage(image, region.x, region.y, region.width, region.height, 0, 0, width, height);
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("the image could not be encoded"))),
      "image/jpeg",
      0.9,
    );
  });
}
