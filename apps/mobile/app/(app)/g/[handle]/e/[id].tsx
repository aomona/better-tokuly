import { useLocalSearchParams } from "expo-router";
import { EventScreen } from "#/features/community/event-screen";

export default function Event() {
  const { handle, id } = useLocalSearchParams<{ handle: string; id: string }>();
  return <EventScreen key={id} handle={handle} eventId={id} />;
}
