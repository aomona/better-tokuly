import type { notes } from "@tokuly/api";
import type { ClientSource } from "../query";
import { notesKeys } from "./keys";

type Notes = ClientSource<typeof notes.NoteService>;

/**
 * Editing a note, the same on every app: its words and its content warning
 * change within the hour after posting (the server says when with
 * `viewer.canEdit`); its pictures keep their alt texts and marks; every
 * earlier version is kept.
 */

/** What `EditNote` takes: the new words and warning, the attachments as they are. */
export function editRequest(note: notes.Note, text: string, warning: string) {
  return {
    noteId: note.id,
    text,
    contentWarning: note.contentWarning,
    contentWarningText: warning,
    attachmentDetails: note.attachmentDetails.map(({ assetId, altText, sensitive }) => ({
      assetId,
      altText,
      sensitive,
    })),
  };
}

/** Whether an edit changes anything. */
export function editChanges(note: notes.Note, text: string, warning: string): boolean {
  return text !== note.text || warning !== note.contentWarningText;
}

/** A note's earlier versions, newest first. */
export function noteEditsQuery(client: Notes, noteId: string) {
  return {
    queryKey: notesKeys.edits(noteId),
    queryFn: async () => (await client().listNoteEdits({ noteId })).edits,
  };
}
