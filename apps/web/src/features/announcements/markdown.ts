import type { Nodes } from "mdast";
import { toString as plainText } from "mdast-util-to-string";
import type { UrlTransform } from "react-markdown";
import remarkBreaks from "remark-breaks";
import remarkGfm from "remark-gfm";
import remarkParse from "remark-parse";
import { unified } from "unified";

/**
 * How announcement bodies are read: CommonMark with GitHub's additions
 * (strikethrough, bare addresses as links, tables), parsed by remark.
 *
 * Raw HTML is never interpreted — `Markdown` shows it as the text it is — and
 * only web, mail and in-app addresses become links or images.
 *
 * One deliberate choice: a single line break inside a paragraph is kept as a
 * line break (`remark-breaks`). Japanese has no spaces between words, so
 * joining lines with a space would be wrong.
 */
export const remarkPlugins = [remarkGfm, remarkBreaks];

/** An address a link may point to: the web, mail, a page of the app, or a place on this page. */
export function safeHref(url: string): string | undefined {
  const trimmed = url.trim();
  if (/^(https?:\/\/|mailto:)/i.test(trimmed)) return trimmed;
  if (/^\/(?!\/)/.test(trimmed) || trimmed.startsWith("#")) return trimmed;
  return undefined;
}

/** An address an image may load from: the web or this origin. */
export function safeImageSrc(url: string): string | undefined {
  const trimmed = url.trim();
  return /^https?:\/\//i.test(trimmed) || /^\/(?!\/)/.test(trimmed) ? trimmed : undefined;
}

/** Any other address in the text is removed; `Markdown` then shows what it labelled as text. */
export const urlTransform: UrlTransform = (url, key) =>
  key === "href" ? safeHref(url) : key === "src" ? safeImageSrc(url) : undefined;

/** The beginning of a body as plain prose, for previews of a summary that was left empty. */
export function markdownExcerpt(source: string, maxChars: number): string {
  const proseOf = (node: Nodes): string[] => {
    if (node.type === "paragraph" || node.type === "heading")
      return [
        plainText(node)
          .replace(/\s*\n\s*/g, " ")
          .trim(),
      ];
    if (
      node.type === "root" ||
      node.type === "blockquote" ||
      node.type === "list" ||
      node.type === "listItem"
    )
      return node.children.flatMap(proseOf);
    return [];
  };
  const tree = unified().use(remarkParse).use(remarkGfm).parse(source);
  const prose = Array.from(proseOf(tree).filter(Boolean).join(" "));
  return prose.length > maxChars ? `${prose.slice(0, maxChars).join("")}…` : prose.join("");
}
