import { Effect, Stream } from "effect";
import { ConnectError, Tokuly, TokulyEffectClient, geo } from "../src/index.ts";

const client = new TokulyEffectClient({
  baseUrl: process.env.TOKULY_BASE_URL ?? "http://127.0.0.1:8080",
  accessToken: process.env.TOKULY_ACCESS_TOKEN,
  clientPlatform: "typescript-effect-example",
});

// Unary RPCs are Effects. Connect errors (code, message, details, metadata
// incl. `x-tokuly-error`) flow in the error channel as `ConnectError`.
const program = Effect.gen(function* () {
  const caps = yield* client.auth.getAuthCapabilities({});
  console.log("passkeys available:", caps.capabilities?.passkeysAvailable);

  // Server-streaming RPCs are Streams, decoded incrementally.
  const updates = yield* Stream.runCollect(
    Stream.take(client.service(geo.LocationService).watchFriendLocations({}), 3),
  );
  console.log(`received ${updates.length} streaming updates`);
});

// The same client can be shared through a Layer.
const Live = Tokuly.Live({
  baseUrl: process.env.TOKULY_BASE_URL ?? "http://127.0.0.1:8080",
  accessToken: process.env.TOKULY_ACCESS_TOKEN,
  clientPlatform: "typescript-effect-example",
});

const layered = Effect.flatMap(Tokuly, (shared) => shared.auth.getAuthCapabilities({}));

function report(error: unknown): void {
  if (error instanceof ConnectError) {
    console.error(`Tokuly request failed [${error.code}]: ${error.message}`);
    const reason = error.metadata.get("x-tokuly-error");
    if (reason) console.error(`x-tokuly-error: ${reason}`);
  } else {
    console.error("Tokuly request failed:", error);
  }
  process.exitCode = 1;
}

await Effect.runPromise(Effect.catchAll(program, (error) => Effect.sync(() => report(error))));
await Effect.runPromise(
  Effect.catchAll(
    Effect.provide(layered, Live),
    (error) => Effect.sync(() => report(error)),
  ),
);
