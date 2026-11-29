import { useQuery } from "@tanstack/react-query";
import { errorReason, federation } from "@tokuly/api";
import { federationQueries, normalizeAddress } from "@tokuly/core/federation";
import { router, useLocalSearchParams } from "expo-router";
import { useTranslation } from "react-i18next";
import { Text, View } from "react-native";
import { Button } from "#/components/button";
import { Page, Section, Spinner } from "#/components/page";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { RemoteAccountView } from "./remote-account";

/** `/fediverse/<address>`: an account on another server, to follow or block. */
export function RemoteProfileScreen() {
  const { t } = useTranslation("federation");
  const { address = "" } = useLocalSearchParams<{ address: string }>();
  const lookup = useQuery(
    federationQueries.account(
      () => api().service(federation.FederationService),
      normalizeAddress(decodeURIComponent(address)),
    ),
  );
  if (lookup.isPending) return <Spinner />;
  const account = lookup.data?.account;
  const off = errorReason(lookup.error) === "FEDERATION_OFF";
  return (
    <Page testID="remote-profile-screen">
      {account ? (
        <Section>
          <RemoteAccountView account={account} />
        </Section>
      ) : (
        <View className="items-center gap-3 px-6 py-14">
          <Text className="text-5xl">{off ? "🌐" : "🔍"}</Text>
          <Text className="text-center text-base font-black text-ink">
            {off ? t("account.offHint") : errorMessage(lookup.error, { namespace: "federation" })}
          </Text>
          {off && (
            <Button variant="secondary" onPress={() => router.push("/settings/federation")}>
              {t("title")}
            </Button>
          )}
        </View>
      )}
    </Page>
  );
}
