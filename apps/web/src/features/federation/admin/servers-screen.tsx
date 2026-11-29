import { useInfiniteQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { federation, toDate } from "@tokuly/api";
import { policyKey } from "@tokuly/core/federation";
import { nextCursor } from "@tokuly/core/query";
import { Plus, Search } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { TextArea, TextField } from "#/components/ui/field";
import { LoadMore } from "#/components/ui/load-more";
import { EmptyState, Skeleton } from "#/components/ui/page";
import { useStaffAccess } from "#/features/admin";
import { api } from "#/lib/api";
import { cn } from "#/lib/cn";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";

const adminClient = () => api().service(federation.FederationAdminService);
const KEY = ["federation", "admin"] as const;

type PolicyName = "none" | "silence" | "limit" | "suspend";
const POLICIES: { name: PolicyName; value: federation.InstancePolicy }[] = [
  { name: "none", value: federation.InstancePolicy.UNSPECIFIED },
  { name: "silence", value: federation.InstancePolicy.SILENCE },
  { name: "limit", value: federation.InstancePolicy.LIMIT },
  { name: "suspend", value: federation.InstancePolicy.SUSPEND },
];
const FILTERS = ["all", "silence", "limit", "suspend"] as const;
type Filter = (typeof FILTERS)[number];

const TINT: Record<PolicyName, string> = {
  none: "bg-surface-2 text-ink-soft",
  silence: "bg-sky/50 text-ink",
  limit: "bg-lime/60 text-[#17122b]",
  suspend: "bg-danger text-white",
};

/** `/admin/federation`: the servers federation brought here, what is decided about them, and why. */
export function ServersScreen() {
  const { t } = useTranslation("federation");
  const access = useStaffAccess();
  return (
    <div className="h-full overflow-y-auto">
      <header className="glass sticky top-0 z-20 border-b-2 border-line">
        <div className="flex h-14 items-center gap-2 px-4">
          <h1 className="min-w-0 flex-1 truncate text-lg font-black">{t("staff.title")}</h1>
        </div>
      </header>
      <div className="px-4 pt-4 pb-32 md:pb-10">
        {access.moderator ? (
          <Servers />
        ) : (
          <EmptyState emoji="🔐" title={t("staff.gateTitle")} body={t("staff.gateBody")} />
        )}
      </div>
    </div>
  );
}

function PolicyBadge({ policy }: { policy: federation.InstancePolicy }) {
  const { t } = useTranslation("federation");
  const name = policyKey(policy);
  return (
    <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-black", TINT[name])}>
      {t(`staff.policies.${name}`)}
    </span>
  );
}

function Servers() {
  const { t, i18n } = useTranslation("federation");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [deciding, setDeciding] = useState<{ host: string; policy: federation.InstancePolicy }>();
  const policy = POLICIES.find((entry) => entry.name === filter)?.value;
  const instances = useInfiniteQuery({
    queryKey: [...KEY, "instances", filter, query.trim()],
    queryFn: ({ pageParam, signal }) =>
      adminClient().listInstances(
        {
          policy: filter === "all" ? undefined : policy,
          query: query.trim(),
          page: { cursor: pageParam, limit: 30 },
        },
        { signal },
      ),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  });
  const rows = instances.data?.pages.flatMap((page) => page.instances) ?? [];
  const when = (at: Parameters<typeof toDate>[0]) =>
    toDate(at)?.toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }) ?? "";

  return (
    <div className="flex max-w-4xl flex-col gap-4">
      <p className="text-sm text-ink-soft">{t("staff.lead")}</p>
      <div className="flex flex-wrap items-end gap-2">
        <div className="flex gap-1 rounded-full bg-surface-2 p-1" role="tablist">
          {FILTERS.map((name) => (
            <button
              key={name}
              type="button"
              role="tab"
              aria-selected={filter === name}
              onClick={() => setFilter(name)}
              className={cn(
                "rounded-full px-3 py-1.5 text-sm font-black",
                filter === name ? "sticker-sm bg-surface" : "text-ink-soft",
              )}
            >
              {t(`staff.filters.${name}`)}
            </button>
          ))}
        </div>
        <TextField
          className="min-w-48 flex-1"
          aria-label={t("staff.search")}
          placeholder={t("staff.search")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          trailing={<Search className="size-4 text-ink-faint" aria-hidden />}
        />
        <Button
          variant="secondary"
          icon={<Plus className="size-4" />}
          onClick={() => setDeciding({ host: "", policy: federation.InstancePolicy.SILENCE })}
        >
          {t("staff.decideNew")}
        </Button>
      </div>

      <section className="overflow-clip rounded-2xl border-2 border-line bg-surface">
        {instances.isPending ? (
          <Skeleton className="h-40" />
        ) : rows.length === 0 ? (
          <p className="px-4 py-6 text-center text-sm text-ink-soft">{t("staff.empty")}</p>
        ) : (
          <ul className="divide-y-2 divide-line">
            {rows.map((instance) => (
              <li
                key={instance.host}
                className="flex flex-wrap items-center gap-3 px-4 py-3"
                data-testid="instance"
              >
                <div className="min-w-0 flex-1">
                  <p className="flex items-center gap-2">
                    <span className="truncate font-mono font-black">{instance.host}</span>
                    <PolicyBadge policy={instance.policy} />
                  </p>
                  <p className="mt-0.5 text-xs text-ink-soft">
                    {t("staff.counts", {
                      accounts: instance.accountCount.toString(),
                      followers: instance.followerCount.toString(),
                      following: instance.followingCount.toString(),
                      interactions: instance.interactionCount.toString(),
                    })}
                  </p>
                  <p className="text-xs text-ink-faint">
                    {t("staff.lastSeen", { when: when(instance.lastSeenAt) })}
                  </p>
                  {instance.reason && <p className="mt-1 text-sm">{instance.reason}</p>}
                </div>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => setDeciding({ host: instance.host, policy: instance.policy })}
                >
                  {t("staff.change")}
                </Button>
              </li>
            ))}
          </ul>
        )}
        <LoadMore query={instances} />
      </section>

      <Decisions />
      {deciding && <DecideDialog initial={deciding} onClose={() => setDeciding(undefined)} />}
    </div>
  );
}

