import { catalogProblems } from "@tokuly/i18n/catalog-check";
import { SUPPORTED_LANGUAGES } from "@tokuly/i18n/language";
import { expect, it } from "vitest";
import english from "../i18n/en/studio";
import i18n from "./i18n";

it("seeds the Studio dictionary and the four shared namespaces for each active locale", () => {
  for (const language of SUPPORTED_LANGUAGES) {
    for (const namespace of ["studio", "live", "auth", "common", "errors"]) {
      expect(i18n.hasResourceBundle(language, namespace), `${language}/${namespace}`).toBe(true);
    }
    if (language !== "ja" && language !== "en") {
      expect(
        catalogProblems(english, i18n.getResourceBundle(language, "studio"), language),
        language,
      ).toEqual([]);
    }
  }
});
