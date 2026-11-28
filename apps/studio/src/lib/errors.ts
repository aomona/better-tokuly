import * as errors from "@tokuly/core/errors";
import i18n from "./i18n";

/** A message fit to show for any thrown value; live's own wording first. */
export function errorMessage(error: unknown): string {
  return errors.errorMessage(i18n, error, { namespace: "live" });
}
