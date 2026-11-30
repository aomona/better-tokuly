import { useLocalSearchParams } from "expo-router";
import { EventsScreen } from "#/features/community/events-screen";

export default function Events() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  return <EventsScreen key={handle} handle={handle} />;
}
