import { useLocalSearchParams } from "expo-router";
import { CountdownScreen } from "#/features/plans/countdowns/countdown-screen";

export default function Countdown() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <CountdownScreen countdownId={id ?? ""} />;
}
