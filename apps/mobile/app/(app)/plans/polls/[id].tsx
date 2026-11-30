import { useLocalSearchParams } from "expo-router";
import { PollScreen } from "#/features/plans/polls/poll-screen";

export default function Poll() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PollScreen pollId={id ?? ""} />;
}
