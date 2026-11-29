import type { media } from "@tokuly/api";
import { Suspense, useState } from "react";
import { onDemand } from "#/components/on-demand";

/** One picture or video shown full screen. */
export interface LightboxItem {
  key: string;
  attachment: media.Attachment;
  /** Line under the picture: who sent it and when, or the caption. */
  caption?: string;
  /** The message it belongs to, for "show in chat". */
  messageId?: string;
}

export interface LightboxProps {
  items: LightboxItem[];
  /** The one on screen; `null` while the viewer is closed. */
  index: number | null;
  onIndexChange(index: number): void;
  onClose(): void;
  onShowInChat?(messageId: string): void;
}

// The viewer's code (yet-another-react-lightbox) loads the first time a photo is opened.
const LightboxView = onDemand(
  () => import("./lightbox-view").then((module) => module.LightboxView),
  "toast",
);

/**
 * Photos and videos full screen (`./lightbox-view`): swipe or use the arrow
 * keys to move between them, zoom a photo, save it, or jump to its message.
 * It stays mounted once opened, so it can fade out.
 */
export function Lightbox(props: LightboxProps) {
  const [opened, setOpened] = useState(false);
  if (props.index !== null && !opened) setOpened(true);
  return (
    opened && (
      <Suspense fallback={null}>
        <LightboxView {...props} />
      </Suspense>
    )
  );
}
