import { media } from "@tokuly/api";
import * as uploads from "@tokuly/core/media";
import { api } from "./api";
import { SERVER_URL } from "./config";

const mediaClient = () => api.service(media.MediaService);

/** An upload URL the server gave as a path is on the server itself. */
const absolute = (url: string) => (url.startsWith("/") ? `${SERVER_URL}${url}` : url);

/** XMLHttpRequest, because fetch cannot report upload progress. */
function put(
  url: string,
  body: Blob,
  headers: Record<string, string>,
  onProgress: (loaded: number) => void,
): Promise<void> {
  return new Promise((resolve, reject) => {
    const request = new XMLHttpRequest();
    request.open("PUT", absolute(url));
    for (const [name, value] of Object.entries(headers)) request.setRequestHeader(name, value);
    request.upload.onprogress = (event) => onProgress(event.loaded);
    request.onload = () =>
      request.status >= 200 && request.status < 300
        ? resolve()
        : reject(new Error(`upload failed (${request.status})`));
    request.onerror = () => reject(new Error("upload failed (network)"));
    request.send(body);
  });
}

/**
 * Uploads a file as the web does (`@tokuly/core/media`): straight to object
 * storage, then processed by the server (an image gets its resized variants
 * there) and waited for.
 */
export async function uploadAndProcess(
  file: File,
  purpose: media.AssetPurpose,
  onProgress?: (fraction: number) => void,
): Promise<media.Asset> {
  const asset = await uploads.uploadBytes(
    mediaClient,
    { purpose, fileName: file.name, contentType: file.type || "application/octet-stream" },
    // Its parts are plain blobs.
    file as Blob,
    put,
    { onProgress },
  );
  return uploads.processed(mediaClient, asset);
}
