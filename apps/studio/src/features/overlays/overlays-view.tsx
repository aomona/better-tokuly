import { useMutation, useQueryClient } from "@tanstack/react-query";
import type { live } from "@tokuly/api";
import {
  liveKeys,
  OVERLAY_KINDS,
  OVERLAY_LIMIT,
  type OverlayKindKey,
  overlayKindKey,
} from "@tokuly/core/live";
import { BarChart3, BellRing, MessageSquare, Plus, RefreshCw, Target } from "lucide-react";
import { type ComponentType, useState } from "react";
import { useTranslation } from "react-i18next";
import { toast } from "sonner";
import { Button } from "#/components/button";
import { Dialog } from "#/components/dialog";
import { overlayClient } from "#/lib/api";
import { cn } from "#/lib/cn";
import { errorMessage } from "#/lib/errors";
import { TextInput } from "./fields";
import { OverlayEditor } from "./overlay-editor";
import { useOverlayPresets, useOverlays } from "./queries";

const ICONS: Record<OverlayKindKey, ComponentType<{ className?: string }>> = {
  chatBox: MessageSquare,
  alertBox: BellRing,
  goal: Target,
  poll: BarChart3,
};

/** The channel's OBS widgets: the list on the left, the one picked on the right. */
export function OverlaysView({ channelId }: { channelId: string }) {
  const { t } = useTranslation("live");
  const studio = useTranslation("studio").t;
  const overlays = useOverlays(channelId);
  const presets = useOverlayPresets();
  const [selectedId, setSelectedId] = useState("");
  const [adding, setAdding] = useState(false);

  const list = overlays.data ?? [];
  const selected = list.find((overlay) => overlay.id === selectedId) ?? list[0];
  return (
    <div className="flex min-h-0 flex-1">
      <aside className="flex w-72 shrink-0 flex-col gap-3 border-r-2 border-line p-3">
        <Button
          icon={<Plus />}
          disabled={list.length >= OVERLAY_LIMIT}
          onClick={() => setAdding(true)}
        >
          {t("overlays.add")}
        </Button>
        <nav
          className="min-h-0 flex-1 overflow-y-auto"
          aria-label={t("overlays.title")}
          data-testid="overlay-list"
        >
          {overlays.isError ? (
            <Button
              variant="ghost"
              size="sm"
              icon={<RefreshCw />}
              onClick={() => overlays.refetch()}
            >
              {studio("streams.reload")}
            </Button>
          ) : (
            <ul className="flex flex-col gap-1">
              {list.map((overlay) => {
                const key = overlayKindKey(overlay.kind);
                const Icon = ICONS[key];
                return (
                  <li key={overlay.id}>
                    <button
                      type="button"
                      aria-current={overlay.id === selected?.id}
                      onClick={() => setSelectedId(overlay.id)}
                      data-testid="overlay-row"
                      className={cn(
                        "flex w-full items-center gap-3 rounded-2xl px-3 py-2 text-left",
                        overlay.id === selected?.id ? "bg-brand-soft" : "hover:bg-surface-2",
                      )}
                    >
                      <Icon className="size-4 shrink-0" />
                      <span className="flex min-w-0 flex-col">
                        <span className="truncate text-sm font-black">
                          {overlay.name || t(`overlays.kinds.${key}`)}
                        </span>
                        <span className="text-xs font-bold text-ink-faint">
                          {t(`overlays.kinds.${key}`)}
                        </span>
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </nav>
      </aside>
      <main className="min-w-0 flex-1 overflow-y-auto">
        {overlays.isPending || presets.isPending ? null : selected ? (
          <div className="mx-auto flex max-w-6xl flex-col gap-4 p-6">
            <div>
              <h1 className="text-xl font-black">
                {selected.name || t(`overlays.kinds.${overlayKindKey(selected.kind)}`)}
              </h1>
              <p className="mt-1 text-sm text-ink-soft">{t("overlays.lead")}</p>
            </div>
            <OverlayEditor
              // A new token is a new URL: the form starts over from what is stored.
              key={`${selected.id}:${selected.token}`}
              overlay={selected}
              presets={presets.data ?? []}
              channelId={channelId}
            />
          </div>
        ) : (
          <div className="grid h-full place-items-center p-6 text-center">
            <div className="max-w-sm">
              <p className="text-5xl" aria-hidden>
                🧩
              </p>
              <h1 className="mt-3 text-xl font-black">{t("overlays.emptyTitle")}</h1>
              <p className="mt-2 text-sm text-ink-soft">{t("overlays.lead")}</p>
            </div>
          </div>
        )}
      </main>
      <AddOverlayDialog
        channelId={channelId}
        open={adding}
        onClose={() => setAdding(false)}
        onAdded={setSelectedId}
      />
    </div>
  );
}

/** Adds a widget of a kind; it opens right away with its URL. */
function AddOverlayDialog({
  channelId,
  open,
  onClose,
  onAdded,
}: {
  channelId: string;
  open: boolean;
  onClose(): void;
  onAdded(overlayId: string): void;
}) {
  const { t } = useTranslation("live");
  const queryClient = useQueryClient();
  const [kind, setKind] = useState<live.OverlayKind>(OVERLAY_KINDS[0].kind);
  const [name, setName] = useState("");
  const add = useMutation({
    mutationFn: () =>
      overlayClient().createOverlay({
        channelId,
        kind,
        name: name.trim() || t(`overlays.kinds.${overlayKindKey(kind)}`),
        preset: "",
        customCss: "",
      }),
    onSuccess: ({ overlay }) => {
      if (overlay) {
        queryClient.setQueryData<live.Overlay[]>(liveKeys.overlays(channelId), (current) => [
          ...(current ?? []),
          overlay,
        ]);
        onAdded(overlay.id);
      }
      setName("");
      toast.success(t("overlays.created"));
      onClose();
    },
    onError: (error) => toast.error(errorMessage(error)),
  });
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t("overlays.addTitle")}
      footer={
        <Button loading={add.isPending} onClick={() => add.mutate()}>
          {t("overlays.create")}
        </Button>
      }
    >
      <fieldset className="grid grid-cols-2 gap-2">
        <legend className="mb-2 text-sm font-bold">{t("overlays.kind")}</legend>
        {OVERLAY_KINDS.map((entry) => {
          const Icon = ICONS[entry.key];
          return (
            <button
              key={entry.key}
              type="button"
              aria-pressed={kind === entry.kind}
              onClick={() => setKind(entry.kind)}
              className={cn(
                "flex flex-col items-start gap-1 rounded-2xl border-2 p-3 text-left",
                kind === entry.kind ? "border-ink bg-brand-soft" : "border-line",
              )}
            >
              <Icon className="size-5" />
              <span className="text-sm font-black">{t(`overlays.kinds.${entry.key}`)}</span>
              <span className="text-xs text-ink-soft">{t(`overlays.kindHints.${entry.key}`)}</span>
            </button>
          );
        })}
      </fieldset>
      <div className="mt-4">
        <TextInput
          label={t("overlays.name")}
          hint={t("overlays.nameHint")}
          value={name}
          maxLength={50}
          onChange={(event) => setName(event.target.value)}
        />
      </div>
    </Dialog>
  );
}
