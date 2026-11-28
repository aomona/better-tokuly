import { useQuery, useQueryClient } from "@tanstack/react-query";
import { type Api, federation } from "@tokuly/api";
import { federationKeys, federationQueries, unavailableText } from "@tokuly/core/federation";
import { router } from "expo-router";
import { KeyRound, Share2 } from "lucide-react-native";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Alert, Share, Text, View } from "react-native";
import { SwitchRow } from "#/components/form-rows";
import { Page, Row, Section, Spinner } from "#/components/page";
import { currentAccount, isActive } from "#/features/session/account";
import { webScreenHref } from "#/features/web/handoff";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { useTheme } from "#/lib/theme";

const service = (from: Api) => from.service(federation.FederationService);

/**
 * The account on Misskey, Mastodon and other servers, as on the web
 * (`settings/federation`): the switch, the address and what is shared.
 * Followers there and the signing key open on the web.
 */
export function FederationScreen() {
  const { t } = useTranslation("federation");
  const { colors } = useTheme();
  const query = useQueryClient();
  const { data } = useQuery(federationQueries.settings(() => service(api())));
  const [saving, setSaving] = useState(false);
  const settings = data?.settings;
  if (!settings) return <Spinner />;
  const unavailable = unavailableText(settings.unavailableReason);

  const save = async (enabled: boolean) => {
    // The change is the account's that made it, even if another one is active by the answer.
    const account = currentAccount();
    if (!account) return;
    setSaving(true);
    try {
      const response = await service(account.api).updateFederationSettings({ enabled });
      if (!isActive(account)) return;
      query.setQueryData(federationKeys.settings, response);
      Alert.alert(enabled ? t("toast.on") : t("toast.off"));
    } catch (error) {
      if (isActive(account)) Alert.alert(errorMessage(error, { namespace: "federation" }));
    } finally {
      if (isActive(account)) setSaving(false);
    }
  };
  const turnOff = () =>
    Alert.alert(t("off.title"), t("off.body"), [
      { text: t("common:actions.cancel"), style: "cancel" },
      { text: t("off.confirm"), style: "destructive", onPress: () => void save(false) },
    ]);

  return (
    <Page testID="federation-screen">
      <Section title={t("group")} lead={t("lead")}>
        <SwitchRow
          testID="federation-toggle"
          label={t("toggle")}
          hint={
            unavailable
              ? t(unavailable)
              : settings.enabled
                ? t("onHint", { address: settings.address })
                : t("offHint")
          }
          value={settings.enabled}
          disabled={saving || (!settings.enabled && !!unavailable)}
          onChange={(next) => (next ? void save(true) : turnOff())}
        />
      </Section>
      {settings.enabled && (
        <Section title={t("address.label")}>
          <View className="px-4 pt-3">
            <Text selectable className="font-mono text-base font-bold text-ink">
              {settings.address}
            </Text>
          </View>
          <Row
            testID="federation-share"
            icon={<Share2 size={20} color={colors.ink} />}
            label={t("address.share")}
            onPress={() => void Share.share({ message: settings.address })}
          />
          <Row
            testID="federation-web"
            icon={<KeyRound size={20} color={colors.ink} />}
            label={t("web.title")}
            hint={t("web.hint")}
            onPress={() => router.push(webScreenHref("/settings/federation") as never)}
          />
        </Section>
      )}
      <Section title={t("what.title")}>
        <View className="gap-2 px-4 py-3">
          <Text className="text-sm text-ink">{t("what.goes")}</Text>
          <Text className="text-sm text-ink-soft">{t("what.stays")}</Text>
        </View>
      </Section>
    </Page>
  );
}
