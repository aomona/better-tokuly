import { QueryClientProvider } from "@tanstack/react-query";
import { act, render, screen } from "@testing-library/react-native";
import { testQueryClient } from "#/testing/query";
import { MapTitle } from "../map-hud";

const mockReverseGeocode = jest.fn();
jest.mock("#/features/places/data", () => ({
  placeClient: () => ({ reverseGeocode: mockReverseGeocode }),
}));

beforeEach(() => {
  jest.useFakeTimers();
  mockReverseGeocode.mockReset();
});

afterEach(() => jest.useRealTimers());

it("shows a heading immediately, coalesces nearby pans, and keeps the old name during lookup", async () => {
  const first = Promise.withResolvers<{ result: { name: string; region: string } }>();
  const next = Promise.withResolvers<{ result: { name: string; region: string } }>();
  mockReverseGeocode.mockReturnValueOnce(first.promise).mockReturnValueOnce(next.promise);

  const client = testQueryClient();
  const title = (center: [number, number]) => (
    <QueryClientProvider client={client}>
      <MapTitle center={center} zoom={11} />
    </QueryClientProvider>
  );
  const view = await render(title([139.7, 35.66]));
  expect(screen.getByText("マップ")).toBeOnTheScreen();
  await act(async () => {
    first.resolve({ result: { name: "渋谷区", region: "東京都" } });
    await jest.advanceTimersByTimeAsync(1);
  });
  expect(screen.getByText("渋谷区")).toBeOnTheScreen();

  await view.rerender(title([139.71, 35.67]));
  await act(() => jest.advanceTimersByTimeAsync(150));
  await view.rerender(title([139.715, 35.675]));
  await act(() => jest.advanceTimersByTimeAsync(150));
  expect(mockReverseGeocode).toHaveBeenCalledTimes(1);
  expect(screen.getByText("渋谷区")).toBeOnTheScreen();

  await act(() => jest.advanceTimersByTimeAsync(100));
  expect(mockReverseGeocode).toHaveBeenCalledTimes(2);
  expect(screen.getByText("渋谷区")).toBeOnTheScreen();
  await act(async () => {
    next.reject(new Error("Offline"));
    await jest.advanceTimersByTimeAsync(1);
  });
  expect(screen.getByText("マップ")).toBeOnTheScreen();
});

it("shows the region as the heading when the server has no place name", async () => {
  mockReverseGeocode.mockResolvedValue({ result: { region: "東京都" } });
  await render(
    <QueryClientProvider client={testQueryClient()}>
      <MapTitle center={[139.7, 35.66]} zoom={11} />
    </QueryClientProvider>,
  );
  await act(() => jest.advanceTimersByTimeAsync(1));
  expect(screen.getByText("東京都")).toBeOnTheScreen();
});
