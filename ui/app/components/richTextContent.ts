import createDOMPurify from "dompurify";
import type { JSONContent } from "@tiptap/core";

export type RichTextInput = {
  content: JSONContent | string;
  contentType: "json" | "html" | "markdown";
};

const ALLOWED_TAGS = [
  "p", "br", "h1", "h2", "h3", "h4", "h5", "h6", "strong", "b", "em", "i", "u", "s", "del",
  "ul", "ol", "li", "label", "blockquote", "pre", "code", "hr", "a", "img", "mark", "span", "table", "thead",
  "tbody", "tr", "th", "td", "input", "div",
];
const ALLOWED_ATTR = [
  "href", "src", "alt", "title", "class", "target", "rel", "colspan", "rowspan", "colwidth", "data-type",
  "data-checked", "checked", "type", "align", "style",
];

export function sanitizeRichTextHTML(html: string) {
  // This helper is also imported by client components that Next prerenders.
  // Never place legacy HTML in server output; the rich-text components render
  // a placeholder until hydration, then sanitize with the browser DOM.
  if (typeof window === "undefined") return html;
  return createDOMPurify(window).sanitize(html, {
    ALLOWED_TAGS,
    ALLOWED_ATTR,
    FORBID_TAGS: ["script", "style", "iframe", "object", "embed", "form", "svg", "math"],
    FORBID_ATTR: ["onerror", "onload", "onclick"],
  });
}

export function contentFormatFor(raw: string) {
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === "object" && (value as { type?: unknown }).type === "doc") return "prosemirror-json";
  } catch {
    // O conteúdo continua em formato legado até uma edição pelo Tiptap.
  }
  return "legacy";
}

function decodeEscapedHTML(value: string) {
  return value
    .replace(/&nbsp;|&#160;/gi, " ")
    .replace(/&lt;/gi, "<")
    .replace(/&gt;/gi, ">")
    .replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'")
    .replace(/&amp;/gi, "&");
}

function escapeHTML(value: string) {
  return value.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
}

export function parseRichTextContent(raw: string): RichTextInput {
  const value = raw.trim();
  if (!value) return { content: "", contentType: "html" };

  try {
    const parsed: unknown = JSON.parse(value);
    if (parsed && typeof parsed === "object" && (parsed as { type?: unknown }).type === "doc") {
      return { content: parsed as JSONContent, contentType: "json" };
    }
  } catch {
    // HTML, Markdown e texto legado não são JSON.
  }

  const escapedHTML = /^&lt;\s*(?:!doctype|html|body|p|div|h[1-6]|ul|ol|table|blockquote|pre|section)\b/i.test(value);
  if (escapedHTML) {
    return { content: sanitizeRichTextHTML(decodeEscapedHTML(value)), contentType: "html" };
  }

  const looksLikeHTML = /<(?:!doctype|html|body|p|div|h[1-6]|ul|ol|table|blockquote|pre|hr|section|strong|em|a|img)\b/i.test(value);
  if (looksLikeHTML) return { content: sanitizeRichTextHTML(value), contentType: "html" };

  const looksLikeMarkdown = /(^|\n)\s*(?:#{1,6}\s|[-*+]\s|\d+\.\s|>\s|```|~~~)/m.test(value)
    || /(?:\*\*[^*]+\*\*|__[^_]+__|`[^`]+`|\[[^\]]+\]\([^)]+\))/.test(value);
  if (looksLikeMarkdown) return { content: value, contentType: "markdown" };

  const paragraphs = value.split(/\n{2,}/).map((part) => `<p>${escapeHTML(part).replace(/\n/g, "<br>")}</p>`).join("");
  return { content: paragraphs, contentType: "html" };
}

export function richTextPreview(raw: string) {
  try {
    const value: unknown = JSON.parse(raw);
    if (value && typeof value === "object" && (value as { type?: unknown }).type === "doc") {
      const texts: string[] = [];
      const visit = (node: unknown) => {
        if (!node || typeof node !== "object") return;
        const item = node as { type?: unknown; text?: unknown; content?: unknown };
        if (typeof item.text === "string") texts.push(item.text);
        if (Array.isArray(item.content)) item.content.forEach(visit);
        if (item.type === "hardBreak") texts.push(" ");
      };
      visit(value);
      return texts.join(" ").replace(/\s+/g, " ").trim().slice(0, 100);
    }
  } catch {
    // Legado: segue para o tratamento HTML/Markdown.
  }
  const preview = raw
    .replace(/&lt;/gi, "<").replace(/&gt;/gi, ">").replace(/&nbsp;|&#160;/gi, " ")
    .replace(/<br\s*\/?\s*>/gi, " ").replace(/<\/(p|h[1-6]|li|tr|blockquote|div)>/gi, " ")
    .replace(/<[^>]*>/g, " ").replace(/&amp;/gi, "&").replace(/&quot;/gi, '"')
    .replace(/&#39;|&apos;/gi, "'").replace(/\s+/g, " ").trim();
  return preview.slice(0, 100);
}
