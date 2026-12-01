import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Link } from "@tanstack/react-router";
import { errorReason, identity, social } from "@tokuly/api";
import { appInviteUrl, friendInviteHref, friendKeys, friendQueries } from "@tokuly/core/friends";
import { toast } from "sonner";
import { Avatar } from "#/components/ui/avatar";
import { Button } from "#/components/ui/button";
import { Logo } from "#/components/ui/logo";
import { EmptyState } from "#/components/ui/page";
import { PaneSpinner } from "#/components/ui/spinner";
import { api } from "#/lib/api";
import { errorMessage } from "#/lib/errors";
import { useTranslation } from "#/lib/use-translation";
import { useSessionStatus } from "#/stores/session";

const friendClient = () => api().service(social.FriendService);

/**
 * What a friend invite link opens: who invited you, and one button to become
 * friends. Someone without an account is sent through sign-up (with the code,
 * so the inviter gets the intro) or sign-in and comes back here. On a phone
 * the app can take over (`tokuly://invite/<code>`).
 */
export function InviteScreen({ code }: { code: string }) {
  const { t } = useTranslation("friends");
  const status = useSessionStatus();
  const queryClient = useQueryClient();
  const here = friendInviteHref(code);
  const invite = useQuery({
    ...friendQueries.resolvedInvite(friendClient, code),
    // What the viewer is to the inviter is known once the session is.
    enabled: status !== "unknown",
  });
  const add = useMutation({
    mutationFn: (userId: string) =>
      friendClient().sendFriendRequest({
        target: { case: "userId", value: userId },
        source: social.FriendSource.INVITE_LINK,
      }),
    onSuccess: (response) => {
      toast.success(
        response.relationship === identity.Relationship.FRIENDS
          ? t("toast.accepted")
          : t("toast.sent"),
      );
      return queryClient.invalidateQueries({ queryKey: friendKeys.all });
    },
    onError: (error) => toast.error(errorMessage(error)),
  });

  const inviter = invite.data?.inviter;
  const relationship = add.data?.relationship ?? invite.data?.relationship;

  return (
    <main className="min-h-dvh bg-bg">
      <header className="mx-auto flex h-16 max-w-md items-center px-4">
        <Link to="/" aria-label="Tokuly">
          <Logo />
        </Link>
      </header>
      <div className="mx-auto max-w-md px-4 pb-16">
        {status === "unknown" || invite.isPending ? (
          <PaneSpinner />
        ) : !inviter ? (
          <EmptyState
            emoji="💔"
            title={
              errorReason(invite.error) === "INVITE_NOT_FOUND"
                ? t("link.invalid")
                : errorMessage(invite.error)
            }
            body={t("link.invalidBody")}
            action={
              <Link to="/">
                <Button variant="secondary">{t("link.home")}</Button>
              </Link>
            }
          />
        ) : (
          <article
            data-testid="friend-invite"
            className="sticker animate-pop-in flex flex-col items-center gap-3 rounded-card bg-surface px-5 py-8 text-center"
          >
            <Avatar user={inviter} size="xl" outlined />
            <h1 className="break-words text-2xl font-black leading-tight">
              {t("link.from", { name: inviter.displayName || inviter.handle })}
            </h1>
            <p className="text-sm text-ink-soft">@{inviter.handle}</p>
            <p className="leading-relaxed text-ink-soft">{t("link.lead")}</p>
            <div className="mt-3 flex w-full flex-col gap-2">
              {status !== "signedIn" ? (
                <>
                  <Link to="/signup" search={{ invite: code, redirect: here }}>
                    <Button block size="lg">
                      {t("link.signUp")}
                    </Button>
                  </Link>
                  <Link to="/login" search={{ redirect: here }}>
                    <Button block variant="secondary">
                      {t("link.signIn")}
                    </Button>
                  </Link>
                </>
              ) : relationship === identity.Relationship.SELF ? (
                <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold">
                  {t("link.mine")}
                </p>
              ) : relationship === identity.Relationship.FRIENDS ? (
                <>
                  <p className="font-black text-success">{t("link.friends")}</p>
                  <Link to="/friends">
                    <Button block variant="secondary">
                      {t("link.toFriends")}
                    </Button>
                  </Link>
                </>
              ) : relationship === identity.Relationship.REQUEST_SENT ? (
                <p className="rounded-2xl bg-surface-2 px-4 py-3 text-sm font-bold">
                  {t("link.sent")}
                </p>
              ) : (
                <Button
                  block
                  size="lg"
                  loading={add.isPending}
                  onClick={() => add.mutate(inviter.id)}
                >
                  {t("link.add")}
                </Button>
              )}
              {/* A phone with the app opens the same invite there; the button does nothing elsewhere. */}
              <a
                href={appInviteUrl(code)}
                className="mt-2 text-sm font-bold text-ink-soft underline underline-offset-4"
              >
                {t("link.openApp")}
              </a>
            </div>
          </article>
        )}
      </div>
    </main>
  );
}
