import { useLocalSearchParams } from "expo-router";
import { PlanCommentsScreen } from "#/features/plans/comments-screen";

export default function PlanComments() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <PlanCommentsScreen planId={id ?? ""} />;
}
