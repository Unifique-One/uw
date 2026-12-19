"use client";

import { useEditor } from "@tiptap/react";
import { parseRichTextContent, sanitizeRichTextHTML } from "./richTextContent";
import { richTextExtensions } from "./richTextExtensions";

export function RichTextViewer({ content, className = "" }: { content: string; className?: string }) {
  const parsed = parseRichTextContent(content);
  const editor = useEditor({
    extensions: richTextExtensions(),
    content: parsed.content,
    contentType: parsed.contentType,
    editable: false,
    immediatelyRender: false,
    editorProps: { attributes: { class: "richtext-viewer" } },
  });

  if (!editor) return <div className={`richtext-viewer ${className}`} aria-busy="true" />;
  const safeHTML = sanitizeRichTextHTML(editor.getHTML());

  return (
    <div className={`richtext-viewer ${className}`} dangerouslySetInnerHTML={{ __html: safeHTML }} />
  );
}
