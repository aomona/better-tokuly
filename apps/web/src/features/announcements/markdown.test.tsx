import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { markdownExcerpt } from "./markdown";
import { Markdown } from "./markdown-view";

// In-app links are the router's; outside a router they are drawn as plain anchors marked as such.
vi.mock("@tanstack/react-router", () => ({
  Link: ({ to, children }: { to: string; children: React.ReactNode }) => (
    <a data-in-app="" href={to}>
      {children}
    </a>
  ),
}));

/** The body's HTML without the classes, which are styling only. */
const html = (source: string) =>
  renderToStaticMarkup(<Markdown source={source} />)
    .replace(/ class="[^"]*"/g, "")
    .replace(/^<div>|<\/div>$/g, "");

describe("Markdown", () => {
  it("reads headings one level below the page title, paragraphs and rules", () => {
    expect(html("# 新機能\n\nマップが速くなりました!\n\n---\n\n### 詳細 ###")).toBe(
      "<h2>新機能</h2>\n<p>マップが速くなりました!</p>\n<hr/>\n<h4>詳細</h4>",
    );
  });

  it("keeps a single line break inside a paragraph as a break", () => {
    expect(html("一行目\n二行目")).toBe("<p>一行目<br/>\n二行目</p>");
  });

  it("reads bullet and numbered lists, with nesting by indentation", () => {
    expect(html("- りんご\n- みかん\n  - 小さいの\n\n3. 三\n4. 四")).toBe(
      "<ul>\n<li>りんご</li>\n<li>みかん\n<ul>\n<li>小さいの</li>\n</ul>\n</li>\n</ul>\n" +
        '<ol start="3">\n<li>三</li>\n<li>四</li>\n</ol>',
    );
  });

  it("reads emphasis, also without spaces around it as in Japanese", () => {
    expect(html("これは**重要**で*すこし*~~古い~~")).toBe(
      "<p>これは<strong>重要</strong>で<em>すこし</em><del>古い</del></p>",
    );
  });

  it("reads fenced code verbatim", () => {
    expect(html("```ts\nconst a = **1**;\n<b>x</b>\n```")).toBe(
      "<pre><code>const a = **1**;\n&lt;b&gt;x&lt;/b&gt;\n</code></pre>",
    );
  });

  it("reads links, autolinks and bare addresses; in-app links stay in the app", () => {
    expect(html('[ヘルプ](https://tokuly.example/help "title")を見てね')).toBe(
      '<p><a href="https://tokuly.example/help" target="_blank" rel="noreferrer noopener">ヘルプ</a>を見てね</p>',
    );
    expect(html("詳しくは https://tokuly.example/a?b=1. です")).toBe(
      '<p>詳しくは <a href="https://tokuly.example/a?b=1" target="_blank" rel="noreferrer noopener">https://tokuly.example/a?b=1</a>. です</p>',
    );
    expect(html("<mailto:hi@tokuly.example>")).toBe(
      '<p><a href="mailto:hi@tokuly.example" target="_blank" rel="noreferrer noopener">mailto:hi@tokuly.example</a></p>',
    );
    expect(html("[設定](/settings)")).toBe('<p><a data-in-app="" href="/settings">設定</a></p>');
  });

  it("never produces a link or image for an unsafe address", () => {
    expect(html("[押して](javascript:alert(1))")).toBe("<p>押して</p>");
    expect(html("[押して](JavaScript:alert(1))")).toBe("<p>押して</p>");
    expect(html("[外へ](//evil.example)")).toBe("<p>外へ</p>");
    expect(html("![罠](data:image/svg+xml,x)")).toBe("<p>罠</p>");
    expect(html("![罠](//evil.example/a.png)")).toBe("<p>罠</p>");
    // A browser reads `/\host` as `//host`, another server. The parser encodes the
    // backslash first (`%5C`, which no browser reads as one), so it stays a path here.
    expect(html("[外へ](/\\evil.example)")).toBe(
      '<p><a data-in-app="" href="/%5Cevil.example">外へ</a></p>',
    );
    expect(html("![罠](/\\evil.example/a.png)")).toBe(
      '<p><img src="/%5Cevil.example/a.png" alt="罠" loading="lazy" decoding="async"/></p>',
    );
    expect(html("<javascript:alert(1)>")).toBe("<p>javascript:alert(1)</p>");
  });

  it("keeps raw HTML as text", () => {
    // A line that starts with a tag is an HTML block: it comes out as text, not in a paragraph.
    expect(html('<script>alert("x")</script> <b>太字</b>')).toBe(
      "&lt;script&gt;alert(&quot;x&quot;)&lt;/script&gt; &lt;b&gt;太字&lt;/b&gt;",
    );
    expect(html("見て<b>太字</b>")).toBe("<p>見て&lt;b&gt;太字&lt;/b&gt;</p>");
    expect(html('<img src="x" onerror="alert(1)">')).not.toContain("<img");
  });

  it("reads images from the web and this origin, and escapes", () => {
    expect(html("![地図の画面](/media/a.webp)")).toBe(
      '<p><img src="/media/a.webp" alt="地図の画面" loading="lazy" decoding="async"/></p>',
    );
    expect(html("\\*そのまま\\* \\[x\\]")).toBe("<p>*そのまま* [x]</p>");
  });
});

describe("markdownExcerpt", () => {
  it("joins the prose of a body into one line and cuts it", () => {
    expect(
      markdownExcerpt("# 新機能\n\n**マップ**が\n速く!\n\n```\ncode\n```\n\n- 一つ目", 100),
    ).toBe("新機能 マップが 速く! 一つ目");
    expect(markdownExcerpt("あいうえお", 3)).toBe("あいう…");
  });
});
