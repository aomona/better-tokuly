import { useLocalSearchParams } from "expo-router";
import { PlanChecklistScreen } from "#/features/plans/checklist-screen";

export default function PlanChecklist() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanChecklistScreen planId={id ?? ""} />;
}
