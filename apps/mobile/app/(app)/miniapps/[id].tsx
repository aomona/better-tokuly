import { useLocalSearchParams } from "expo-router";
import { MiniAppScreen } from "#/features/miniapps/screen";

/** `/miniapps/<id>?p=<card path>&c=<conversation>`: an approved mini app, opened from a card. */
export default function MiniApp() {
  const { id, p, c } = useLocalSearchParams<{ id: string; p?: string; c?: string }>();
  return <MiniAppScreen appId={id} path={p} conversationId={c} />;
}
