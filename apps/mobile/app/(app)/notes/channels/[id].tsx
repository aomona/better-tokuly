import { useLocalSearchParams } from "expo-router";
import { ChannelScreen } from "#/features/notes/channels-screen";

export default function Channel() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ChannelScreen key={id} channelId={id} />;
}
