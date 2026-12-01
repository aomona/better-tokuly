import { useLocalSearchParams } from "expo-router";
import { PlanNewScreen } from "#/features/plans/plan-new-screen";

export default function NewPlan() {
  const { invite, handle, day } = useLocalSearchParams<{
    invite?: string;
    handle?: string;
    day?: string;
  }>();
  return <PlanNewScreen inviteId={invite} inviteHandle={handle} day={day} />;
}
