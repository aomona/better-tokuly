import { Link } from "@tanstack/react-router";
import type { ReactNode } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import { cn } from "#/lib/cn";
import { remarkPlugins, urlTransform } from "./markdown";

/**
 * Renders a Markdown text (see `markdown.ts` for what is understood). Nothing
 * in the text can become markup of its own: the tree is turned into React
 * elements, never into an HTML string.
 */
export function Markdown({ source, className }: { source: string; className?: string }) {
  return (
    <div
      className={cn("min-w-0 break-words [&>*:first-child]:mt-0 [&>*:last-child]:mb-0", className)}
    >
      <ReactMarkdown
        remarkPlugins={remarkPlugins}
        urlTransform={urlTransform}
        components={components}
      >
        {source}
      </ReactMarkdown>
    </div>
  );
}

const linkClasses =
  "font-bold text-brand underline decoration-2 underline-offset-2 hover:text-brand-strong";

function MinorHeading({ children }: { children?: ReactNode }) {
  return <h4 className="mt-5 mb-1.5 font-black">{children}</h4>;
}

const components: Components = {
  // The page title is the h1; headings of a body start one level below it.
  h1: ({ children }) => <h2 className="mt-7 mb-2 text-xl leading-snug font-black">{children}</h2>,
  h2: ({ children }) => <h3 className="mt-6 mb-2 text-lg leading-snug font-black">{children}</h3>,
  h3: MinorHeading,
  h4: MinorHeading,
  h5: MinorHeading,
  h6: MinorHeading,
  p: ({ children }) => <p className="my-3 leading-relaxed">{children}</p>,
  strong: ({ children }) => <strong className="font-black">{children}</strong>,
  del: ({ children }) => <del className="text-ink-soft">{children}</del>,
  code: ({ children }) => (
    <code className="rounded-md bg-surface-2 px-1.5 py-0.5 font-mono text-[0.9em]">{children}</code>
  ),
  pre: ({ children }) => (
    <pre className="my-3 overflow-x-auto rounded-2xl bg-surface-2 p-4 text-sm leading-relaxed [&>code]:p-0 [&>code]:text-[1em]">
      {children}
    </pre>
  ),
  blockquote: ({ children }) => (
    <blockquote className="my-3 border-l-4 border-brand pl-4 text-ink-soft [&>*:first-child]:mt-0 [&>*:last-child]:mb-0">
      {children}
    </blockquote>
  ),
  ul: ({ children }) => (
    <ul className="my-3 flex list-disc flex-col gap-1 pl-6 marker:text-brand">{children}</ul>
  ),
  ol: ({ children, start }) => (
    <ol
      start={start}
      className="my-3 flex list-decimal flex-col gap-1 pl-6 marker:font-bold marker:text-ink-soft"
    >
      {children}
    </ol>
  ),
  // A list item's own text sits on the bullet's line, also in a list with blank lines between items.
  li: ({ children }) => (
    <li className="pl-1 leading-relaxed [&>ol]:my-1 [&>p]:my-0 [&>ul]:my-1">{children}</li>
  ),
  hr: () => <hr className="my-6 border-0 border-t-2 border-line" />,
  table: ({ children }) => (
    <div className="my-3 overflow-x-auto">
      <table className="w-full border-collapse text-sm [&_td]:border-2 [&_td]:border-line [&_td]:px-3 [&_td]:py-1.5 [&_th]:border-2 [&_th]:border-line [&_th]:bg-surface-2 [&_th]:px-3 [&_th]:py-1.5 [&_th]:text-left">
        {children}
      </table>
    </div>
  ),
  // An image from somewhere we will not load from is reduced to its description.
  img: ({ src, alt }) =>
    src ? (
      <img
        src={String(src)}
        alt={alt}
        loading="lazy"
        decoding="async"
        className="my-3 block h-auto max-w-full rounded-2xl border-2 border-line"
      />
    ) : (
      alt
    ),
  a: ({ href, children }) => {
    // A link to somewhere we will not send people is reduced to its text.
    if (!href) return children;
    // Pages of the app open in place; everything else leaves in a new tab.
    if (href.startsWith("/"))
      return (
        <Link to={href} className={linkClasses}>
          {children}
        </Link>
      );
    return (
      <a
        href={href}
        target={href.startsWith("#") ? undefined : "_blank"}
        rel="noreferrer noopener"
        className={linkClasses}
      >
        {children}
      </a>
    );
  },
};
