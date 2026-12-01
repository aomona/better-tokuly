import { libraryClient } from "../api";

/**
 * The subject of `picture` as the server's cut-out model sees it: how likely
 * each pixel is the subject, 0–255, one byte per pixel of `picture`. Sent as
 * a JPEG (the editor's working picture is at most 1024 px on a side, as the
 * server takes); the answer is a greyscale PNG of the same size.
 */
export async function findSubject(picture: ImageData): Promise<Uint8Array> {
  const canvas = new OffscreenCanvas(picture.width, picture.height);
  const context = canvas.getContext("2d", { willReadFrequently: true });
  if (!context) throw new Error("no canvas");
  context.putImageData(picture, 0, 0);
  const jpeg = await canvas.convertToBlob({ type: "image/jpeg", quality: 0.92 });
  const { mask } = await libraryClient().cutOutSubject({
    image: new Uint8Array(await jpeg.arrayBuffer()),
  });
  const bitmap = await createImageBitmap(new Blob([mask as BlobPart], { type: "image/png" }));
  context.clearRect(0, 0, picture.width, picture.height);
  context.drawImage(bitmap, 0, 0, picture.width, picture.height);
  bitmap.close();
  const pixels = context.getImageData(0, 0, picture.width, picture.height).data;
  const subject = new Uint8Array(picture.width * picture.height);
  for (let index = 0; index < subject.length; index++) subject[index] = pixels[index * 4]!;
  return subject;
}
