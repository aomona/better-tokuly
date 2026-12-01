import { createFileRoute } from "@tanstack/react-router";
import { InviteScreen } from "#/features/friends/invite-screen";

/**
 * `/invite/<code>`: a friend invite link (`GetMyInvite`'s URL, its QR code).
 * It shows who invited you — also to someone without an account, who is sent
 * through sign-up and comes back here — so it lives outside the signed-in
 * layout and renders in the browser only.
 */
export const Route = createFileRoute("/invite/$code")({ ssr: false, component: InvitePage });

function InvitePage() {
  const { code } = Route.useParams();
  return <InviteScreen key={code} code={code} />;
}
