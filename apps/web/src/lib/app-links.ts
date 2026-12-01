/**
 * Android App Links: a phone opens this instance's links (an invite) in the
 * app instead of the browser once the instance says which app may. That is
 * `/.well-known/assetlinks.json`, naming the app's package and the SHA-256
 * fingerprints of the keys it is signed with — the deployment's own build,
 * so they come from its environment:
 *
 *   TOKULY_ANDROID_PACKAGE        the application ID (app.tokuly.mobile)
 *   TOKULY_ANDROID_CERT_SHA256    fingerprints, comma-separated (AB:CD:…)
 *
 * `null` (and the page 404s) until a fingerprint is set: an instance without
 * its own app build links nothing.
 */
export function assetLinks(env: Record<string, string | undefined>): unknown[] | null {
  const fingerprints = (env.TOKULY_ANDROID_CERT_SHA256 ?? "")
    .split(",")
    .map((fingerprint) => fingerprint.trim().toUpperCase())
    .filter(Boolean);
  if (fingerprints.length === 0) return null;
  return [
    {
      relation: ["delegate_permission/common.handle_all_urls"],
      target: {
        namespace: "android_app",
        package_name: env.TOKULY_ANDROID_PACKAGE?.trim() || "app.tokuly.mobile",
        sha256_cert_fingerprints: fingerprints,
      },
    },
  ];
}
