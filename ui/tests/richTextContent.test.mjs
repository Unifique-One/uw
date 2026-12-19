import assert from "node:assert/strict";
import test from "node:test";
import { JSDOM } from "jsdom";
import { parseRichTextContent, richTextPreview, sanitizeRichTextHTML } from "../app/components/richTextContent.ts";

globalThis.window = new JSDOM("").window;

test("recognizes canonical ProseMirror JSON without changing code samples", () => {
  const json = JSON.stringify({ type: "doc", content: [{ type: "codeBlock", content: [{ type: "text", text: "<h1>literal code</h1>" }] }] });
  const result = parseRichTextContent(json);
  assert.equal(result.contentType, "json");
  assert.equal(result.content.content[0].content[0].text, "<h1>literal code</h1>");
  assert.match(richTextPreview(json), /<h1>literal code<\/h1>/);
});

test("recognizes HTML and removes active elements", () => {
  const result = parseRichTextContent("<h1>Projeto</h1><p><strong>seguro</strong></p><script>alert(1)</script>");
  assert.equal(result.contentType, "html");
  assert.match(String(result.content), /<h1>Projeto<\/h1>/);
  assert.doesNotMatch(String(result.content), /script|alert/);
});

test("recognizes escaped HTML, Markdown, and plain text", () => {
  assert.equal(parseRichTextContent("&lt;h2&gt;Legado&lt;/h2&gt;").contentType, "html");
  assert.equal(parseRichTextContent("# Título\n\n- item\n").contentType, "markdown");
  const plain = parseRichTextContent("linha um\nlinha dois");
  assert.equal(plain.contentType, "html");
  assert.match(String(plain.content), /linha dois/);
});

test("sanitizes rendered HTML and produces readable legacy previews", () => {
  const safe = sanitizeRichTextHTML('<p onclick="alert(1)">Texto</p><img src="x" onerror="alert(2)">');
  assert.doesNotMatch(safe, /onclick|onerror|alert/);
  assert.equal(richTextPreview("<h1>UNIFIQUE</h1><p>Workspace</p>"), "UNIFIQUE Workspace");
});
