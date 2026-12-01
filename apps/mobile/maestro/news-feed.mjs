// An RSS feed of three invented articles for the news flow, served on the host:
//   node apps/mobile/maestro/news-feed.mjs [port]      (default 58095)
// Every feed address (`/feed-<id>.xml`) is a feed of its own, with articles
// of its own: the API keeps an article's address once across all sources.
import { createServer } from "node:http";

const port = Number(process.argv[2] ?? 58095);
const escapeXml = (text) => text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const TITLES = ["文化祭の準備がはじまった", "放課後カフェの新メニュー", "テスト勉強のコツ"];

createServer((request, response) => {
  const origin = `http://127.0.0.1:${port}`;
  const feed = /^\/feed-([\w-]+)\.xml$/.exec(request.url ?? "");
  if (!feed) {
    response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
    response.end(
      `<!doctype html><title>E2Eタイムズ</title><h1>${escapeXml(request.url ?? "")}</h1>`,
    );
    return;
  }
  const id = feed[1];
  const items = TITLES.map((title, index) => {
    const link = `${origin}/${id}/articles/${index + 1}`;
    const published = new Date(Date.now() - (index + 1) * 60_000).toUTCString();
    return `<item><title>${escapeXml(title)}</title><link>${link}</link><guid>${link}</guid><pubDate>${published}</pubDate><description>${escapeXml(`${title}！くわしくは本文で。`)}</description><category>e2e${id}</category><category>がっこう</category></item>`;
  }).join("");
  response.writeHead(200, { "content-type": "application/rss+xml; charset=utf-8" });
  response.end(
    `<?xml version="1.0" encoding="UTF-8"?><rss version="2.0"><channel><title>E2Eタイムズ ${id}</title><link>${origin}/</link><description>e2e</description><language>ja</language>${items}</channel></rss>`,
  );
}).listen(port, "127.0.0.1", () => console.log(`news feed on http://127.0.0.1:${port}`));
