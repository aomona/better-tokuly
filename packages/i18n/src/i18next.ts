import { formatterLocale } from "./language";

// A third-party i18next module runs after its services are set up and before resources are read.
// Use the same plural locale as the catalog checks while keeping i18next's resource key intact.
export const i18nextPluralLocales = {
  type: "3rdParty" as const,
  init({
    services,
  }: {
    services: {
      pluralResolver: {
        getRule(language: string, options?: Intl.PluralRulesOptions): Intl.PluralRules;
      };
    };
  }) {
    const resolver = services.pluralResolver;
    const getRule = resolver.getRule.bind(resolver);
    resolver.getRule = (language, options) =>
      getRule(formatterLocale(language, Intl.PluralRules), options);
  },
};
