import type { Answer, Args, NativeModule, Storage, Store } from "../../app.contract.d.ts";
import { askHandlers } from "./features/ask.ts";
import { chatHandlers } from "./features/chat.ts";
import { communityHandlers } from "./features/community.ts";
import { emojiHandlers } from "./features/emoji.ts";
import { engagementHandlers } from "./features/engagement.ts";
import { federationHandlers } from "./features/federation.ts";
import { footprintsHandlers } from "./features/footprints.ts";
import { friendsHandlers } from "./features/friends.ts";
import { historyHandlers } from "./features/history.ts";
import { liveHandlers } from "./features/live.ts";
import { mapHandlers } from "./features/map.ts";
import { mediaHandlers } from "./features/media.ts";
import { miniappsHandlers } from "./features/miniapps.ts";
import { momentsHandlers } from "./features/moments.ts";
import { newsHandlers } from "./features/news.ts";
import { notesHandlers } from "./features/notes.ts";
import { notificationsHandlers } from "./features/notifications.ts";
import { placesHandlers } from "./features/places.ts";
import { plansHandlers } from "./features/plans.ts";
import { profileHandlers } from "./features/profile.ts";
import { questHandlers } from "./features/quest.ts";
import { schoolHandlers } from "./features/school.ts";
import { searchHandlers } from "./features/search.ts";
import { settingsHandlers } from "./features/settings.ts";
import { shortsHandlers } from "./features/shorts.ts";
import { spacesHandlers } from "./features/spaces.ts";
import { stampsHandlers } from "./features/stamps.ts";
import { storiesHandlers } from "./features/stories.ts";
import { videoHandlers } from "./features/video.ts";
import { walletHandlers } from "./features/wallet.ts";
import { webHandlers } from "./features/web.ts";
import { nativeBridgeStatus } from "./native.ts";
import { prepareRealtime, realtimeStream } from "./realtime.ts";
import {
  bootSession,
  cancelAccountDeletion,
  checkServer,
  listAccounts,
  loadLicenses,
  removeAccount,
  requestAccountDeletion,
  selectServer,
  setBirthdate,
  signIn,
  signOutCurrent,
  signUp,
  switchAccount,
} from "./session.ts";

export type AnySourceHandler = (
  args: never,
  store: Store,
  storage: Storage,
  native?: NativeModule | null,
) => unknown;

const featureHandlers: Record<string, AnySourceHandler> = {};

/** Allows Phase 2 feature data modules to register their source/mutation handlers cleanly. */
export function registerDataHandlers(handlers: Record<string, AnySourceHandler>): void {
  Object.assign(featureHandlers, handlers);
}

const coreHandlers = {
  bootSession,
  checkServer,
  selectServer,
  signIn,
  signUp,
  setBirthdate,
  listAccounts,
  switchAccount,
  signOutCurrent,
  removeAccount,
  requestAccountDeletion,
  cancelAccountDeletion,
  loadLicenses,
  prepareRealtime,
  realtimeStream,
  nativeBridgeStatus,
  ...mapHandlers,
  ...chatHandlers,
  ...friendsHandlers,
  ...notificationsHandlers,
  ...settingsHandlers,
  ...notesHandlers,
  ...storiesHandlers,
  ...shortsHandlers,
  ...videoHandlers,
  ...liveHandlers,
  ...engagementHandlers,
  ...placesHandlers,
  ...footprintsHandlers,
  ...plansHandlers,
  ...questHandlers,
  ...stampsHandlers,
  ...profileHandlers,
  ...communityHandlers,
  ...federationHandlers,
  ...emojiHandlers,
  ...searchHandlers,
  ...askHandlers,
  ...newsHandlers,
  ...historyHandlers,
  ...momentsHandlers,
  ...schoolHandlers,
  ...spacesHandlers,
  ...miniappsHandlers,
  ...walletHandlers,
  ...mediaHandlers,
  ...webHandlers,
} as const;

export const dispatchAnswer: Answer = (source, args, store, storage, native) => {
  const handler =
    (coreHandlers as Record<string, AnySourceHandler>)[source] ?? featureHandlers[source];
  if (!handler) {
    throw new Error(`Unknown Exact data source: ${String(source)}`);
  }
  return handler(args as Args<typeof source> & never, store, storage, native) as ReturnType<Answer>;
};
