import { useQuery } from "@tanstack/react-query";
import type { common } from "@tokuly/api";
import type { Card } from "@tokuly/miniapp/protocol";
import { Check, Send } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "#/components/ui/button";
import { Dialog } from "#/components/ui/dialog";
import { FriendPicker } from "#/features/chat";
import { EmojiText } from "#/features/emoji";
import { useArmed } from "#/lib/armed";
import { useTranslation } from "#/lib/use-translation";
import { type dev, localized, miniAppClient, NS } from "./api";
import { AppIcon } from "./parts";

/**
 * The once-per-mini-app question: who is asking (name, icon, developer) and
 * every scope the approved manifest asks for, in the catalogue's words.
 * "Allow" works only once the sheet has been in front for a moment
 * (`useArmed`): the mini app chooses when the sheet appears, and must not be
 * able to time it under a tap meant for itself. Closing it is "not now",
 * until "Allow" was pressed (`busy`).
 */
export function ConsentSheet({
  open,
  miniApp,
  busy,
  onAllow,
  onDeny,
}: {
  open: boolean;
  miniApp: dev.MiniApp;
  /** The grant is on its way. */
  busy: boolean;
  onAllow(): void;
  onDeny(): void;
}) {
  const { t } = useTranslation(NS);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && !busy && onDeny()}
      title={t("consent.title", { name: miniApp.name })}
      description={t("consent.lead")}
      footer={open && <ConsentButtons busy={busy} onAllow={onAllow} onDeny={onDeny} />}
    >
      <div className="flex flex-col gap-4">
        <div className="flex items-center gap-3">
          <AppIcon icon={miniApp.icon} name={miniApp.name} className="size-12" />
          <div className="min-w-0">
            <p className="truncate font-black">
              <EmojiText text={miniApp.name} />
            </p>
            <p className="truncate text-sm text-ink-soft">
              {t("byline", { handle: miniApp.developer?.handle ?? "" })} · {miniApp.origin}
            </p>
          </div>
        </div>
        <ul className="flex flex-col gap-2" data-testid="mini-app-scopes">
          {miniApp.scopes.map((scope) => (
            <li key={scope.scope} className="flex gap-2.5 rounded-2xl bg-surface-2 px-3.5 py-3">
              <Check className="mt-0.5 size-4 shrink-0 text-brand" strokeWidth={3} />
              <span className="text-sm font-bold leading-relaxed">
                {localized(scope.description)}
              </span>
            </li>
          ))}
        </ul>
        <p className="text-xs leading-relaxed text-ink-faint">{t("consent.revokeHint")}</p>
      </div>
    </Dialog>
  );
}

function ConsentButtons({
  busy,
  onAllow,
  onDeny,
}: {
  busy: boolean;
  onAllow(): void;
  onDeny(): void;
}) {
  const { t } = useTranslation(NS);
  const armed = useArmed();
  return (
    <div className="flex w-full flex-col gap-2">
      <Button block disabled={!armed} loading={busy} onClick={() => armed && !busy && onAllow()}>
        {t("consent.allow")}
      </Button>
      <Button block variant="secondary" disabled={busy} onClick={onDeny}>
        {t("consent.deny")}
      </Button>
    </div>
  );
}

function SendButton({ ready, busy, onShare }: { ready: boolean; busy: boolean; onShare(): void }) {
  const { t } = useTranslation(NS);
  const armed = useArmed() && ready;
  return (
    <Button
      disabled={!armed}
      loading={busy}
      icon={<Send className="size-4" />}
      onClick={() => armed && !busy && onShare()}
    >
      {t("share.send")}
    </Button>
  );
}

/** The person picks up to `max` friends; only those are handed to the mini app. */
export function FriendsSheet({
  open,
  miniAppName,
  max,
  onPick,
  onCancel,
}: {
  open: boolean;
  miniAppName: string;
  max: number;
  onPick(friends: common.UserSummary[]): void;
  onCancel(): void;
}) {
  const { t } = useTranslation(NS);
  const [selected, setSelected] = useState<common.UserSummary[]>([]);
  const [shown, setShown] = useState<string[]>([]);
  useEffect(() => {
    if (open) setSelected([]);
  }, [open]);
  // Friends who cannot be handed to a mini app (minors) are shown, but not offered.
  const unshareable = useQuery({
    queryKey: ["miniapps", "unshareable", shown],
    queryFn: async () =>
      new Set((await miniAppClient().checkMiniAppFriends({ userIds: shown })).unshareableUserIds),
    enabled: open && shown.length > 0,
    staleTime: 60_000,
  });
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && onCancel()}
      title={t("friends.title")}
      description={t("friends.lead", { name: miniAppName, max })}
      className="sm:h-[min(40rem,calc(100dvh-4rem))]"
      footer={open && <GiveButton count={selected.length} onGive={() => onPick(selected)} />}
    >
      <FriendPicker
        selected={selected}
        onChange={setSelected}
        limit={max}
        onCandidates={setShown}
        unavailable={{ ids: unshareable.data ?? new Set(), reason: t("friends.unavailable") }}
      />
    </Dialog>
  );
}

/** Armed like "Allow": the mini app chooses when its sheets appear. */
function GiveButton({ count, onGive }: { count: number; onGive(): void }) {
  const { t } = useTranslation(NS);
  const armed = useArmed();
  return (
    <Button disabled={!armed || count === 0} onClick={() => armed && onGive()}>
      {t("friends.give", { count })}
    </Button>
  );
}

/**
 * What the mini app wants to post, as it will look. "Send" is armed like
 * "Allow": a tap meant for the mini app must not post as the person. Once
 * pressed, the sheet stays until the card is sent or failed.
 */
export function ShareSheet({
  open,
  miniApp,
  card,
  to,
  busy,
  onShare,
  onCancel,
}: {
  open: boolean;
  miniApp: dev.MiniApp;
  card: Card | undefined;
  /** The conversation's name: where the card goes. */
  to: string;
  /** The card is on its way. */
  busy: boolean;
  onShare(): void;
  onCancel(): void;
}) {
  const { t } = useTranslation(NS);
  return (
    <Dialog
      open={open}
      onOpenChange={(next) => !next && !busy && onCancel()}
      title={t("share.title")}
      description={t("share.lead", { name: miniApp.name, to: to || "…" })}
      // Not before the person can read where it goes; armed from when they can.
      footer={
        open && (
          <SendButton
            key={to ? "named" : "unnamed"}
            ready={Boolean(to)}
            busy={busy}
            onShare={onShare}
          />
        )
      }
    >
      {card && (
        <div
          className="rounded-[1.25rem] bg-brand px-3.5 py-2.5 text-on-brand"
          data-testid="mini-app-share-preview"
        >
          <p className="font-black break-words">
            <EmojiText text={card.title} />
          </p>
          {card.text && (
            <p className="whitespace-pre-wrap text-sm break-words">
              <EmojiText text={card.text} />
            </p>
          )}
          <p className="mt-2 flex items-center gap-2 rounded-2xl border-2 border-on-brand/30 bg-on-brand/10 p-2">
            <AppIcon icon={miniApp.icon} name={miniApp.name} className="size-7 rounded-lg" />
            <span className="truncate text-sm font-black">
              <EmojiText text={miniApp.name} />
            </span>
          </p>
        </div>
      )}
    </Dialog>
  );
}
