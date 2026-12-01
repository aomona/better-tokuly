import type { common } from "@tokuly/api";
import { STREAM_VISIBILITIES } from "@tokuly/core/live";
import { CircleDot, EyeOff, Globe, Link2, Lock, Star, UserRoundCheck, Users } from "lucide-react";
import type { ComponentType } from "react";

/** The genres a stream can have, in the order chips and menus list them (`@tokuly/core/live`). */
export { STREAM_CATEGORIES as CATEGORIES, streamCategoryOf as categoryOf } from "@tokuly/core/live";

export interface VisibilityOption {
  value: common.Visibility;
  /** `visibility.<key>` is its name, `visibility.<key>Hint` what it means. */
  key: string;
  icon: ComponentType<{ className?: string }>;
}

const ICONS: Record<string, VisibilityOption["icon"]> = {
  public: Globe,
  noFeed: EyeOff,
  unlisted: Link2,
  followers: UserRoundCheck,
  friends: Users,
  closeFriends: Star,
  circle: CircleDot,
  private: Lock,
};

/** Who can watch a stream, from widest to narrowest, with the web's icons. */
export const VISIBILITIES: VisibilityOption[] = STREAM_VISIBILITIES.map(({ value, key }) => ({
  value,
  key,
  icon: ICONS[key] as VisibilityOption["icon"],
}));

export function visibilityOf(visibility: common.Visibility): VisibilityOption {
  // A value this screen does not know reads as the narrowest, never as public.
  return VISIBILITIES.find((option) => option.value === visibility) ?? VISIBILITIES.at(-1)!;
}

/** Whether anyone with the link may watch (what a clip can be cut from). */
/** `chatRole.<key>` names a badge next to a chat author; viewers have none. */
/** `endReason.<key>` says why a stream ended. */
export {
  CHAT_ROLE_KEYS as ROLE_KEYS,
  isOpenStreamVisibility as isOpenVisibility,
  STREAM_END_REASON_KEYS as END_REASON_KEYS,
} from "@tokuly/core/live";