function Decisions() {
  const { t, i18n } = useTranslation("federation");
  const actions = useInfiniteQuery({
    queryKey: [...KEY, "actions"],
    queryFn: ({ pageParam, signal }) =>
      adminClient().listInstanceActions(
        { host: "", page: { cursor: pageParam, limit: 30 } },
        { signal },
      ),
    initialPageParam: "",
    getNextPageParam: nextCursor,
  });
  const rows = actions.data?.pages.flatMap((page) => page.actions) ?? [];
  return (
    <section className="overflow-clip rounded-2xl border-2 border-line bg-surface">
      <h2 className="border-b-2 border-line px-4 py-2 text-sm font-black">{t("staff.log")}</h2>
      {actions.isPending ? (
        <Skeleton className="h-24" />
      ) : rows.length === 0 ? (
        <p className="px-4 py-4 text-sm text-ink-soft">{t("staff.logEmpty")}</p>
      ) : (
        <ul className="divide-y-2 divide-line">
          {rows.map((action) => (
            <li key={action.id} className="px-4 py-2.5 text-sm" data-testid="instance-action">
              <p className="flex flex-wrap items-center gap-2">
                <span className="font-mono font-black">{action.host}</span>
                <PolicyBadge policy={action.policyBefore} />
                <span aria-hidden>→</span>
                <PolicyBadge policy={action.policyAfter} />
                <span className="text-xs text-ink-faint">
                  {toDate(action.createdAt)?.toLocaleString(i18n.language, {
                    dateStyle: "medium",
                    timeStyle: "short",
                  })}
                  {action.staff &&
                    ` · ${t("staff.by", { name: action.staff.displayName || action.staff.handle })}`}
                </span>
              </p>
              <p className="mt-0.5">{action.reason}</p>
            </li>
          ))}
        </ul>
      )}
      <LoadMore query={actions} />
    </section>
  );
}

function DecideDialog({
  initial,
  onClose,
}: {
  initial: { host: string; policy: federation.InstancePolicy };
  onClose(): void;
}) {
  const { t } = useTranslation("federation");
  const queryClient = useQueryClient();
  const [host, setHost] = useState(initial.host);
  const [policy, setPolicy] = useState(initial.policy);
  const [reason, setReason] = useState("");
  const save = useMutation({
    mutationFn: () =>
      adminClient().setInstancePolicy({ host: host.trim(), policy, reason: reason.trim() }),
    onSuccess: () => {
      toast.success(
        t("staff.saved", { host: host.trim(), policy: t(`staff.policies.${policyKey(policy)}`) }),
      );
      onClose();
      return queryClient.invalidateQueries({ queryKey: KEY });
    },
    onError: (error) => toast.error(errorMessage(error, { namespace: "federation" })),
  });
  const suspending = policy === federation.InstancePolicy.SUSPEND;
  return (
    <Dialog
      open
      onOpenChange={(open) => !open && onClose()}
      title={t("staff.dialogTitle", { host: host || "…" })}
      footer={
        <Button
          variant={suspending ? "danger" : "primary"}
          disabled={!host.trim() || !reason.trim() || save.isPending}
          onClick={() => save.mutate()}
        >
          {t("staff.save")}
        </Button>
      }
    >
      <div className="flex flex-col gap-4">
        {!initial.host && (
          <TextField
            label={t("staff.host")}
            placeholder="mastodon.example"
            value={host}
            onChange={(event) => setHost(event.target.value)}
            autoCapitalize="none"
            spellCheck={false}
          />
        )}
        <fieldset className="flex flex-col gap-2">
          <legend className="px-1 pb-1 text-sm font-bold">{t("staff.policy")}</legend>
          {POLICIES.map((entry) => (
            <label
              key={entry.name}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-2xl border-2 px-3 py-2",
                policy === entry.value ? "border-ink" : "border-line",
              )}
            >
              <input
                type="radio"
                name="policy"
                className="mt-1"
                checked={policy === entry.value}
                onChange={() => setPolicy(entry.value)}
              />
              <span>
                <span className="block font-black">{t(`staff.policies.${entry.name}`)}</span>
                <span className="block text-xs text-ink-soft">
                  {t(`staff.policyHints.${entry.name}`)}
                </span>
              </span>
            </label>
          ))}
        </fieldset>
        <TextArea
          label={t("staff.reason")}
          hint={t("staff.reasonHint")}
          maxLength={500}
          value={reason}
          onChange={(event) => setReason(event.target.value)}
        />
        {suspending && <p className="text-sm font-bold text-danger">{t("staff.suspendConfirm")}</p>}
      </div>
    </Dialog>
  );
}
