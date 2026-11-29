import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { type federation, toDate } from "@tokuly/api";
import { isRemoteAddress, normalizeAddress } from "@tokuly/core/federation";
import { Check, Copy, Globe, KeyRound, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { ConfirmDialog } from "#/components/ui/confirm";
import { TextField } from "#/components/ui/field";
import { LoadMore } from "#/components/ui/load-more";
import { Skeleton } from "#/components/ui/page";
import { SwitchRow } from "#/components/ui/switch";
import { Group, SettingsPage } from "#/features/settings/shell/settings-page";
import { errorMessage, reasonText } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { federationClient, federationKeys, federationQueries, unavailableText } from "./data";
import { RemoteAccountCard } from "./remote-account";

/** A follower about to be removed, and whether for good. */
type Removal = { follower: federation.RemoteFollower; block: boolean };

/** `/settings/federation`: the account on Misskey, Mastodon and other servers. */
export function FederationScreen() {
  const { t, i18n } = useTranslation("federation");
  const queryClient = useQueryClient();
  const settings = useQuery(federationQueries.settings(federationClient));
  const current = settings.data?.settings;
  const enabled = current?.enabled ?? false;
  const unavailable = unavailableText(current?.unavailableReason);
  const [confirmOff, setConfirmOff] = useState(false);
  const [confirmRotate, setConfirmRotate] = useState(false);

  const saved = (next: federation.FederationSettings | undefined) => {
    queryClient.setQueryData(federationKeys.settings, { ...settings.data, settings: next });
    return queryClient.invalidateQueries({ queryKey: federationKeys.followers });
  };
  const update = useMutation({
    mutationFn: (on: boolean) => federationClient().updateFederationSettings({ enabled: on }),
    onSuccess: (response) => {
      setConfirmOff(false);
      toast.success(response.settings?.enabled ? t("toast.on") : t("toast.off"));
      return saved(response.settings);
    },
    onError: (error) => {
      setConfirmOff(false);
      toast.error(errorMessage(error, { namespace: "federation" }));
    },
  });
  const rotate = useMutation({
    mutationFn: () => federationClient().rotateFederationKey({}),
    onSuccess: (response) => {
      setConfirmRotate(false);
      toast.success(t("key.rotated"));
      return saved(response.settings);
    },
    onError: (error) => {
      setConfirmRotate(false);
      toast.error(errorMessage(error, { namespace: "federation" }));
    },
  });

  const keyMade = toDate(current?.keyCreatedAt)?.toLocaleDateString(i18n.language, {
    dateStyle: "medium",
  });

  return (
    <SettingsPage title={t("title")}>
      <Group title={t("group")} lead={t("lead")} flush>
        {settings.isPending ? (
          <Skeleton className="h-16" />
        ) : (
          <SwitchRow
            label={
              <span className="inline-flex items-center gap-2">
                <Globe className="size-4" aria-hidden />
                {t("toggle")}
              </span>
            }
            hint={
              unavailable
                ? t(unavailable)
                : enabled
                  ? t("onHint", { address: current?.address })
                  : t("offHint")
            }
            checked={enabled}
            disabled={update.isPending || (!enabled && !!unavailable)}
            onChange={(next) => (next ? update.mutate(true) : setConfirmOff(true))}
          />
        )}
      </Group>

      {enabled && current && (
        <>
          <Group title={t("address.label")}>
            <AddressRow address={current.address} />
          </Group>
          <Following />
          <Followers />
          <HiddenServers />
          <Group title={t("key.title")}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm text-ink-soft">
                <KeyRound className="size-4" aria-hidden />
                {keyMade && t("key.created", { when: keyMade })}
              </span>
              <Button variant="secondary" size="sm" onClick={() => setConfirmRotate(true)}>
                {t("key.rotate")}
              </Button>
            </div>
          </Group>
        </>
      )}

      <Group title={t("what.title")}>
        <p className="text-sm leading-relaxed">{t("what.goes")}</p>
        <p className="mt-2 text-sm leading-relaxed text-ink-soft">{t("what.stays")}</p>
      </Group>

      <ConfirmDialog
        open={confirmOff}
        onOpenChange={setConfirmOff}
        title={t("off.title")}
        description={t("off.body")}
        confirmLabel={t("off.confirm")}
        danger
        loading={update.isPending}
        onConfirm={() => update.mutate(false)}
      />
      <ConfirmDialog
        open={confirmRotate}
        onOpenChange={setConfirmRotate}
        title={t("key.confirmTitle")}
        description={t("key.confirmBody")}
        confirmLabel={t("key.confirm")}
        loading={rotate.isPending}
        onConfirm={() => rotate.mutate()}
      />
    </SettingsPage>
  );
}

function AddressRow({ address }: { address: string }) {
  const { t } = useTranslation("federation");
  const [copied, setCopied] = useState(false);
  const copy = async () => {
    await navigator.clipboard.writeText(address);
    setCopied(true);
    toast.success(t("address.copied"));
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <div className="flex items-center gap-3">
      <code className="min-w-0 flex-1 truncate font-mono text-[15px] font-bold">{address}</code>
      <Button
        variant="secondary"
        size="sm"
        icon={copied ? <Check className="size-4" /> : <Copy className="size-4" />}
        onClick={copy}
      >
        {t("address.copy")}
      </Button>
    </div>
  );
}

/** Finding accounts elsewhere by address, and the ones the caller follows. */
function Following() {
  const { t } = useTranslation("federation");
  const [text, setText] = useState("");
  const [address, setAddress] = useState("");
  const found = useQuery({
    ...federationQueries.account(federationClient, address),
    enabled: !!address,
  });
  const following = useInfiniteQuery(federationQueries.following(federationClient));
  const rows = following.data?.pages.flatMap((page) => page.accounts) ?? [];
  const find = () => {
    const typed = text.trim();
    if (isRemoteAddress(typed)) setAddress(normalizeAddress(typed));
    else if (/^https?:\/\//.test(typed)) setAddress(typed);
    else toast.error(reasonText("INVALID_ADDRESS", { namespace: "federation" }));
  };

  return (
    <>
      <Group title={t("following.search")} lead={t("following.searchHint")}>
        <form
          className="flex items-end gap-2"
          onSubmit={(event) => {
            event.preventDefault();
            find();
          }}
        >
          <TextField
            className="min-w-0 flex-1"
            aria-label={t("following.search")}
            placeholder={t("following.placeholder")}
            value={text}
            onChange={(event) => setText(event.target.value)}
            autoCapitalize="none"
            autoCorrect="off"
            spellCheck={false}
          />
          <Button
            type="submit"
            icon={<Search className="size-4" />}
            disabled={!text.trim() || found.isFetching}
          >
            {t("following.find")}
          </Button>
        </form>
        {address && (
          <div className="mt-4">
            {found.isFetching ? (
              <Skeleton className="h-28" />
            ) : found.data?.account ? (
              <RemoteAccountCard account={found.data.account} />
            ) : found.error ? (
              <p className="text-sm font-bold text-danger">
                {errorMessage(found.error, { namespace: "federation" })}
              </p>
            ) : null}
          </div>
        )}
      </Group>
      <Group title={t("following.title")} flush>
        {following.isPending ? (
          <Skeleton className="h-14" />
        ) : rows.length === 0 ? (
          <p className="px-3 py-3 text-sm text-ink-soft">{t("following.empty")}</p>
        ) : (
          <ul>
            {rows.map((account) => (
              <li key={account.actorUrl}>
                <RemoteAccountCard account={account} compact />
              </li>
            ))}
          </ul>
        )}
        <LoadMore query={following} />
      </Group>
    </>
  );
}

/** The servers the caller hides, each one a tap from being shown again. */
function HiddenServers() {
  const { t } = useTranslation("federation");
  const queryClient = useQueryClient();
  const hidden = useInfiniteQuery(federationQueries.hiddenServers(federationClient));
  const hosts = hidden.data?.pages.flatMap((page) => page.hosts) ?? [];
  const unhide = useMutation({
    mutationFn: (host: string) => federationClient().unhideRemoteServer({ host }),
    onSuccess: (_, host) => {
      toast.success(t("servers.shown", { host }));
      return queryClient.invalidateQueries({ queryKey: federationKeys.all });
    },
    onError: (error) => toast.error(errorMessage(error, { namespace: "federation" })),
  });
  if (!hidden.isPending && hosts.length === 0) return null;
  return (
    <Group title={t("servers.title")} flush>
      {hidden.isPending ? (
        <Skeleton className="h-14" />
      ) : (
        <ul>
          {hosts.map((host) => (
            <li
              key={host}
              className="flex items-center gap-3 rounded-2xl px-3 py-2"
              data-testid="hidden-server"
            >
              <span className="min-w-0 flex-1 truncate font-mono font-bold">{host}</span>
              <Button
                variant="ghost"
                size="sm"
                disabled={unhide.isPending}
                onClick={() => unhide.mutate(host)}
              >
                {t("servers.unhide")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <LoadMore query={hidden} />
    </Group>
  );
}

function Followers() {
  const { t } = useTranslation("federation");
  const queryClient = useQueryClient();
  const followers = useInfiniteQuery(federationQueries.followers(federationClient));
  const rows = followers.data?.pages.flatMap((page) => page.followers) ?? [];
  const [removal, setRemoval] = useState<Removal>();

  const remove = useMutation({
    mutationFn: ({ follower, block }: Removal) =>
      federationClient().removeRemoteFollower({ followerId: follower.id, block }),
    onSuccess: (_, { block }) => {
      setRemoval(undefined);
      toast.success(block ? t("followers.blocked") : t("followers.removed"));
      return queryClient.invalidateQueries({ queryKey: federationKeys.all });
    },
    onError: (error) => {
      setRemoval(undefined);
      toast.error(errorMessage(error, { namespace: "federation" }));
    },
  });

  return (
    <Group title={t("followers.title")} flush>
      {followers.isPending ? (
        <Skeleton className="h-14" />
      ) : rows.length === 0 ? (
        <p className="px-3 py-3 text-sm text-ink-soft">{t("followers.empty")}</p>
      ) : (
        <ul>
          {rows.map((follower) => (
            <li key={follower.id} className="flex items-center gap-3 rounded-2xl px-3 py-2">
              <span className="min-w-0 flex-1">
                <span className="block truncate font-bold">
                  {follower.displayName || follower.address}
                </span>
                <span className="block truncate text-sm text-ink-soft">{follower.address}</span>
              </span>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRemoval({ follower, block: false })}
              >
                {t("followers.remove")}
              </Button>
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setRemoval({ follower, block: true })}
              >
                {t("followers.block")}
              </Button>
            </li>
          ))}
        </ul>
      )}
      <LoadMore query={followers} />
      <ConfirmDialog
        open={!!removal}
        onOpenChange={(open) => !open && setRemoval(undefined)}
        title={
          removal?.block
            ? t("followers.blockTitle", { address: removal.follower.address })
            : t("followers.removeTitle", { address: removal?.follower.address })
        }
        description={removal?.block ? t("followers.blockBody") : t("followers.removeBody")}
        confirmLabel={removal?.block ? t("followers.block") : t("followers.remove")}
        danger={removal?.block}
        loading={remove.isPending}
        onConfirm={() => removal && remove.mutate(removal)}
      />
    </Group>
  );
}
