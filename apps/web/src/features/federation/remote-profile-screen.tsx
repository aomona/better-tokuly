import { useQuery } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { errorReason } from "@tokuly/api";
import { normalizeAddress } from "@tokuly/core/federation";
import { Card } from "#/components/ui/card";
import { EmptyState, Page, Skeleton } from "#/components/ui/page";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { federationClient, federationQueries } from "./data";
import { RemoteAccountCard } from "./remote-account";

/** `/fediverse/$address`: an account on another server, to follow or block. */
export function RemoteProfileScreen({ address }: { address: string }) {
  const { t } = useTranslation("federation");
  const lookup = useQuery(federationQueries.account(federationClient, normalizeAddress(address)));
  const off = errorReason(lookup.error) === "FEDERATION_OFF";
  return (
    <Page title={t("account.title")} back={{ fallback: "/settings/federation" }}>
      {lookup.isPending ? (
        <Skeleton className="h-40" />
      ) : lookup.data?.account ? (
        <Card className="p-4">
          <RemoteAccountCard account={lookup.data.account} />
        </Card>
      ) : (
        <EmptyState
          emoji={off ? "🌐" : "🔍"}
          title={
            off ? t("account.offHint") : errorMessage(lookup.error, { namespace: "federation" })
          }
          action={
            off ? (
              <Link to="/settings/federation" className="font-bold text-brand hover:underline">
                {t("title")}
              </Link>
            ) : undefined
          }
        />
      )}
    </Page>
  );
}
