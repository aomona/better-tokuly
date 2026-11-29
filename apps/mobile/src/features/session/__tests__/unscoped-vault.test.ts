/**
 * An install from before vaults were per server, updated, then moved to
 * another server: the old vault's tokens were issued by the build's server,
 * and only its vault may hold them.
 */
const BUILD_ORIGIN = "http://localhost:3000";
const CHOSEN = "https://b.example";

it("moves the old vault into the build server's vault, whichever server is chosen now", async () => {
  const store = jest.requireMock("expo-secure-store") as typeof import("expo-secure-store");
  await store.setItemAsync("tokuly.server", CHOSEN);
  await store.setItemAsync("tokuly.session.active", "rt-a");
  await store.setItemAsync("tokuly.session.parked", JSON.stringify({ "s-a2": "rt-a2" }));
  await store.setItemAsync("tokuly.session.departed", JSON.stringify({}));
  // Read now: the server this run talks to is the one chosen above.
  const { SERVER_URL } = require("#/lib/config") as typeof import("#/lib/config");
  const vault = require("../vault") as typeof import("../vault");
  expect(SERVER_URL).toBe(CHOSEN);

  await vault.adoptUnscopedVault();

  const build = vault.vaultKeys(BUILD_ORIGIN);
  expect(await store.getItemAsync(build.active)).toBe("rt-a");
  expect(await store.getItemAsync(build.parked)).toBe(JSON.stringify({ "s-a2": "rt-a2" }));
  expect(await store.getItemAsync(vault.VAULT.active)).toBeNull();
  expect(await store.getItemAsync(vault.VAULT.parked)).toBeNull();
  expect(await store.getItemAsync("tokuly.session.active")).toBeNull();
  expect(await vault.knownServers()).toEqual([BUILD_ORIGIN]);
});

it("files each origin under a scope of its own", () => {
  const { serverScope } = require("#/lib/config") as typeof import("#/lib/config");
  expect(serverScope("https://x.example:8443")).not.toBe(serverScope("https://x.example_8443"));
  expect(serverScope("https://tokuly.example:8443")).toMatch(/^[A-Za-z0-9_-]+$/);
});
