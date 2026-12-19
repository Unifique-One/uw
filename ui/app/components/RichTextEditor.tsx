"use client";
import { EditorContent, useEditor } from "@tiptap/react";
import { useRef, useState } from "react";
import { parseRichTextContent, sanitizeRichTextHTML } from "./richTextContent";
import { richTextExtensions } from "./richTextExtensions";

// Editor Tiptap compartilhado. Novas alterações são persistidas como JSON
// ProseMirror; formatos legados são reconhecidos em parseRichTextContent.

const svg = { className: "w-4 h-4", viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const };
const IconAlignLeft = () => <svg {...svg}><path d="M3 6h18M3 10h12M3 14h18M3 18h12" /></svg>;
const IconAlignCenter = () => <svg {...svg}><path d="M3 6h18M6 10h12M3 14h18M6 18h12" /></svg>;
const IconAlignRight = () => <svg {...svg}><path d="M3 6h18M9 10h12M3 14h18M9 18h12" /></svg>;
const IconLink = () => <svg {...svg}><path d="M10 13a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 11a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></svg>;
const IconImage = () => <svg {...svg}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="8.5" cy="9.5" r="1.5" /><path d="m3 17 5-4 4 3 3-2 6 5" /></svg>;
const IconTable = () => <svg {...svg}><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M3 10h18M3 15h18M9 4v16M15 4v16" /></svg>;
const IconUndo = () => <svg {...svg}><path d="M9 14 4 9l5-5" /><path d="M4 9h11a5 5 0 0 1 0 10h-3" /></svg>;
const IconRedo = () => <svg {...svg}><path d="m15 14 5-5-5-5" /><path d="M20 9H9a5 5 0 0 0 0 10h3" /></svg>;

