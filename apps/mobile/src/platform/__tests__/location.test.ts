import * as Location from "expo-location";
import { positionSoon } from "../location";

jest.mock("expo-location", () => ({
  Accuracy: { Balanced: 3, High: 4 },
  getCurrentPositionAsync: jest.fn(),
  getLastKnownPositionAsync: jest.fn(),
}));

const fix = (latitude: number, ageMs = 0) =>
  ({
    coords: { latitude, longitude: 139.7, accuracy: 20 },
    timestamp: Date.now() - ageMs,
  }) as never;

describe("positionSoon", () => {
  it("takes a fresh fix that comes in time", async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockResolvedValue(fix(35.1));
    expect((await positionSoon(1_000))?.lat).toBe(35.1);
  });

  it("falls back to the last known fix when a fresh one takes too long", async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => {}));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(fix(35.2));
    expect((await positionSoon(10))?.lat).toBe(35.2);
  });

  it("takes no last fix older than a few minutes", async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockReturnValue(new Promise(() => {}));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(fix(35.2, 4 * 60_000));
    expect(await positionSoon(10)).toBeNull();
    expect(Location.getLastKnownPositionAsync).toHaveBeenLastCalledWith({ maxAge: 3 * 60_000 });
  });

  it("is null when the device knows nothing", async () => {
    jest.mocked(Location.getCurrentPositionAsync).mockRejectedValue(new Error("off"));
    jest.mocked(Location.getLastKnownPositionAsync).mockResolvedValue(null);
    expect(await positionSoon(10)).toBeNull();
  });
});
