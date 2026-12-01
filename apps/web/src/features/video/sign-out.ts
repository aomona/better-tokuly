import { forgetStudioChannel } from "#/features/creator-studio/channel-selection";
import type { SignOutCleanup } from "#/seams/sign-out";

/** The channel the account's studio showed. */
export default { forget: forgetStudioChannel } satisfies SignOutCleanup;
