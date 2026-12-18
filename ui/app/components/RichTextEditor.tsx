"use client";
import { EditorContent, useEditor } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import Placeholder from "@tiptap/extension-placeholder";
import Underline from "@tiptap/extension-underline";
import Link from "@tiptap/extension-link";
import Image from "@tiptap/extension-image";
import TextAlign from "@tiptap/extension-text-align";
import Highlight from "@tiptap/extension-highlight";
import TaskList from "@tiptap/extension-task-list";
import TaskItem from "@tiptap/extension-task-item";
import { Table, TableRow, TableCell, TableHeader } from "@tiptap/extension-table";

// Editor de texto rico (Tiptap) reutilizável nos apps Notes e Docs.
// Toolbar completa rumo a uma experiência tipo Google Docs: formatação de
// texto, cor/realce, títulos, alinhamento, listas (incl. tarefas), links,
// imagens e tabelas. O conteúdo é HTML; o backend o persiste (campo content).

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
}: {
  content: string;
  onChange: (html: string) => void;
  placeholder?: string;
  minHeight?: string;
}) {
  const editor = useEditor({
    extensions: [
      StarterKit,
      Placeholder.configure({ placeholder }),
      Underline,
      Link.configure({ openOnClick: false }),
      Image,
      Highlight.configure({ multicolor: true }),
      TextAlign.configure({ types: ["heading", "paragraph"] }),
      TaskList,
      TaskItem.configure({ nested: true }),
      Table.configure({ resizable: true }),
      TableRow,
      TableHeader,
      TableCell,
    ],
    content,
    onUpdate: ({ editor }) => onChange(editor.getHTML()),
    editorProps: {
      attributes: {
        class: `tiptap-editor ${minHeight} px-5 py-4 text-sm text-[var(--uw-text)] outline-none`,
      },
    },
  });

  if (!editor) {
    return <div className={`${minHeight} rounded-xl border border-[var(--uw-border)] bg-[var(--uw-surface-2)] animate-pulse`} />;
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