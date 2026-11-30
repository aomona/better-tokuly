import { useLocalSearchParams } from "expo-router";
import { NewEventScreen } from "#/features/community/new-event-screen";

export default function NewEvent() {
  const { handle } = useLocalSearchParams<{ handle: string }>();
  return <NewEventScreen key={handle} handle={handle} />;
}
