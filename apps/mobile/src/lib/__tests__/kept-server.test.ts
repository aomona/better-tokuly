/**
 * The chosen server is read back through the checks it passed when it was
 * chosen: a value that is not one (edited, corrupted) is no server.
 */
it("does not talk to a kept value that is not a server's origin", async () => {
  const store = jest.requireMock("expo-secure-store") as typeof import("expo-secure-store");
  await store.setItemAsync("tokuly.server", "https://tokuly.example/api?x=1");
  const { SERVER_URL, OFFERED_SERVER } = require("#/lib/config") as typeof import("#/lib/config");
  // A test build is a development one: it falls back to the address it offers.
  expect(SERVER_URL).toBe(OFFERED_SERVER);
});
