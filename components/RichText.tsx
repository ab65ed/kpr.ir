type EditorBlock = {
  id?: string;
  type?: string;
  data?: {
    text?: string;
    level?: number | string;
    style?: string;
    items?: unknown[];
    file?: { url?: string } | string;
    caption?: string;
  };
};

const ALLOWED_TAGS = new Set([
  "p", "br", "b", "strong", "i", "em", "u", "s",
  "a", "ul", "ol", "li", "span", "div",
  "h1", "h2", "h3", "h4", "h5", "h6",
  "blockquote", "code", "pre", "mark", "sub", "sup", "hr",
]);

const DROP_CONTAINER_RE =
  /<(script|style|iframe|object|embed|svg|math|form|textarea|select|button)\b[^>]*>[\s\S]*?<\/\1>/gi;

function safeHref(raw: string): string | null {
  const trimmed = raw.trim();
  if (/^(https?:\/\/|mailto:|tel:|\/(?!\/)|#)/i.test(trimmed)) return trimmed;
  return null;
}

function escapeAttr(val: string): string {
  return val
    .replace(/&/g, "&amp;")
    .replace(/"/g, "&quot;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;");
}

/** Allowlist HTML sanitizer for CMS rich-text content (zero external deps). */
export function sanitizeHtml(input: string): string {
  if (!input) return "";
  const cleaned = input
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(DROP_CONTAINER_RE, "")
    .replace(/&nbsp;/g, " ");

  return cleaned.replace(/<\/?([a-zA-Z][a-zA-Z0-9]*)\b([^>]*)>/g, (match, rawTag: string, rawAttrs: string) => {
    const tag = rawTag.toLowerCase();
    if (!ALLOWED_TAGS.has(tag)) return "";
    const isClosing = match.startsWith("</");
    if (isClosing) return `</${tag}>`;
    if (tag === "br" || tag === "hr") return `<${tag} />`;
    if (tag === "a") {
      const hrefMatch = rawAttrs.match(/\bhref\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+))/i);
      const href = hrefMatch ? safeHref(hrefMatch[1] ?? hrefMatch[2] ?? hrefMatch[3] ?? "") : null;
      if (!href) return "<a>";
      const isBlank = /\btarget\s*=\s*(?:"_blank"|'_blank'|_blank)/i.test(rawAttrs);
      return isBlank
        ? `<a href="${escapeAttr(href)}" target="_blank" rel="noopener noreferrer">`
        : `<a href="${escapeAttr(href)}">`;
    }
    return `<${tag}>`;
  });
}

function safeImageSrc(raw: unknown): string | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("http://") || trimmed.startsWith("https://")) {
    const file = trimmed.split("?")[0].split("/").pop();
    return file ? `/images/${file}` : null;
  }
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) return trimmed;
  return null;
}

export function RichText({ content }: { content: string | null | undefined }) {
  if (!content) return null;
  let blocks: EditorBlock[] = [];
  try {
    const parsed = JSON.parse(content) as { blocks?: unknown };
    blocks = Array.isArray(parsed?.blocks) ? (parsed.blocks as EditorBlock[]) : [];
  } catch {
    return (
      <div
        className="ce-block"
        dangerouslySetInnerHTML={{ __html: sanitizeHtml(content) }}
      />
    );
  }

  return (
    <>
      {blocks.map((block, index) => {
        const data = block?.data ?? {};
        switch (block?.type) {
          case "paragraph":
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <p
                    className="ce-paragraph cdx-block"
                    style={{ textAlign: "inherit" }}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(data.text ?? "")) }}
                  />
                </div>
              </div>
            );
          case "header":
          case "h1":
          case "h2":
          case "h3": {
            const level = Number(data.level) || 2;
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <div
                    className="ce-header cdx-block"
                    style={{
                      fontSize: level === 1 ? "2em" : level === 2 ? "1.5em" : "1.17em",
                      fontWeight: 700,
                      marginBottom: "0.5em",
                    }}
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(data.text ?? "")) }}
                  />
                </div>
              </div>
            );
          }
          case "list": {
            const items = Array.isArray(data.items) ? data.items : [];
            const Tag = data.style === "ordered" ? "ol" : "ul";
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <Tag className="cdx-list">
                    {items.map((item, i) => (
                      <li key={i} dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(item ?? "")) }} />
                    ))}
                  </Tag>
                </div>
              </div>
            );
          }
          case "quote":
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <blockquote
                    className="cdx-quote"
                    dangerouslySetInnerHTML={{ __html: sanitizeHtml(String(data.text ?? "")) }}
                  />
                </div>
              </div>
            );
          case "image": {
            const url = typeof data.file === "object" && data.file ? data.file.url : data.file;
            const src = safeImageSrc(url);
            if (!src) return null;
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <figure className="cdx-block cdx-image">
                    <img className="w-full rounded-2xl" src={src} alt={String(data.caption ?? "")} />
                  </figure>
                </div>
              </div>
            );
          }
          case "delimiter":
            return (
              <div className="ce-block" key={block.id ?? index}>
                <div className="ce-block__content">
                  <div className="ce-delimiter cdx-block" />
                </div>
              </div>
            );
          default:
            return null;
        }
      })}
    </>
  );
}
