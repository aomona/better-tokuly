import type { DeckParams } from "#/seams/deck";
import { NoteScreen } from "./note-screen";

/** A note opened inside a deck column (`./deck-column.ts`): its page, as `/notes/<id>` shows it. */
export function NoteDetail({ params }: { params: DeckParams }) {
  const noteId = params.noteId ?? "";
  return <NoteScreen key={noteId} noteId={noteId} />;
}
