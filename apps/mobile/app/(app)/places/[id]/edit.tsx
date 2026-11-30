import { useLocalSearchParams } from "expo-router";
import { EditPlaceScreen } from "#/features/places/place-editor-screen";

export default function EditPlace() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <EditPlaceScreen key={id} placeId={id} />;
}
