import type { SignOutCleanup } from "#/seams/sign-out";
import { forgetDecks } from "./deck-store";

/** The layouts read into memory go with the account (their storage entries go by themselves). */
export default { forget: forgetDecks } satisfies SignOutCleanup;
