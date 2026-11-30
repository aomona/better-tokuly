import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, fromDate, notes } from "@tokuly/api";
import type { ReactNode } from "react";
import { Alert } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { api } from "#/lib/api";
import { testQueryClient } from "#/testing/query";
import { EditNoteSheet, HistorySheet } from "../edit-sheet";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));
let mockActive = true;
jest.mock("#/features/session/account", () => ({
  currentAccount: () => ({ userId: "me" }),
  isActive: () => mockActive,
}));

const note = create(notes.NoteSchema, {
  id: "n1",
  text: "おはよう",
  editCount: 1,
  attachmentDetails: [{ assetId: "a1", altText: "ねこ", sensitive: false }],
});

/** One account's note service; every edit is listed. */
function notesOf() {
  const sent: unknown[] = [];
  const client = {
    service: () => ({
      editNote: async (request: unknown) => {
        sent.push(request);
        return { note: create(notes.NoteSchema, { id: "n1", text: "おはよう!" }) };
      },
      listNoteEdits: async () => ({
        edits: [{ version: 1, text: "おはよ", replacedAt: fromDate(new Date()) }],
      }),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  return sent;
}

function show(children: ReactNode) {
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 390, height: 800 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={testQueryClient()}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => jest.spyOn(Alert, "alert").mockImplementation(() => {}));
afterEach(() => {
  mockActive = true;
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe("editing a note", () => {
  it("saves new words only when they changed, keeping the attachments", async () => {
    const sent = notesOf();
    const onClose = jest.fn();
    await show(<EditNoteSheet note={note} onClose={onClose} />);
    expect(screen.getByTestId("note-edit-save").props.accessibilityState?.disabled).toBe(true);
    await fireEvent.changeText(screen.getByTestId("note-edit-text"), "おはよう!");
    await fireEvent.press(screen.getByTestId("note-edit-save"));
    await waitFor(() => expect(sent).toHaveLength(1));
    expect(sent[0]).toMatchObject({
      noteId: "n1",
      text: "おはよう!",
      attachmentDetails: [{ assetId: "a1", altText: "ねこ", sensitive: false }],
    });
    await waitFor(() => expect(onClose).toHaveBeenCalled());
  });

  it("shows nothing of a save under an account that took over meanwhile", async () => {
    const sent = notesOf();
    const onClose = jest.fn();
    await show(<EditNoteSheet note={note} onClose={onClose} />);
    await fireEvent.changeText(screen.getByTestId("note-edit-text"), "おはよう!");
    mockActive = false;
    await fireEvent.press(screen.getByTestId("note-edit-save"));
    await waitFor(() => expect(sent).toHaveLength(1));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(Alert.alert).not.toHaveBeenCalled();
    expect(onClose).not.toHaveBeenCalled();
  });

  it("shows the earlier versions", async () => {
    notesOf();
    await show(<HistorySheet note={note} onClose={jest.fn()} />);
    expect(await screen.findByText("おはよ")).toBeTruthy();
    expect(screen.getByText(/第1版/)).toBeTruthy();
  });
});
