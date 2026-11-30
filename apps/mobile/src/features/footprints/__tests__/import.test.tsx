import { QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { create, geo, media } from "@tokuly/api";
import * as DocumentPicker from "expo-document-picker";
import type { ReactNode } from "react";
import { Alert, type AlertButton } from "react-native";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { currentAccount, isActive } from "#/features/session/account";
import { api } from "#/lib/api";
import { uploadAndProcess } from "#/lib/upload";
import { testQueryClient } from "#/testing/query";
import { ImportScreen } from "../import-screen";

jest.mock("#/lib/api", () => ({ api: jest.fn(), apiWith: jest.fn(), authClient: jest.fn() }));
jest.mock("#/lib/upload", () => ({ uploadAndProcess: jest.fn() }));
jest.mock("#/features/session/account", () => ({ currentAccount: jest.fn(), isActive: jest.fn() }));
jest.mock("#/features/session/store", () => ({
  useMe: () => ({ timeZone: "Asia/Tokyo", user: { id: "me" } }),
}));
jest.mock("expo-router", () => ({ router: { push: jest.fn(), back: jest.fn() } }));
jest.mock("expo-document-picker", () => ({ getDocumentAsync: jest.fn() }));

const completed = create(geo.ImportSchema, {
  id: "i1",
  status: geo.ImportStatus.COMPLETED,
  fileName: "walk.gpx",
  formats: [geo.ImportFormat.GPX],
  newCellCount: 1234n,
  newCountryCount: 1,
  newAdmin1Count: 2,
  suggestionCount: 1,
});
const reading = create(geo.ImportSchema, {
  id: "i2",
  status: geo.ImportStatus.READING,
  fileName: "takeout.zip",
  bytesRead: 50n,
  bytesTotal: 100n,
  pointsRead: 300n,
});
const cafe = create(geo.PlaceSuggestionSchema, {
  id: "s1",
  importId: "i1",
  source: geo.PlaceSuggestionSource.IMPORT,
  suggestedName: "いつものカフェ",
  center: { lat: 35.68, lng: 139.75 },
});

/** The account's import and place services; every write is listed. */
function servicesWith(imports: geo.Import[]) {
  const written: { name: string; request: unknown }[] = [];
  const write = (name: string) => (request: unknown) => {
    written.push({ name, request });
    return Promise.resolve({ import: imports[0], place: { name: "いつものカフェ" } });
  };
  const client = {
    service: () => ({
      listImports: async () => ({ imports }),
      listPlaceSuggestions: async () => ({ suggestions: [cafe] }),
      startImport: write("start"),
      setImportShared: write("share"),
      cancelImport: write("cancel"),
      undoImport: write("undo"),
      createPlace: write("create"),
      dismissPlaceSuggestion: write("dismiss"),
    }),
  };
  jest.mocked(api).mockReturnValue(client as never);
  jest
    .mocked(currentAccount)
    .mockReturnValue({ sessionId: "s1", userId: "me", api: client as never });
  jest.mocked(isActive).mockReturnValue(true);
  return written;
}

function show(children: ReactNode) {
  const cache = testQueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <SafeAreaProvider
      initialMetrics={{
        frame: { x: 0, y: 0, width: 320, height: 640 },
        insets: { top: 0, left: 0, right: 0, bottom: 0 },
      }}
    >
      <QueryClientProvider client={cache}>{children}</QueryClientProvider>
    </SafeAreaProvider>,
  );
}

beforeEach(() => {
  jest.spyOn(Alert, "alert").mockImplementation(() => {});
});
afterEach(() => {
  jest.clearAllMocks();
  jest.restoreAllMocks();
});

describe("the import screen", () => {
  it("shares nothing unless asked, and reads a picked file into an import", async () => {
    const written = servicesWith([]);
    jest.mocked(DocumentPicker.getDocumentAsync).mockResolvedValue({
      canceled: false,
      assets: [{ uri: "file:///walk.gpx", name: "walk.gpx", mimeType: "application/gpx+xml" }],
    } as never);
    jest.mocked(uploadAndProcess).mockResolvedValue(create(media.AssetSchema, { id: "a1" }));
    await show(<ImportScreen />);

    expect(await screen.findByText("まだインポートしていないよ")).toBeTruthy();
    const share = screen.getByTestId("import-share");
    expect(share.props.accessibilityState?.checked ?? share.props.value).toBeFalsy();
    expect(screen.getByText(/「行ったことがある場所」として/)).toBeTruthy();

    fireEvent.press(screen.getByTestId("import-choose"));
    await waitFor(() => expect(written.map((entry) => entry.name)).toEqual(["start"]));
    expect(jest.mocked(uploadAndProcess).mock.calls[0]?.[1].purpose).toBe(
      media.AssetPurpose.LOCATION_IMPORT,
    );
    expect(written[0]?.request).toEqual({ assetId: "a1", shared: false });
  });

  it("sums a completed import up, and adds or drops its suggestions", async () => {
    const written = servicesWith([completed]);
    await show(<ImportScreen />);

    expect(await screen.findByText("新しく 1,234 マス・1か国・2都道府県を解放!")).toBeTruthy();
    expect(await screen.findByText("いつものカフェ")).toBeTruthy();
    fireEvent.press(screen.getByTestId("import-suggestion-accept"));
    await waitFor(() => expect(written.at(-1)?.name).toBe("create"));
    expect(written.at(-1)?.request).toMatchObject({ name: "いつものカフェ", suggestionId: "s1" });

    fireEvent.press(screen.getByTestId("import-suggestion-dismiss"));
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "dismiss", request: { suggestionId: "s1" } }),
    );

    // Undone only once confirmed.
    fireEvent.press(screen.getByTestId("import-undo"));
    expect(written.some((entry) => entry.name === "undo")).toBe(false);
    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
    buttons.find((button) => button.style === "destructive")?.onPress?.();
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "undo", request: { importId: "i1" } }),
    );
  });

  it("shows how far an import being read is, and stops it; no second file meanwhile", async () => {
    const written = servicesWith([reading]);
    await show(<ImportScreen />);

    expect(await screen.findByText("300 地点を読んだ")).toBeTruthy();
    expect(screen.getByLabelText("読みこみの進み具合").props.accessibilityValue.now).toBe(50);
    expect(screen.getByText("いまインポート中だよ。終わるまで待ってね")).toBeTruthy();
    // Stopped only once confirmed: what was read so far goes with it.
    fireEvent.press(screen.getByTestId("import-cancel"));
    expect(written.some((entry) => entry.name === "cancel")).toBe(false);
    const buttons = jest.mocked(Alert.alert).mock.calls.at(-1)?.[2] as AlertButton[];
    buttons.find((button) => button.style === "destructive")?.onPress?.();
    await waitFor(() =>
      expect(written.at(-1)).toEqual({ name: "cancel", request: { importId: "i2" } }),
    );
  });
});
