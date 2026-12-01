import { useMutation } from "@tanstack/react-query";
import { identity } from "@tokuly/api";
import { formatUtcOffset, searchTimeZones, zoneLabel } from "@tokuly/core/format/time-zone";
import { type Language, normalizeLanguage, SUPPORTED_LANGUAGES } from "@tokuly/i18n";
import { Check, Search } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { Button } from "#/components/button";
import { ChoiceRow } from "#/components/form-rows";
import { Section } from "#/components/page";
import { Sheet } from "#/components/sheet";
import { asAccount } from "#/features/session/as-account";
import { errorMessage } from "#/lib/errors";
import { setAppLanguage } from "#/lib/language";
import { useTheme } from "#/lib/theme";
import { deviceZone } from "#/platform/device";
import { adoptMe } from "../data";
import { allZones, offsetOf } from "./time-zones";

/** Languages are named in themselves, so the list reads the same in every language. */
const LANGUAGE_NAMES: Record<Language, string> = { ja: "日本語", en: "English" };

/** Most zones listed at once; typing narrows the rest down. */
const MAX_ZONES_SHOWN = 60;

const offsetText = (zone: string) => {
  const minutes = offsetOf(zone);
  return minutes === undefined ? "" : formatUtcOffset(minutes);
};

/** Language of the app (and of mails from Tokuly) and the account's time zone. */
export function RegionSection({ me }: { me: identity.Me }) {
  const { t, i18n } = useTranslation("settings");
  const [picking, setPicking] = useState(false);
  const device = deviceZone();
  // Language and time zone are stored with the profile on the account.
  const save = useMutation({
    mutationFn: (patch: { locale?: string; timeZone?: string }) =>
      asAccount(async (account) => {
        const response = await account.api.service(identity.AccountService).updateProfile(patch);
        return adoptMe(account, response.me);
      }),
    onSuccess: (done, patch) => {
      if (done && patch.timeZone) Alert.alert(t("account.region.timeZoneSaved"));
    },
    onError: (error) => Alert.alert(errorMessage(error, { namespace: "settings" })),
  });
  const changeLanguage = async (language: Language) => {
    // The app switches at once; the account remembers it for mails and other devices.
    await setAppLanguage(language);
    save.mutate({ locale: language });
  };
  return (
    <Section title={t("account.region.title")}>
      <ChoiceRow<Language>
        testID="account-language"
        label={t("account.region.language")}
        hint={t("account.region.languageHint")}
        value={normalizeLanguage(i18n.language)}
        choices={SUPPORTED_LANGUAGES.map((value) => ({ value, label: LANGUAGE_NAMES[value] }))}
        onChange={(language) => void changeLanguage(language)}
      />
      <View className="gap-3 p-4">
        <Text className="text-base font-bold text-ink">{t("account.region.timeZone")}</Text>
        <View className="flex-row items-center gap-3">
          <View className="flex-1">
            <Text testID="account-time-zone" className="font-bold text-ink">
              {zoneLabel(me.timeZone)}
            </Text>
            <Text className="text-sm text-ink-soft">{offsetText(me.timeZone)}</Text>
          </View>
          <Button
            testID="account-time-zone-change"
            size="sm"
            variant="secondary"
            onPress={() => setPicking(true)}
          >
            {t("account.region.changeTimeZone")}
          </Button>
        </View>
        <Text className="text-xs text-ink-soft">{t("account.region.timeZoneHint")}</Text>
        {device !== me.timeZone && (
          <Button
            testID="account-time-zone-device"
            size="sm"
            variant="lime"
            loading={save.isPending && save.variables?.timeZone === device}
            onPress={() => save.mutate({ timeZone: device })}
          >
            {t("account.region.useDeviceZone", { zone: zoneLabel(device) })}
          </Button>
        )}
      </View>
      <TimeZoneSheet
        visible={picking}
        current={me.timeZone}
        onClose={() => setPicking(false)}
        onPick={(timeZone) => {
          setPicking(false);
          if (timeZone !== me.timeZone) save.mutate({ timeZone });
        }}
      />
    </Section>
  );
}

function TimeZoneSheet({
  visible,
  current,
  onPick,
  onClose,
}: {
  visible: boolean;
  current: string;
  onPick(zone: string): void;
  onClose(): void;
}) {
  const { t } = useTranslation("settings");
  const { colors } = useTheme();
  const [query, setQuery] = useState("");
  // Before anything is typed, the zones most likely wanted lead the list: the current one and this device's.
  const likely = query.trim() ? [] : [...new Set([current, deviceZone()])];
  const names = allZones().map((zone) => zone.name);
  const matches = [
    ...likely,
    ...searchTimeZones(names, query).filter((name) => !likely.includes(name)),
  ];
  const shown = matches.slice(0, MAX_ZONES_SHOWN);
  return (
    <Sheet visible={visible} onClose={onClose} testID="account-time-zone-sheet">
      <View className="gap-3 px-2 pt-2">
        <Text className="px-2 text-lg font-black text-ink">{t("account.region.pickTimeZone")}</Text>
        <View className="h-12 flex-row items-center gap-2 rounded-control border-2 border-line bg-surface px-4">
          <Search size={18} color={colors["ink-faint"]} />
          <TextInput
            testID="account-time-zone-search"
            accessibilityLabel={t("account.region.searchTimeZone")}
            placeholder={t("account.region.searchTimeZone")}
            placeholderTextColor={colors["ink-faint"]}
            value={query}
            onChangeText={setQuery}
            autoCapitalize="none"
            autoCorrect={false}
            className="flex-1 text-base text-ink"
          />
        </View>
        <ScrollView className="h-80" keyboardShouldPersistTaps="handled">
          {shown.map((zone) => (
            <Pressable
              key={zone}
              testID={`account-zone-${zone}`}
              accessibilityRole="button"
              onPress={() => onPick(zone)}
              className="min-h-12 flex-row items-center gap-3 rounded-control px-3 active:bg-surface-2"
            >
              <Text className="flex-1 font-bold text-ink">{zoneLabel(zone)}</Text>
              <Text className="text-sm text-ink-soft">{offsetText(zone)}</Text>
              {zone === current && (
                <Check
                  size={18}
                  color={colors.brand}
                  accessibilityLabel={t("account.region.currentTimeZone")}
                />
              )}
            </Pressable>
          ))}
          {matches.length === 0 && (
            <Text className="px-3 py-8 text-center text-sm font-bold text-ink-faint">
              {t("account.region.noTimeZone")}
            </Text>
          )}
          {matches.length > shown.length && (
            <Text className="px-3 py-3 text-center text-sm text-ink-faint">
              {t("account.region.moreTimeZones", { count: matches.length - shown.length })}
            </Text>
          )}
        </ScrollView>
      </View>
    </Sheet>
  );
}
