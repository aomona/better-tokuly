import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { identity, toDate } from "@tokuly/api";
import { formatterLocale } from "@tokuly/i18n/language";
import { Download, PackageOpen, TriangleAlert } from "lucide-react";
import { toast } from "sonner";
import { Button } from "#/components/ui/button";
import { accountClient } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { Group } from "../shell/settings-page";

/** How long a finished archive can be downloaded (`DATA_EXPORT_STATE_EXPIRED` after that). */
const LINK_DAYS = 7;

const exportsKey = ["identity", "dataExports"] as const;

const { PENDING, READY, FAILED } = identity.DataExportState;

/** Asks for an archive of everything Tokuly holds about the account, and hands it out when ready. */
export function ExportCard({ me }: { me: identity.Me }) {
  const { t, i18n } = useTranslation("settings");
  const queryClient = useQueryClient();
  const exports = useQuery({
    queryKey: exportsKey,
    queryFn: async () => (await accountClient().listDataExports({})).exports,
    // While one is being put together, look again now and then.
    refetchInterval: (query) => (query.state.data?.[0]?.state === PENDING ? 5000 : false),
  });
  const latest = exports.data?.[0];
  const current = latest && [PENDING, READY, FAILED].includes(latest.state) ? latest : undefined;

  const start = useMutation({
    mutationFn: () => accountClient().requestDataExport({}),
    onSuccess: () => {
      toast.success(t("data.export.requestedToast"));
      return queryClient.invalidateQueries({ queryKey: exportsKey });
    },
    onError: (error) => toast.error(errorMessage(error, { namespace: "settings" })),
  });

  const when = (date: Date | undefined) =>
    date?.toLocaleString(i18n.language, { dateStyle: "medium", timeStyle: "short" }) ?? "";

  return (
    <Group title={t("data.export.title")} lead={t("data.export.lead")}>
      {current ? (
        <div
          role="status"
          className="flex items-start gap-3 rounded-2xl bg-brand-soft p-4"
          data-testid="export-state"
        >
          {current.state === FAILED ? (
            <TriangleAlert className="mt-0.5 size-6 shrink-0 text-danger" />
          ) : (
            <PackageOpen className="mt-0.5 size-6 shrink-0 text-brand" />
          )}
          <div className="min-w-0">
            <p className="font-black">
              {current.state === READY
                ? t("data.export.ready")
                : current.state === FAILED
                  ? t("data.export.failed")
                  : t("data.export.requested", { date: when(toDate(current.requestedAt)) })}
            </p>
            <p className="mt-1 text-sm leading-relaxed text-ink-soft">
              {current.state === READY
                ? t("data.export.readyBody", { date: when(toDate(current.expiresAt)) })
                : current.state === FAILED
                  ? t("data.export.failedBody")
                  : me.email
                    ? t("data.export.requestedBody", { email: me.email })
                    : t("data.export.requestedNoEmail")}
            </p>
            {current.state === READY && (
              <Button
                size="sm"
                className="mt-3"
                icon={<Download className="size-4" />}
                onClick={() => window.open(current.downloadUrl, "_blank", "noopener")}
              >
                {t("data.export.download", { size: fileSize(current.sizeBytes, i18n.language) })}
              </Button>
            )}
          </div>
        </div>
      ) : (
        <p className="text-sm leading-relaxed text-ink-soft">
          {me.email
            ? t("data.export.how", { email: me.email, days: LINK_DAYS })
            : t("data.export.howNoEmail", { days: LINK_DAYS })}
        </p>
      )}
      <Button
        size="sm"
        variant={current ? "secondary" : "primary"}
        className="mt-4"
        loading={start.isPending}
        disabled={current?.state === PENDING}
        onClick={() => start.mutate()}
      >
        {current ? t("data.export.again") : t("data.export.request")}
      </Button>
    </Group>
  );
}

function fileSize(bytes: bigint, locale: string): string {
  const kilobytes = Number(bytes) / 1000;
  const [value, unit] = kilobytes < 1000 ? [kilobytes, "kilobyte"] : [kilobytes / 1000, "megabyte"];
  return new Intl.NumberFormat(formatterLocale(locale, Intl.NumberFormat), {
    style: "unit",
    unit,
    maximumFractionDigits: 1,
  }).format(value);
}
