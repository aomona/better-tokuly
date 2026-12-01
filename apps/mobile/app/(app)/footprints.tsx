import { useLocalSearchParams } from "expo-router";
import { FootprintsScreen } from "#/features/footprints/footprints-screen";

export default function Footprints() {
  const { user } = useLocalSearchParams<{ user?: string }>();
  return <FootprintsScreen userId={typeof user === "string" && user ? user : undefined} />;
}
