import { createFileRoute } from "@tanstack/react-router";
import { validateNewChannelSearch } from "#/features/video/studio/channel-create-search";
import { NewChannelScreen } from "#/features/video/studio/channel-form";

export const Route = createFileRoute("/_app/studio/channels/new")({
  validateSearch: validateNewChannelSearch,
  component: ChannelPage,
});

function ChannelPage() {
  const continuation = Route.useSearch();
  return <NewChannelScreen continuation={continuation} />;
}
