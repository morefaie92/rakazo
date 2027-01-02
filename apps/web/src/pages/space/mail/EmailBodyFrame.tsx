import { urlLinkParts } from "@rakazo/core/user-markdown";
import { useMemo } from "react";

function escapeHtml(text: string): string {
  return text
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

// The frame and the hidden copy that gives it its height must wrap text alike.
const TYPE = {
  fontFamily: '-apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  fontSize: 14,
  lineHeight: 1.55,
  overflowWrap: "anywhere",
} as const;

// Finds links before escaping, so the punctuation around a link never becomes part of it.
function textToHtml(text: string): string {
  return urlLinkParts(text)
    .map((part) => {
      const label = escapeHtml(part.value);
      // Web links only: the desktop app opens nothing else from this frame.
      if (part.type !== "link" || !/^https?:/i.test(part.href)) return label;
      return `<a href="${escapeHtml(part.href)}" target="_blank" rel="noopener noreferrer">${label}</a>`;
    })
    .join("");
}

function buildSrcDoc(text: string, html?: string | null, dark?: boolean): string {
  const body = html ? html : `<div class="plain">${textToHtml(text)}</div>`;
  const scheme = dark === true ? "dark" : dark === false ? "light" : "light dark";
  return `<!doctype html>
<html>
<head>
<meta charset="utf-8" />
<meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; img-src https: data:;" />
<base target="_blank" rel="noopener noreferrer" />
<style>
  :root { color-scheme: ${scheme}; }
  html, body {
    margin: 0;
    padding: 0;
    background: transparent;
    font-family: ${TYPE.fontFamily};
    font-size: ${TYPE.fontSize}px;
    line-height: ${TYPE.lineHeight};
    color: CanvasText;
    overflow-wrap: ${TYPE.overflowWrap};
  }
  .plain { white-space: pre-wrap; }
  a { color: LinkText; text-decoration: underline; text-underline-offset: 2px; }
  blockquote {
    margin: 0.75em 0;
    padding-left: 0.85em;
    border-left: 2px solid color-mix(in srgb, currentColor 25%, transparent);
    opacity: 0.78;
  }
  img { max-width: 100%; height: auto; }
</style>
</head>
<body>${body}</body>
</html>`;
}

/**
 * Renders email content inside a sandboxed iframe with no scripts and no same-origin access,
 * keeping untrusted email markup isolated from the workspace app.
 */
export function EmailBodyFrame({
  text,
  html,
  title,
}: {
  text: string;
  html?: string | null;
  title: string;
}) {
  const isDark =
    typeof document !== "undefined"
      ? document.documentElement.classList.contains("dark")
      : undefined;
  const srcDoc = useMemo(() => buildSrcDoc(text, html, isDark), [text, html, isDark]);

  return (
    <div className="relative">
      {/* Nothing can measure the frame, which runs no scripts, so a hidden copy of the text sizes
          the box. It takes the frame's weight and tab width, not the app's. */}
      <div
        aria-hidden="true"
        className="invisible max-h-[520px] min-h-12 overflow-hidden pb-1 whitespace-pre-wrap"
        style={html ? { height: 420 } : { ...TYPE, fontWeight: 400, tabSize: 8 }}
      >
        {/* Line endings as the frame's HTML parser reads them. */}
        {html ? null : text.replaceAll(/\r\n?/g, "\n")}
      </div>
      <iframe
        title={title}
        srcDoc={srcDoc}
        sandbox="allow-popups allow-popups-to-escape-sandbox"
        referrerPolicy="no-referrer"
        className="absolute inset-0 size-full border-0 bg-transparent"
      />
    </div>
  );
}
