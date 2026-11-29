import ipaddr from "ipaddr.js";

/**
 * The server an app talks to, as the person typed it: `tokuly.example`,
 * `https://tokuly.example/` or `tokuly.example:8443` all name the origin
 * `https://tokuly.example(:8443)`. Read by the platform's `URL`; only the
 * origin is kept, never a path, a query or credentials.
 *
 * Only `https` is taken, except `http` to this machine or a private network
 * (a dev server, an emulator's `10.0.2.2`) when the build allows it; such
 * an address typed bare (`localhost:3000`) is taken as `http` then.
 */
export type ServerAddress = { origin: string } | { problem: "invalid" | "insecure" };

export function serverAddress(input: string, options: { allowLocalHttp: boolean }): ServerAddress {
  // A Japanese keyboard may type it full-width (`ｔｏｋｕｌｙ．ｅｘａｍｐｌｅ`): NFKC makes it ASCII.
  const text = input.normalize("NFKC").trim();
  if (!text) return { problem: "invalid" };
  const bare = !/^[a-z][a-z\d+.-]*:\/\//i.test(text);
  let url: URL;
  try {
    url = new URL(bare ? `https://${text}` : text);
  } catch {
    return { problem: "invalid" };
  }
  // A bare local address in development is the dev server, which speaks plain http.
  if (bare && options.allowLocalHttp && isLocal(url.hostname)) url.protocol = "http:";
  if (!url.hostname || url.username || url.password) return { problem: "invalid" };
  if (url.protocol === "https:") return { origin: url.origin };
  if (url.protocol !== "http:") return { problem: "invalid" };
  return options.allowLocalHttp && isLocal(url.hostname)
    ? { origin: url.origin }
    : { problem: "insecure" };
}

/** This machine or a private network: `localhost`, a loopback, private or link-local address. */
function isLocal(hostname: string): boolean {
  if (hostname === "localhost" || hostname.endsWith(".localhost")) return true;
  const host = hostname.replace(/^\[|\]$/g, "");
  if (!ipaddr.isValid(host)) return false;
  const address = ipaddr.process(host);
  return ["loopback", "private", "linkLocal", "uniqueLocal"].includes(address.range());
}

/**
 * A kept server, read back through the checks it passed when it was chosen:
 * an origin and nothing more, `https` unless the build takes local `http`.
 * Anything else (edited by hand, corrupted, kept by a development build) is
 * no server, and the person chooses one again.
 */
export function keptServer(
  value: string | null,
  options: { allowLocalHttp: boolean },
): string | null {
  if (!value) return null;
  const address = serverAddress(value, options);
  return "origin" in address && address.origin === value ? address.origin : null;
}
