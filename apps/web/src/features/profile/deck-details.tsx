import type { DeckParams } from "#/seams/deck";
import { ProfileScreen } from "./profile-screen";

/** A profile opened inside a deck column (`./deck-column.ts`): its page, as `/u/<handle>` shows it. */
export function ProfileDetail({ params }: { params: DeckParams }) {
  const handle = params.handle ?? "";
  return <ProfileScreen key={handle} handle={handle} />;
}
