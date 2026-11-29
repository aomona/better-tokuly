import { createFileRoute } from "@tanstack/react-router";
import { RemoteProfileScreen } from "#/features/federation/remote-profile-screen";

export const Route = createFileRoute("/_app/fediverse/$address")({ component: RemoteProfile });

function RemoteProfile() {
  const { address } = Route.useParams();
  return <RemoteProfileScreen address={address} />;
}
