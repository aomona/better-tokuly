import { useLocalSearchParams } from "expo-router";
import { PlanSplitScreen } from "#/features/plans/split-screen";

export default function PlanSplit() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanSplitScreen planId={id ?? ""} />;
}
