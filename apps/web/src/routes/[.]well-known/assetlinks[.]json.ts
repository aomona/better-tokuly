import { createFileRoute } from "@tanstack/react-router";
import { assetLinks } from "#/lib/app-links";

/** `/.well-known/assetlinks.json` for Android App Links (`#/lib/app-links`). */
export const Route = createFileRoute("/.well-known/assetlinks.json")({
  server: {
    handlers: {
      GET: () => {
        const links = assetLinks(process.env);
        return links
          ? Response.json(links, { headers: { "cache-control": "public, max-age=3600" } })
          : new Response("Not found", { status: 404 });
      },
    },
  },
});