export function RichTextEditor({
  content,
  onChange,
  placeholder = "Escreva...",
  minHeight = "min-h-[42vh]",
  storageFormat = "html",
  notesTools = false,
}: {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
  storageFormat?: "html" | "json";
  notesTools?: boolean;
}) {
  const importRef = useRef<HTMLInputElement>(null);
  const [wordCount, setWordCount] = useState(0);
  const initial = parseRichTextContent(content);
  const editor = useEditor({
    extensions: richTextExtensions(placeholder),
    content: initial.content,
    contentType: initial.contentType,
    immediatelyRender: false,
    onCreate: ({ editor }) => setWordCount(countWords(editor.getText())),
    onUpdate: ({ editor }) => {
      onChange(storageFormat === "json" ? JSON.stringify(editor.getJSON()) : sanitizeRichTextHTML(editor.getHTML()));
      setWordCount(countWords(editor.getText()));
    },
    editorProps: {
      attributes: {
        class: `tiptap-editor ${minHeight} px-5 py-4 text-sm text-[var(--uw-text)] outline-none`,
      },
    },
  });

  if (!editor) {
    return <div className={`${minHeight} rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] animate-pulse`} />;
  }
  const activeEditor = editor;

  function exportFile(name: string, type: string, value: string) {
    const url = URL.createObjectURL(new Blob([value], { type }));
    const link = document.createElement("a");
    link.href = url;
    link.download = name;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  function exportPDF() {
    const popup = window.open("", "_blank");
    if (!popup) return;
    const html = sanitizeRichTextHTML(activeEditor.getHTML());
    popup.document.open();
    popup.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>Nota</title><style>
      body{font:16px/1.65 Arial,sans-serif;color:#172033;max-width:780px;margin:48px auto;padding:0 24px}
      h1,h2,h3,h4,h5,h6{line-height:1.25;margin:1.2em 0 .5em}p{margin:.65em 0}
      blockquote{border-left:3px solid #08cfe8;margin:1em 0;padding:.25em 1em;color:#536174}
      pre{background:#f1f4f9;padding:16px;border-radius:8px;overflow-wrap:anywhere;white-space:pre-wrap}
      table{border-collapse:collapse;width:100%}td,th{border:1px solid #cbd5e1;padding:8px;text-align:left}
      img{max-width:100%;height:auto}a{color:#1c1085}
    </style></head><body>${html}</body></html>`);
    popup.document.close();
    popup.focus();
    popup.print();
  }

  async function importFile(file?: File) {
    if (!file) return;
    const raw = await file.text();
    const parsed = parseRichTextContent(raw);
    activeEditor.commands.setContent(parsed.content, { contentType: parsed.contentType });
  }

  const btn = (active: boolean) =>
    `min-w-[2rem] h-8 px-1.5 inline-flex items-center justify-center rounded-lg text-xs font-semibold transition ${
      active ? "bg-[var(--uw-brand)] text-white" : "text-[var(--uw-text-2)] hover:bg-[var(--uw-surface-3)]"
    }`;
  const sep = <span className="w-px h-5 bg-[var(--uw-border)] mx-0.5" />;

  const addLink = () => {
    const prev = (editor.getAttributes("link").href as string | undefined) || "";
    const url = window.prompt("Link (URL):", prev || "https://");
    if (url === null) return;
    if (url.trim() === "") { editor.chain().focus().unsetLink().run(); return; }
    editor.chain().focus().extendMarkRange("link").setLink({ href: url.trim() }).run();
  };
  const addImage = () => {
    const url = window.prompt("URL da imagem:");
    if (url && url.trim()) editor.chain().focus().setImage({ src: url.trim(), alt: "" }).run();
  };

  return (
    <div className="rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] overflow-hidden">
      <div className="flex flex-wrap items-center gap-0.5 px-2 py-1.5 border-b border-[var(--uw-border)] bg-[var(--uw-surface)]">
        <button type="button" onClick={() => editor.chain().focus().undo().run()} className={btn(false)} title="Desfazer" aria-label="Desfazer"><IconUndo /></button>
        <button type="button" onClick={() => editor.chain().focus().redo().run()} className={btn(false)} title="Refazer" aria-label="Refazer"><IconRedo /></button>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().toggleBold().run()} className={btn(editor.isActive("bold"))} title="Negrito"><b>B</b></button>
        <button type="button" onClick={() => editor.chain().focus().toggleItalic().run()} className={btn(editor.isActive("italic"))} title="Itálico"><i>I</i></button>
        <button type="button" onClick={() => editor.chain().focus().toggleUnderline().run()} className={btn(editor.isActive("underline"))} title="Sublinhado"><u>U</u></button>
        <button type="button" onClick={() => editor.chain().focus().toggleStrike().run()} className={btn(editor.isActive("strike"))} title="Tachado"><s>S</s></button>
        <button type="button" onClick={() => editor.chain().focus().toggleCode().run()} className={btn(editor.isActive("code"))} title="Código inline">&lt;/&gt;</button>
        {sep}
        <label className="min-w-[2rem] h-8 px-1 inline-flex items-center justify-center rounded-lg hover:bg-[var(--uw-surface-3)] cursor-pointer" title="Realce">
          <span className="text-xs font-bold px-1 rounded" style={{ background: "#fef08a" }}>H</span>
          <input type="color" className="sr-only" defaultValue="#fef08a" onChange={(e) => editor.chain().focus().setHighlight({ color: e.target.value }).run()} />
        </label>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 1 }).run()} className={btn(editor.isActive("heading", { level: 1 }))} title="Título 1">H1</button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 2 }).run()} className={btn(editor.isActive("heading", { level: 2 }))} title="Título 2">H2</button>
        <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 3 }).run()} className={btn(editor.isActive("heading", { level: 3 }))} title="Título 3">H3</button>
        {notesTools && <>
          <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 4 }).run()} className={btn(editor.isActive("heading", { level: 4 }))} title="Título 4">H4</button>
          <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 5 }).run()} className={btn(editor.isActive("heading", { level: 5 }))} title="Título 5">H5</button>
          <button type="button" onClick={() => editor.chain().focus().toggleHeading({ level: 6 }).run()} className={btn(editor.isActive("heading", { level: 6 }))} title="Título 6">H6</button>
        </>}
        <button type="button" onClick={() => editor.chain().focus().setParagraph().run()} className={btn(editor.isActive("paragraph") && !editor.isActive("heading"))} title="Texto normal">¶</button>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("left").run()} className={btn(editor.isActive({ textAlign: "left" }))} title="Alinhar à esquerda"><IconAlignLeft /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("center").run()} className={btn(editor.isActive({ textAlign: "center" }))} title="Centralizar"><IconAlignCenter /></button>
        <button type="button" onClick={() => editor.chain().focus().setTextAlign("right").run()} className={btn(editor.isActive({ textAlign: "right" }))} title="Alinhar à direita"><IconAlignRight /></button>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().toggleBulletList().run()} className={btn(editor.isActive("bulletList"))} title="Lista de marcadores">•––</button>
        <button type="button" onClick={() => editor.chain().focus().toggleOrderedList().run()} className={btn(editor.isActive("orderedList"))} title="Lista numerada">1.</button>
        <button type="button" onClick={() => editor.chain().focus().toggleTaskList().run()} className={btn(editor.isActive("taskList"))} title="Lista de tarefas">☑</button>
        {sep}
        <button type="button" onClick={addLink} className={btn(editor.isActive("link"))} title="Inserir/alterar link"><IconLink /></button>
        <button type="button" onClick={addImage} className={btn(false)} title="Inserir imagem"><IconImage /></button>
        <button type="button" onClick={() => editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()} className={btn(editor.isActive("table"))} title="Inserir tabela"><IconTable /></button>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().toggleBlockquote().run()} className={btn(editor.isActive("blockquote"))} title="Citação">&#10077;</button>
        <button type="button" onClick={() => editor.chain().focus().toggleCodeBlock().run()} className={btn(editor.isActive("codeBlock"))} title="Bloco de código">&#123;&#125;</button>
        <button type="button" onClick={() => editor.chain().focus().setHorizontalRule().run()} className={btn(false)} title="Linha horizontal">—</button>
        {sep}
        <button type="button" onClick={() => editor.chain().focus().unsetAllMarks().clearNodes().run()} className={btn(false)} title="Limpar formatação">Tx</button>
        {notesTools && <>
          {sep}
          <input ref={importRef} type="file" accept=".md,.markdown,.html,.htm,.txt,text/markdown,text/html,text/plain" className="hidden" onChange={(event) => { void importFile(event.target.files?.[0]); event.currentTarget.value = ""; }} />
          <button type="button" onClick={() => importRef.current?.click()} className={btn(false)} title="Importar Markdown, HTML ou texto">Importar</button>
          <button type="button" onClick={() => exportFile("nota.md", "text/markdown;charset=utf-8", editor.getMarkdown())} className={btn(false)} title="Exportar Markdown">.md</button>
          <button type="button" onClick={() => exportFile("nota.html", "text/html;charset=utf-8", sanitizeRichTextHTML(editor.getHTML()))} className={btn(false)} title="Exportar HTML">.html</button>
          <button type="button" onClick={exportPDF} className={btn(false)} title="Imprimir ou salvar como PDF">PDF</button>
          <span className="px-2 text-[10px] text-[var(--uw-muted)]" aria-live="polite">{wordCount} palavras</span>
        </>}
      </div>

      {/* Controles de tabela (quando o cursor está numa tabela) */}
      {editor.isActive("table") && (
        <div className="flex flex-wrap items-center gap-1 px-2 py-1.5 border-b border-[var(--uw-border)] bg-[var(--uw-surface)]">
          <span className="text-[10px] font-semibold uppercase tracking-wide text-[var(--uw-muted-2)] mr-1">Tabela</span>
          <button type="button" onClick={() => editor.chain().focus().addRowBefore().run()} className={btn(false)} title="Linha acima">+L</button>
          <button type="button" onClick={() => editor.chain().focus().addRowAfter().run()} className={btn(false)} title="Linha abaixo">+L&#8595;</button>
          <button type="button" onClick={() => editor.chain().focus().deleteRow().run()} className={btn(false)} title="Excluir linha">-L</button>
          <button type="button" onClick={() => editor.chain().focus().addColumnBefore().run()} className={btn(false)} title="Coluna antes">+C</button>
          <button type="button" onClick={() => editor.chain().focus().addColumnAfter().run()} className={btn(false)} title="Coluna depois">+C&#8594;</button>
          <button type="button" onClick={() => editor.chain().focus().deleteColumn().run()} className={btn(false)} title="Excluir coluna">-C</button>
          <button type="button" onClick={() => editor.chain().focus().toggleHeaderRow().run()} className={btn(false)} title="Alternar cabeçalho">Cabeç</button>
          <button type="button" onClick={() => editor.chain().focus().mergeOrSplit().run()} className={btn(false)} title="Mesclar/dividir">Mesclar</button>
          <button type="button" onClick={() => editor.chain().focus().deleteTable().run()} className={`${btn(false)} !text-rose-500`} title="Excluir tabela">Excluir</button>
        </div>
      )}

      <EditorContent editor={editor} />
    </div>
  );
}

function countWords(value: string) {
  const text = value.trim();
  return text ? text.split(/\s+/u).length : 0;
}
