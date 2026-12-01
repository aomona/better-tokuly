import { useLocalSearchParams } from "expo-router";
import { ControlRoomScreen } from "#/features/live/studio/control-room-screen";

export default function ControlRoom() {
  const { id } = useLocalSearchParams<{ id: string }>();
  return <ControlRoomScreen streamId={id ?? ""} />;
}
