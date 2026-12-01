import { useLocalSearchParams } from "expo-router";
import { AnniversaryScreen } from "#/features/plans/anniversaries/anniversary-screen";

export default function Anniversary() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <AnniversaryScreen anniversaryId={id ?? ""} />;
}
